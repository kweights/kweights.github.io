// Imports shown in the hero animation. File names and sizes are real (Hugging Face API, read on
// 3 Dec 2026); the selection follows kweights' default rules. Nothing is downloaded.

export interface HeroRow {
  name: string;
  bytes: number;
}

export interface HeroTarget {
  kind: "s3" | "pvc";
  name: string; // the S3 connection or the PVC
}

export interface HeroStory {
  id: string;
  chip: string;
  repo: string;
  access: string;
  target: HeroTarget;
  folder: string;
  rows: HeroRow[];
  skipped: string;
  checks: string[];
}

export const project = "team-llm";

/** "S3 my-s3" or "PVC qwen-models", as the route line of the card shows it. */
export const targetLabel = (t: HeroTarget): string => `${t.kind === "s3" ? "S3" : "PVC"} ${t.name}`;

export const stories: HeroStory[] = [
  {
    id: "safetensors",
    chip: "Safetensors",
    repo: "Qwen/Qwen3.8-27B",
    access: "public",
    target: { kind: "s3", name: "my-s3" },
    folder: "qwen3.8-27b",
    rows: [
      { name: "config.json", bytes: 4312 },
      { name: "model-00001-of-00018.safetensors", bytes: 3966730552 },
      { name: "model-00002-of-00018.safetensors", bytes: 3043080328 },
      { name: "+ 16 more shards", bytes: 48553195896 },
      { name: "tokenizer.json", bytes: 12809320 },
      { name: "+ 11 small files", bytes: 10285037 },
    ],
    skipped: ".gitattributes",
    checks: [
      "config.json readable",
      "18 of 18 shards present",
      "safetensors sizes match headers",
      "tokenizer files present",
    ],
  },
  {
    id: "gguf",
    chip: "GGUF on a PVC",
    repo: "unsloth/Qwen3.8-27B-GGUF",
    access: "public",
    target: { kind: "pvc", name: "qwen-models" },
    folder: "qwen3.8-27b-gguf-q4_k_m",
    rows: [
      { name: "README.md", bytes: 6945 },
      { name: "config.json", bytes: 3760 },
      { name: "Qwen3.8-27B-UD-Q4_K_M.gguf", bytes: 16564259744 },
    ],
    skipped: "25 other quantizations (461 GB), mmproj-*, MTP/, imatrix",
    checks: [
      "GGUF magic bytes",
      "no split parts missing",
      "one model in the folder",
      "PVC marked as model storage",
    ],
  },
  {
    id: "large",
    chip: "Very large",
    repo: "moonshotai/Kimi-K3",
    access: "public · 1.56 TB in 96 shards",
    target: { kind: "s3", name: "my-s3" },
    folder: "kimi-k3",
    rows: [
      { name: "config.json", bytes: 7006 },
      { name: "model-00001-of-000096.safetensors", bytes: 2341216112 },
      { name: "model-00002-of-000096.safetensors", bytes: 16990911504 },
      { name: "+ 94 more shards", bytes: 1541603963832 },
      { name: "tiktoken.model", bytes: 2795286 },
      { name: "+ 15 small files", bytes: 60092290 },
    ],
    skipped: ".eval_results/, .gitattributes",
    checks: [
      "config.json readable",
      "96 of 96 shards present",
      "safetensors sizes match headers",
      "tokenizer files present",
    ],
  },
];
