---
title: The KWeight resource
description: The planned KWeight custom resource and operator (v0.2), as agreed in the design.
sidebar:
  badge:
    text: Planned
    variant: caution
---

:::caution[Planned for v0.2]
Nothing on this page exists yet. It describes the agreed design of the `KWeight` custom resource
and the kweights operator. Field names may still change before the first release.
Today, kweights is a web app with a Helm chart.
:::

## Goal

One Kubernetes resource describes one model import:
"put these Hugging Face files, verified, at this place in this project".

```bash
oc apply -f qwen3.yaml
oc get kweights -n team-a
NAME       SOURCE                     TARGET                 FORMAT  SIZE    PHASE   AGE
qwen3-8b   Qwen/Qwen3-8B-GGUF@a1b2c3  s3: my-s3/qwen3-8b     gguf    4.7Gi   Ready   12m
llama-3b   meta-llama/Llama-3.2-3B    pvc: models/llama-3b   st      6.0Gi   Copying 2m
```

The web UI and any future CLI create KWeights. The operator does the work.

## What already exists, and what kweights adds

The Kubeflow Model Registry has an **async upload Job** (`kubeflow/hub`, `jobs/async-upload`).
It takes `hf://org/model`, `s3://` or `https://` sources and writes to S3 or to an OCI
registry as a ModelCar. It uses `snapshot_download`: the whole repository, then upload.

kweights does not repeat the OCI part. It adds what that Job does not do:

|                    | Model Registry async upload                              | kweights                                                        |
| ------------------ | -------------------------------------------------------- | --------------------------------------------------------------- |
| Files              | Whole repository (every format, every GGUF quantization) | Selected files: one format, one GGUF quantization, helper files |
| Disk needed        | The whole model                                          | The largest single file (S3 target)                             |
| Completeness check | No                                                       | safetensors headers, shards, GGUF magic and splits, tokenizer   |
| Resume             | Starts over                                              | Skips files already present and correct                         |
| PVC target         | No                                                       | Yes, marked as model storage for the dashboard                  |
| Who may import     | Model Registry users                                     | Kubernetes RBAC in the project                                  |
| OCI / ModelCar     | Yes                                                      | No: register in Model Registry and use its Job                  |

## API

Group `kweights.github.io`, version `v1alpha1`. The GitHub org owns this name, so no domain is
needed. Changing the group is cheap only before the first public release.
Kind `KWeight`, plural `kweights`, short name `kw`. Namespaced.

```yaml
apiVersion: kweights.github.io/v1alpha1
kind: KWeight
metadata:
  name: qwen3-8b
  namespace: team-a # the data science project
spec:
  source:
    huggingFace:
      repo: Qwen/Qwen3-8B-GGUF
      revision: main # branch, tag or commit; the commit is pinned in status
      quantization: Q4_K_M # GGUF only; default: the importer's choice (as today)
      include: [] # optional globs; empty = default selection rules
      exclude: []
      tokenSecretRef: # optional, for gated or private models
        name: hf-token
        key: token
  target: # exactly one of s3 or pvc
    s3:
      connection: my-s3 # an OpenShift AI S3 connection (Secret) in this namespace
      path: qwen3-8b # up to 4 levels, as today
    # pvc:
    #   claimName: models          # an existing PVC in this namespace
    #   path: qwen3-8b
    #   markAsModelStorage: true   # set the dashboard annotations (default true)
    #                              # one model per PVC: a PVC that already holds another model is refused
  verify: true # run the completeness check after the copy
  deletionPolicy: Retain # Retain (default) or Delete: delete the files with the KWeight
  suspend: false # true stops a running import; false resumes it
```

```yaml
status:
  phase: Ready # Pending, Downloading, Copying, Verifying, Ready, Failed, Suspended
  observedGeneration: 1
  resolvedRevision: a1b2c3d4... # the commit that was imported
  format: gguf # safetensors, gguf, ...
  quantization: Q4_K_M
  files: { total: 3, done: 3 }
  bytes: { total: 5046586572, done: 5046586572 }
  check: { result: OK, issues: [] }
  storageUri: s3://models-bucket/qwen3-8b # or pvc://models/qwen3-8b
  deploy: # what to pick in the dashboard's Deploy dialog
    connection: my-s3 # or clusterStorage: models
    path: qwen3-8b
  jobName: qwen3-8b-import-7k2q
  startTime: ...
  completionTime: ...
  conditions: # Ready, Verified, TargetAvailable, Conflict
    - type: Ready
      status: "True"
      reason: Verified
```

Printer columns: SOURCE, TARGET, FORMAT, SIZE, PHASE, AGE.

Spec changes after the import has started are refused (validation rule), except `suspend`.
To import another revision, create another KWeight.

## How it works

```
KWeight ──► operator ──► Job in the same namespace ──► importer (Python, today's code)
   ▲                                                      │
   └──────────── status (progress, check, deploy) ◄───────┘
```

1. **Validate.** The connection Secret exists and is an S3 connection; or the PVC exists.
   Another KWeight writing to the same place → condition `Conflict`, no Job.
2. **Run a Job** in the KWeight's namespace, owned by the KWeight:
   - image: the kweights image, entrypoint `python -m kweights.importer`;
   - S3 keys: `secretKeyRef` to the connection Secret (they never leave the namespace);
   - Hugging Face token: `secretKeyRef` to `tokenSecretRef`;
   - S3 target: a staging volume sized for the largest file (ephemeral volume);
   - PVC target: the PVC is mounted and files are written in place (temporary name, then rename);
   - restricted security context; `backoffLimit` retries skip finished files.
3. **Report progress.** The importer patches its own KWeight's status. It runs as a
   per-namespace ServiceAccount `kweights-importer` that may only patch `kweights/status`
   in that namespace. The operator creates it on first use.
4. **Finish.** Check result, `storageUri` and `deploy` go into status. For a PVC target with
   `markAsModelStorage`, the operator sets `dashboard.opendatahub.io/model-name` and
   `dashboard.opendatahub.io/model-path` on the PVC so the dashboard offers it as model storage.
5. **Delete.** `Retain`: the files stay. `Delete`: a finalizer runs a cleanup Job first.

## Permissions

- The chart adds aggregated ClusterRoles: create/edit KWeights joins the `edit` and `admin`
  roles; read joins `view`. Project members get access without extra RoleBindings.
- Creating a KWeight lets its Job use the project's connections and token Secrets. The `edit`
  role can read those Secrets anyway. Granting KWeight creation alone to someone who may not
  read Secrets would hand them that access: the docs say so. A validating webhook that checks
  `get secrets` for the creator can come later.
- The operator needs, cluster-wide: KWeights (all verbs), Jobs (create, delete, watch),
  Secrets (get: only to check that a connection exists and is S3), PVCs (get, patch for the
  annotations), ServiceAccounts, Roles and RoleBindings (create, for `kweights-importer`).
  Like today, `namespaces` in the chart can limit it to listed namespaces.

## The web UI in v0.2

The web app keeps sign-in, bucket browsing and delete. "Import" creates a KWeight. It checks,
as today, that the user may create KWeights in the project (SubjectAccessReview), creates it
with its own service account, and records the user in the annotation
`kweights.github.io/created-by`. A token typed in the UI goes into a Secret owned by the
KWeight and deleted when the import ends. The Activity page lists KWeights.
The SQLite job store goes away.

## Not in v0.2

OCI output (use Model Registry). URI deploys. Registering in Model Registry (v0.3:
`spec.register`). An oc/kubectl plugin. Adopting models that were copied without kweights.
