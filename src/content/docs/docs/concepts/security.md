---
title: Security model
description: What kweights stores, what it can reach, and how access is decided.
---

## Access

- RBAC decides access. The service account asks the API server (`SubjectAccessReview`) whether
  the signed-in user may `get secrets` (import) or `create rolebindings` (delete) in the project.
  See [access and permissions](/docs/administration/access/).
- Access is checked again when a queued job starts.
- Members of `adminGroups` manage all jobs but get no project access.

## Secrets

- **S3 keys** stay in the connection Secrets. kweights reads them when a job runs. They are
  never sent to the browser, logged, or stored in the job database. Jobs store the project,
  connection name and user.
- **Hugging Face tokens** are held in memory for the duration of a job and never written to disk.
- **OIDC sessions** are a signed cookie with the user name, display name, e-mail and groups.
  No provider tokens are kept.

## Least privilege

The service account may list namespaces, read Secrets and create SubjectAccessReviews.
Nothing else. `connections.namespaces` limits Secret access to listed namespaces.

## Web hardening

- A Content Security Policy and HSTS.
- A CSRF header (`X-Kweights: 1`) on every write.
- No cross-origin requests.
- Users see only their own jobs.

## The pod

- Runs as non-root with a read-only root file system, no privilege escalation, all capabilities
  dropped.
- A NetworkPolicy limits who may reach the web and metrics ports.
- In `proxy` mode, the chart refuses an install where anything but the proxy could reach
  kweights.

## Reporting a vulnerability

Do not open a public issue. Use GitHub's private reporting on the
[kweights repository](https://github.com/kweights/kweights/security): **Security → Report a
vulnerability**. You get an answer within seven days.

## This website

This site sets no cookies, has no analytics, and loads nothing from other sites.
