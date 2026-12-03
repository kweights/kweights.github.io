// The documentation sidebar, laid out like Kubeflow's docs:
// overview, getting started, user guides, administration, concepts, reference, project.
// The pages come from docs/ in the kweights code repository (scripts/sync-docs.mjs).
// A new page there needs its slug here: docs/<folder>/<file name without .md>.
export const sidebar = [
  { label: "Overview", slug: "docs" },
  {
    label: "Getting started",
    items: ["docs/getting-started/installation", "docs/getting-started/first-import"],
  },
  {
    label: "User guides",
    items: [
      "docs/user-guides/import",
      "docs/user-guides/models",
      "docs/user-guides/activity",
      "docs/user-guides/deploy",
    ],
  },
  {
    label: "Administration",
    items: [
      "docs/administration/authentication",
      "docs/administration/access",
      "docs/administration/storage",
      "docs/administration/operations",
    ],
  },
  {
    label: "Concepts",
    items: [
      "docs/concepts/architecture",
      "docs/concepts/security",
      "docs/concepts/kweight-resource",
    ],
  },
  {
    label: "Reference",
    items: ["docs/reference/configuration", "docs/reference/helm-values", "docs/reference/metrics"],
  },
  {
    label: "Project",
    items: ["docs/project/roadmap", "docs/project/related-projects", "docs/project/contributing"],
  },
];
