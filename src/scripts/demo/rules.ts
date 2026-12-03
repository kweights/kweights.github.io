// Ports of kweights backend rules, used by the simulated import:
// parse_model_ref (hf.py), default_prefix / gguf_prefix / check_prefix (util.py) and
// check_folder (catalog.py). In the simulation every uploaded file is intact, so only
// missing files can make a check fail.

export interface DemoFile {
  p: string; // path in the repository
  s: number; // size in bytes
  on: boolean; // ticked by default
  q: string | null; // GGUF quantization
  why: string | null; // reason it is not ticked
}

export interface DemoModel {
  repo: string;
  label: string;
  sha: string;
  gated: boolean;
  gguf: boolean;
  prefix: string;
  prefix_base: string;
  files: DemoFile[];
}

export interface CheckResult {
  status: "OK" | "WARN" | "FAIL";
  passed: string[];
  issues: string[];
}

export function parseModelRef(input: string): { repo: string; revision: string } {
  const value = input.trim().replace(/\/+$/, "");
  if (!value) throw new Error("Enter a Hugging Face model URL or repository id.");
  if (!/^https?:\/\//.test(value)) {
    const parts = value.split("/");
    if (parts.length !== 2 || !parts.every(Boolean))
      throw new Error("A repository id looks like 'organization/model'.");
    return { repo: value, revision: "main" };
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Could not find 'organization/model' in the URL.");
  }
  if (url.host !== "huggingface.co" && url.host !== "www.huggingface.co")
    throw new Error("The URL must point to huggingface.co.");
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] === "datasets" || parts[0] === "spaces")
    throw new Error("This is a dataset or Space, not a model.");
  if (parts.length < 2) throw new Error("Could not find 'organization/model' in the URL.");
  const revision =
    parts.length >= 4 && ["tree", "blob", "resolve"].includes(parts[2]!) ? parts[3]! : "main";
  return { repo: `${parts[0]}/${parts[1]}`, revision };
}

const SEGMENT_RE = /^[a-z0-9][a-z0-9._-]{0,127}$/;

export function checkPrefix(input: string): string {
  const prefix = input.trim().replace(/^\/+|\/+$/g, "");
  const parts = prefix ? prefix.split("/") : [];
  if (!parts.length || parts.length > 4 || !parts.every((p) => SEGMENT_RE.test(p))) {
    throw new Error(
      "Folder must be lower-case letters, digits, '.', '_' or '-', up to 4 levels separated by '/'.",
    );
  }
  return prefix;
}

const baseName = (p: string) => p.slice(p.lastIndexOf("/") + 1);
const WEIGHTS = [".safetensors", ".bin", ".pt", ".pth", ".gguf"];
const INDEXES = ["model.safetensors.index.json", "pytorch_model.bin.index.json"];
const TOKENIZERS = [
  "tokenizer.json",
  "tokenizer.model",
  "tokenizer_config.json",
  "vocab.json",
  "vocab.txt",
  "sentencepiece.bpe.model",
  "spiece.model",
];
const SPLIT_RE = /^(.*)-(\d{5})-of-(\d{5})\.gguf$/;
const isGguf = (p: string) => p.endsWith(".gguf") && !/^(mmproj|mtp-)/i.test(baseName(p));
const isWeight = (p: string) => WEIGHTS.some((s) => p.endsWith(s));

/** Shards named in an index file: in the real check they come from its weight_map. */
export function indexShards(model: DemoModel, index: string): string[] {
  const ext = index.startsWith("model.safetensors") ? ".safetensors" : ".bin";
  return model.files
    .map((f) => f.p)
    .filter((p) => !p.includes("/") && /-\d{5,6}-of-\d{5,6}\./.test(p) && p.endsWith(ext));
}

/** folder: relative path -> size, for the files in the bucket folder. */
export function checkFolder(folder: Map<string, number>, model: DemoModel): CheckResult {
  const paths = [...folder.keys()];
  const passed: string[] = [];
  const fail: string[] = [];
  const warn: string[] = [];
  const isModel = paths.includes("config.json") || paths.some((p) => !p.includes("/") && isGguf(p));
  if (!isModel) {
    return {
      status: "WARN",
      passed,
      issues: ["no config.json or GGUF file: this folder cannot be served as a model"],
    };
  }
  const hasHfWeights = paths.some((p) => /\.(safetensors|bin|pt|pth)$/.test(p));
  const ggufs = paths.filter(isGguf);
  if (!hasHfWeights && ggufs.length) {
    passed.push(`GGUF magic bytes in ${ggufs.length} file${ggufs.length === 1 ? "" : "s"}`);
    const splits = new Map<string, { total: number; parts: Set<number> }>();
    for (const p of ggufs) {
      const m = SPLIT_RE.exec(p);
      if (!m) continue;
      const s = splits.get(m[1]!) ?? { total: Number(m[3]), parts: new Set<number>() };
      s.parts.add(Number(m[2]));
      splits.set(m[1]!, s);
    }
    for (const [stem, s] of splits) {
      const missing = [];
      for (let k = 1; k <= s.total; k++) if (!s.parts.has(k)) missing.push(k);
      if (missing.length) fail.push(`${stem}: split parts missing [${missing.join(", ")}]`);
    }
    if (splits.size && !fail.length) passed.push("every part of the split model present");
    const distinct = new Set(ggufs.map((p) => SPLIT_RE.exec(p)?.[1] ?? p));
    if (distinct.size > 1)
      warn.push("several GGUF models in one folder: set MODEL_FILE in the deployment");
    else passed.push("one model in the folder");
  } else {
    if (paths.includes("config.json")) passed.push("config.json readable");
    else fail.push("config.json unreadable (not found)");
    const weights = paths.filter(isWeight);
    if (weights.length) passed.push(`${weights.length} weight files, none empty`);
    else fail.push("no weight files");
    for (const idx of INDEXES.filter((i) => folder.has(i))) {
      const shards = indexShards(model, idx);
      const missing = shards.filter((s) => !folder.has(s));
      if (missing.length)
        fail.push(
          `${missing.length} of ${shards.length} shards missing: ${missing.slice(0, 5).join(", ")}`,
        );
      else passed.push(`${shards.length} of ${shards.length} shards in ${idx} present`);
    }
    const st = weights.filter((p) => p.endsWith(".safetensors"));
    if (st.length) passed.push("safetensors files exactly as long as their headers say");
    if (paths.some((p) => TOKENIZERS.includes(baseName(p)))) passed.push("tokenizer files present");
    else warn.push("no tokenizer files");
  }
  const issues = [...fail, ...warn];
  return { status: fail.length ? "FAIL" : warn.length ? "WARN" : "OK", passed, issues };
}
