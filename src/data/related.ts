// Related work, as described in the main repository's README and design doc.
// Be fair: say what each project does well, and where kweights differs.

export interface Related {
  name: string;
  href?: string;
  by: string;
  does: string;
  next: string;
}

export const related: Related[] = [
  {
    name: "ODH Tools & Extensions Companion (odh-tec)",
    href: "https://github.com/rh-aiservices-bu/odh-tec",
    by: "Red Hat AI Services team",
    does: "A personal workbench tool: an S3 and PVC browser, Hugging Face import to S3 or PVC with streaming, and a VRAM estimator.",
    next: "kweights is a shared cluster service instead: per-project RBAC on OpenShift AI connections, sign-in, background jobs that survive restarts, file selection and completeness checks. The two work well side by side.",
  },
  {
    name: "OpenShift AI model catalog",
    by: "OpenShift AI 3.3 and later",
    does: "Deploys public, non-gated Hugging Face models directly, as OCI images (ModelCar), when the cluster has internet access.",
    next: "kweights covers gated and private models, clusters with slow or restricted internet (download once into in-cluster S3), GGUF models for llama.cpp, and checks before deploy.",
  },
  {
    name: "Kubeflow Model Registry async upload job",
    href: "https://github.com/kubeflow/hub",
    by: "Kubeflow",
    does: "A Job that copies a whole repository (hf://, s3:// or https://) to S3, or to an OCI registry as a ModelCar.",
    next: "kweights does not repeat the OCI part. It adds file selection, completeness checks, resume and per-project RBAC, and PVC targets (preview). Registering in Model Registry is on the roadmap.",
  },
  {
    name: "KServe hf:// storage URI",
    by: "KServe",
    does: "Pulls the model from Hugging Face every time the model server starts.",
    next: "Simple, but each start depends on Hugging Face being reachable. kweights downloads once into the cluster.",
  },
  {
    name: "Command-line tools",
    by: "hf download plus aws s3 sync, mirror scripts",
    does: "Download on one machine, then copy to the bucket.",
    next: "Fine for one person. No permissions, checks or history.",
  },
];

// The comparison with the Model Registry async upload job (docs/design/kweight-crd.md).
export const registryTable: {
  row: string;
  registry: string;
  kweights: string;
  /** Short status tag, e.g. "preview": the code exists, not yet tested on a cluster. */
  tag?: string;
}[] = [
  {
    row: "Files",
    registry: "Whole repository: every format, every GGUF quantization",
    kweights: "Selected files: one format, one GGUF quantization, helper files",
  },
  {
    row: "Disk needed",
    registry: "The whole model",
    kweights: "The largest single file (S3 target)",
  },
  {
    row: "Completeness check",
    registry: "No",
    kweights: "safetensors headers, shards, GGUF magic and splits, tokenizer",
  },
  { row: "Resume", registry: "Starts over", kweights: "Skips files already present and correct" },
  {
    row: "PVC target",
    registry: "No",
    kweights: "Yes, marked as model storage for the dashboard",
    tag: "preview",
  },
  {
    row: "Who may import",
    registry: "Model Registry users",
    kweights: "Kubernetes RBAC in the project",
  },
  {
    row: "OCI / ModelCar",
    registry: "Yes",
    kweights: "No: register in Model Registry and use its Job",
  },
];
