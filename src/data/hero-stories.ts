// Imports shown in the hero animation. File names and sizes are real (Hugging Face API);
// the selection follows kweights' default rules. Nothing is downloaded.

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
    repo: "Qwen/Qwen2.5-7B-Instruct",
    access: "public",
    target: { kind: "s3", name: "my-s3" },
    folder: "qwen2.5-7b-instruct",
    rows: [
      { name: "config.json", bytes: 663 },
      { name: "model-00001-of-00004.safetensors", bytes: 3945441440 },
      { name: "model-00002-of-00004.safetensors", bytes: 3864726352 },
      { name: "model-00003-of-00004.safetensors", bytes: 3864726424 },
      { name: "model-00004-of-00004.safetensors", bytes: 3556377672 },
      { name: "tokenizer.json", bytes: 7031645 },
      { name: "+ 7 small files", bytes: 4501555 },
    ],
    skipped: ".gitattributes",
    checks: [
      "config.json readable",
      "4 of 4 shards present",
      "safetensors sizes match headers",
      "tokenizer files present",
    ],
  },
  {
    id: "gguf",
    chip: "GGUF",
    repo: "bartowski/Qwen2.5-7B-Instruct-GGUF",
    access: "public",
    target: { kind: "pvc", name: "qwen-models" },
    folder: "qwen2.5-7b-instruct-gguf-q4_k_m",
    rows: [
      { name: "README.md", bytes: 10166 },
      { name: "Qwen2.5-7B-Instruct-Q4_K_M.gguf", bytes: 4683074240 },
    ],
    skipped: "23 other quantizations, imatrix",
    checks: ["GGUF magic bytes", "split parts complete", "one model in the folder"],
  },
  {
    id: "gated",
    chip: "Gated",
    repo: "meta-llama/Llama-3.1-8B-Instruct",
    access: "gated · token in memory only",
    target: { kind: "s3", name: "my-s3" },
    folder: "llama-3.1-8b-instruct",
    rows: [
      { name: "config.json", bytes: 855 },
      { name: "model-00001-of-00004.safetensors", bytes: 4976698672 },
      { name: "model-00002-of-00004.safetensors", bytes: 4999802720 },
      { name: "model-00003-of-00004.safetensors", bytes: 4915916176 },
      { name: "model-00004-of-00004.safetensors", bytes: 1168138808 },
      { name: "tokenizer.json", bytes: 9085657 },
      { name: "+ 7 small files", bytes: 136143 },
    ],
    skipped: "original/ (16.1 GB), .gitattributes",
    checks: [
      "config.json readable",
      "4 of 4 shards present",
      "safetensors sizes match headers",
      "tokenizer files present",
    ],
  },
];
