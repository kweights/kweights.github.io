// Feature list for the landing page. Keep it true: "today" means it exists in v0.2,
// "tested" means it exists and was tested on OpenShift AI 3.5 (3 Dec 2026),
// "coming" means it is planned (docs/design/kweight-crd.md in the main repository).

export interface Feature {
  title: string;
  text: string;
  status: "today" | "tested" | "coming";
}

export const features: Feature[] = [
  {
    title: "Uses your OpenShift AI connections and storage",
    text: "Lists the S3 connections of the data science projects you can edit, the same ones the dashboard shows, and with the operator their PVCs. Or one bucket set by the administrator.",
    status: "today",
  },
  {
    title: "Permissions from Kubernetes RBAC",
    text: "Import needs edit rights in the project. Deleting a model needs admin rights. Checked with SubjectAccessReview, whatever the sign-in method.",
    status: "today",
  },
  {
    title: "Pluggable sign-in",
    text: "OpenShift login (oauth-proxy), any OpenID Connect provider (Keycloak, Entra ID, Google, Okta) or a trusted reverse proxy. Chosen at install.",
    status: "today",
  },
  {
    title: "Background imports that survive",
    text: "Jobs keep running when the browser is closed. Downloads resume after network errors. After a pod restart, stopped jobs can be resumed.",
    status: "today",
  },
  {
    title: "File selection",
    text: "One weight format, one GGUF quantization, helper files such as mmproj-*. No original/, ONNX, TensorFlow or Flax copies. Every file can still be ticked by hand.",
    status: "today",
  },
  {
    title: "Completeness checks",
    text: "config.json, weights present and not empty, every shard in the index, safetensors sizes against their headers, GGUF magic bytes and split parts, tokenizer files.",
    status: "today",
  },
  {
    title: "Provenance and deploy hint",
    text: "Each folder gets .kweights.json: repository, revision, who imported it and when. kweights shows what to pick in Deploy model: connection and path, or PVC and path.",
    status: "today",
  },
  {
    title: "Small staging volume, no stored secrets",
    text: "Only the file in transit is stored locally. Hugging Face tokens stay in memory, or with the operator in a Secret owned by the import. S3 keys stay in the connection Secrets and never reach the browser.",
    status: "today",
  },
  {
    title: "Metrics and probes",
    text: "Prometheus metrics, health and readiness probes on a separate port, JSON logs. An optional ServiceMonitor in the chart.",
    status: "today",
  },
  {
    title: "KWeight resource and operator",
    text: "One Kubernetes resource per import: oc apply, oc get kweights. A Go operator runs each import as a Job in the project. Retry, suspend, conflict checks, deletionPolicy. Turn it on with operator.enabled=true.",
    status: "tested",
  },
  {
    title: "PVC targets",
    text: "Import into a PersistentVolumeClaim (cluster storage) in the project. Files are written in place, one model per PVC. The PVC is marked as model storage, so the OpenShift AI dashboard offers it in Deploy model.",
    status: "tested",
  },
];
