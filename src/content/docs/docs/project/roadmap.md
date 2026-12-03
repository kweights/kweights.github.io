---
title: Roadmap
description: What exists, what comes next, and what is not planned.
---

kweights is in early development. There is no release yet.

## v0.1: web app and Helm chart (in progress)

Built and tested:

- The web app: Import, Models and Activity pages.
- Sign-in modes `openshift`, `oidc`, `proxy` and `none`; RBAC with `SubjectAccessReview`.
- File selection, completeness checks, provenance file, deploy hint.
- Background jobs that resume; Prometheus metrics; probes.
- Images on ghcr.io and the Helm chart, built and tested in CI.

Still to do: a first test on an OpenShift AI cluster, then the 0.1.0 release.

## v0.2: KWeight resource and operator (preview)

Written and tested in CI, off by default (`operator.enabled`):

- A namespaced `KWeight` custom resource per import: `oc get kweights`.
- A Go operator runs each import as a Job in the target project.
- PVC targets, marked as model storage for the OpenShift AI dashboard.
- The web UI creates KWeights, into an S3 connection or a PVC.

Still to do: a test on a cluster. See [the KWeight resource](/docs/concepts/kweight-resource/).

## Later

- Register imported models in the Model Registry (`spec.register`). Its tools can then build
  an OCI image (ModelCar).
- Install through OperatorHub (OLM).
- An `oc` / `kubectl` plugin and plain-Kubernetes guides, when users ask for them.

## Not planned

- OCI or ModelCar output: the OpenShift AI model catalog and Model Registry cover packaging.
- Deploying models: kweights hands over to OpenShift AI's **Deploy model**.
- `hf://` URI deploys: KServe does that.

Ideas and votes are welcome in the [issues](https://github.com/kweights/kweights/issues).
