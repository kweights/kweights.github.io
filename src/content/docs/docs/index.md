---
title: Overview
description: What kweights is, what it does today, and what is planned.
---

kweights loads Hugging Face models into Kubernetes and OpenShift AI, verified and ready to serve.

:::caution[Early development]
kweights v0.1 is a web app with a Helm chart. The backend, web UI, images and chart exist and
pass their tests. The `KWeight` resource and its operator are in preview. Nothing has been tried
on a cluster yet, and there is no release.
:::

## The problem

Getting a model from Hugging Face into OpenShift AI usually means: start a workbench, download
the model in a notebook, upload it to S3 with a script, and hope that every shard arrived.
Large models take hours. Downloads break. Tokens and S3 keys end up in notebooks.
A missing file only shows up when the model server fails to start.

## What kweights does

kweights is a small web service that runs in the cluster.

1. **Select.** You paste a Hugging Face repository id or link. kweights reads the model card
   and ticks the files a model server needs. You pick a project, a target in it, and a folder.
   The target is one of the project's S3 connections, or a PVC (cluster storage).
2. **Download.** A background job downloads each file. It uploads it to the connection's
   bucket, or writes it to the PVC. It keeps running when you close the browser.
3. **Verify.** kweights checks that the model folder is complete and records where it came from.
4. **Serve.** kweights shows what to enter in OpenShift AI's **Deploy model** form: the
   connection and path, or the PVC and path. A PVC is marked as model storage, so the form
   offers it.

Who may import where is decided by the cluster's own RBAC.

## Today and planned

| Feature                                                                    | Status         |
| -------------------------------------------------------------------------- | -------------- |
| Web app: Import, Models and Activity pages                                 | v0.1           |
| S3 connections of OpenShift AI data science projects, or one shared bucket | v0.1           |
| Kubernetes RBAC per project, checked with `SubjectAccessReview`            | v0.1           |
| Sign-in: OpenShift login, OpenID Connect, trusted proxy                    | v0.1           |
| File selection, completeness checks, provenance file, deploy hint          | v0.1           |
| Background jobs that survive browser close and restarts                    | v0.1           |
| Helm chart, Prometheus metrics                                             | v0.1           |
| `KWeight` custom resource and operator (`oc get kweights`)                 | Preview (v0.2) |
| PVC targets, marked as model storage for the dashboard                     | Preview (v0.2) |
| Register imported models in Model Registry                                 | Planned, later |
| Install from OperatorHub                                                   | Planned, later |

## Where to go next

- [Install kweights](/docs/getting-started/installation/) with Helm.
- [Import your first model](/docs/getting-started/first-import/).
- Read the [architecture](/docs/concepts/architecture/) and the
  [security model](/docs/concepts/security/).
- See [related projects](/docs/project/related-projects/) to choose the right tool.
