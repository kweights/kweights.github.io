---
title: Architecture
description: The parts of kweights v0.1 and how an import flows through them.
---

kweights v0.1 is one pod in its own namespace. The pod runs a Python (FastAPI) service that
also serves the web UI (React, TypeScript and PatternFly). In `openshift` mode an oauth-proxy
sidecar runs next to it.

```
 Browser ──► Route ──► [oauth-proxy] ──► kweights (FastAPI + web UI)
                                           │   │   │
                     Kubernetes API ◄──────┘   │   └──────► Hugging Face Hub (or a mirror)
          (namespaces, Secrets, SARs)          │
                                               ▼
                         S3 connection's bucket (one folder per model)
```

## Parts

| Part                | Job                                                                               |
| ------------------- | --------------------------------------------------------------------------------- |
| Sign-in             | One of `openshift`, `oidc`, `proxy`, `none`. Gives the user name and groups       |
| Access              | Asks the API server with `SubjectAccessReview`; caches answers per user           |
| Connections         | Finds data science projects and their S3 connection Secrets, or one static bucket |
| Hugging Face client | Reads model cards and file lists; downloads files with resume                     |
| Import jobs         | A small job queue with `imports.workers` worker threads and a SQLite database     |
| Catalog             | Lists the folders in a bucket and checks each one                                 |
| Management port     | `/metrics`, `/healthz` and `/readyz` on port 9090                                 |

## An import, step by step

1. The browser sends the model, the selected files, the project, the connection and the folder.
2. kweights checks that the user may `get secrets` in the project, and that no other import
   writes to the same folder.
3. The job is stored in SQLite on the data volume (`DATA_DIR/kweights.db`), without keys or
   tokens. A Hugging Face token stays in memory.
4. A worker picks the job up and checks the user's access again.
5. It reads the S3 keys from the connection Secret.
6. For each file: skip it if the bucket has it with the same size; else download it to the
   staging area, upload it, compare the size and delete the local copy.
7. It writes `<folder>/.kweights.json` and checks the folder.
8. The job ends as `done` with the check result, or `failed` with the error.

## What survives a restart

The job list survives: it is on the data volume. Running jobs become `interrupted`.
Files already in the bucket survive and are skipped on **Resume**.
Tokens do not survive: they are only in memory.

## With the operator (preview)

With `operator.enabled=true`, each import is a [KWeight](/docs/concepts/kweight-resource/). The
operator runs it as a Kubernetes Job in the target project, with the same import code. The web
UI creates KWeights instead of jobs (`IMPORT_RUNNER=kweights`), and the Activity page shows
them. Tokens typed in the page go into a Secret in the project, owned by the KWeight.
