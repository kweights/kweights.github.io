---
title: Deploy an imported model
description: Use the deploy hint to point OpenShift AI's Deploy model form at the imported folder.
---

kweights does not deploy models. It tells you what to enter in OpenShift AI's
**Deploy model** form.

## Find the deploy hint

1. Open the **Models** page and pick the project and connection.
2. Expand the folder. Its status should be `OK`.
3. The box **Deploy in OpenShift AI** shows the **Project**, the **Connection** and the **Path**.
   Copy the path.

## Deploy in OpenShift AI

1. In the OpenShift AI dashboard, open the same project.
2. Choose **Deploy model**.
3. For the model location, choose the existing connection that kweights showed.
4. Enter the path.
5. Pick a serving runtime that fits the format:
   a vLLM runtime for safetensors folders, a llama.cpp runtime for GGUF folders.

## GGUF folders with more than one model

If a folder holds several GGUF models, the runtime cannot guess which one to load.
Set `MODEL_FILE` in the deployment, or import each quantization into its own folder (the default).

## With the operator (preview)

With the [KWeight resource](/docs/concepts/kweight-resource/), the same pair is in the
resource's `status.deploy`:

```bash
oc get kw qwen3-8b -n team-a -o jsonpath='{.status.deploy}'
```

For an S3 target it holds the connection and the path. For a PVC it holds the PVC
(`clusterStorage`) and the path. A PVC is marked as model storage, so **Deploy model** offers it
under cluster storage.
