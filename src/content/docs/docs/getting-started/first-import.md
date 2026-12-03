---
title: Your first import
description: Import a small public model into an S3 connection and deploy it.
---

This walk-through imports a small public model. It takes a few minutes.

## Before you start

- kweights is [installed](/docs/getting-started/installation/) and you can open its route.
- You have a data science project in OpenShift AI with an S3 connection.
  Add one in the dashboard: open the project, then **Connections**, then **Add connection**,
  type **S3 compatible object storage**.
- You have the `edit` or `admin` role in that project.

## 1. Sign in

Open the kweights route and sign in. The masthead shows your user name.
If the project picker is empty, you have no project where you may import. Ask a project admin.

## 2. Look up the model

1. On the **Import** page, type `Qwen/Qwen2.5-0.5B-Instruct` in **Hugging Face model**.
2. Choose **Look up**.

kweights reads the model card. It shows the parameters, the download size, and the files.
The files a model server needs are ticked.

## 3. Choose the target

1. Pick the **Project** and the **S3 connection**.
2. Keep the suggested **Folder in the bucket**, `qwen2.5-0.5b-instruct`, or type another one.
3. Choose **Import into** _your connection_.

The **Activity** page opens and shows the job.

## 4. Wait for the check

The job downloads each file, uploads it, and moves to the next one.
When all files are in the bucket, kweights checks the folder.
A finished job says **Check passed: the model is complete.**

## 5. Deploy

1. Open the **Models** page and expand the folder.
2. The **Deploy in OpenShift AI** box shows the project, connection and path.
3. In the OpenShift AI dashboard, open the project, choose **Deploy model**, pick that
   connection and enter that path.

## Next steps

- [Import a gated model](/docs/user-guides/import/#gated-and-private-models) with a token.
- [Import a GGUF model](/docs/user-guides/import/#gguf-repositories) for llama.cpp.
