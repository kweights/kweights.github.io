// The simulated import: model lookup, file selection, folder name, a fake transfer and the check.
// Simulated buckets live in memory, so a second import into the same folder skips finished files.
import data from "../../data/demo-models.json";
import { el, formatBytes, reducedMotion } from "../format";
import { checkFolder, checkPrefix, parseModelRef, type DemoModel } from "./rules";

const MODELS = data.models as DemoModel[];
const PROJECTS: Record<string, string[]> = {
  "team-llm": ["my-s3", "shared-models"],
  "research-sandbox": ["sandbox-bucket"],
};
const JOB_SECONDS = 9; // a whole simulated import takes about this long

type FileState = "waiting" | "downloading" | "uploading" | "done" | "skipped";
interface JobFile {
  p: string;
  s: number;
  state: FileState;
  done: number; // simulated bytes moved (download + upload = 2 × size)
}
interface Job {
  model: DemoModel;
  project: string;
  conn: string;
  prefix: string;
  files: JobFile[];
  state: "queued" | "running" | "done" | "cancelled";
}

export function initDemo(): void {
  const root = document.querySelector<HTMLElement>("[data-demo]");
  if (!root) return;
  const $ = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-demo-${name}]`) as T;

  const ui = {
    form: $<HTMLFormElement>("form"),
    input: root.querySelector<HTMLInputElement>("#demo-model")!,
    msg: $("msg"),
    main: $("main"),
    repo: $("repo"),
    meta: $("meta"),
    token: $("token"),
    files: $("files"),
    total: $("total"),
    project: $<HTMLSelectElement>("project"),
    conn: $<HTMLSelectElement>("conn"),
    prefix: $<HTMLInputElement>("prefix"),
    prefixMsg: $("prefix-msg"),
    start: $<HTMLButtonElement>("start"),
    job: $("job"),
    state: $("state"),
    bar: $("bar"),
    jobMsg: $("job-msg"),
    cancel: $<HTMLButtonElement>("cancel"),
    resume: $<HTMLButtonElement>("resume"),
    result: $("result"),
    resultTitle: $("result-title"),
    checks: $("checks"),
    deploy: $("deploy"),
    deployTitle: $("deploy-title"),
    depProject: $("dep-project"),
    depConn: $("dep-conn"),
    depPath: $("dep-path"),
    live: $("live"),
  };
  if (Object.values(ui).some((x) => !x)) return;
  const presets = [...root.querySelectorAll<HTMLButtonElement>("[data-demo-preset]")];

  const buckets = new Map<string, Map<string, number>>(); // "project/conn" -> key -> size
  let model: DemoModel | null = null;
  let selected = new Set<string>();
  let typedPrefix: string | null = null;
  let lastQuant: string | null = null;
  let job: Job | null = null;
  let raf = 0;
  let last = 0;

  const bucket = (project: string, conn: string) => {
    const key = `${project}/${conn}`;
    if (!buckets.has(key)) buckets.set(key, new Map());
    return buckets.get(key)!;
  };
  const running = () => job !== null && (job.state === "queued" || job.state === "running");
  const say = (text: string) => {
    ui.live.textContent = "";
    window.setTimeout(() => (ui.live.textContent = text), 50);
  };

  // ---------- Project and connection ----------
  for (const p of Object.keys(PROJECTS)) ui.project.append(new Option(p, p));
  function fillConnections() {
    ui.conn.replaceChildren(...PROJECTS[ui.project.value]!.map((c) => new Option(c, c)));
  }
  fillConnections();

  // ---------- Model and files ----------
  function chosenQuants(): string[] {
    if (!model) return [];
    return [...new Set(model.files.filter((f) => selected.has(f.p) && f.q).map((f) => f.q!))];
  }

  function suggestedPrefix(): string {
    if (!model) return "";
    if (!model.gguf) return model.prefix;
    const quants = chosenQuants();
    const q = lastQuant && quants.includes(lastQuant) ? lastQuant : quants[0];
    return q ? `${model.prefix_base}-${q}` : model.prefix_base;
  }

  function load(m: DemoModel, revision: string) {
    model = m;
    selected = new Set(m.files.filter((f) => f.on).map((f) => f.p));
    lastQuant = m.files.find((f) => f.on && f.q)?.q ?? null;
    typedPrefix = null;
    ui.main.hidden = false;
    ui.repo.textContent = m.repo;
    ui.meta.textContent = `revision ${revision}${revision === "main" ? ` (${m.sha.slice(0, 7)})` : ""} · ${
      m.gated ? "gated" : "open"
    }${m.gguf ? " · GGUF" : ""} · ${m.files.length} files in the repository`;
    ui.token.hidden = !m.gated;
    presets.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.demoPreset === m.repo)));
    renderFiles();
    update();
  }

  function renderFiles() {
    if (!model) return;
    ui.files.replaceChildren(
      ...model.files.map((f) => {
        const li = el("li");
        const label = el("label");
        const box = el("input");
        box.type = "checkbox";
        box.checked = selected.has(f.p);
        box.addEventListener("change", () => {
          if (box.checked) {
            selected.add(f.p);
            if (f.q) lastQuant = f.q;
          } else selected.delete(f.p);
          update();
        });
        label.append(box, el("span", "name", f.p), el("span", "size", formatBytes(f.s)));
        if (f.why) label.append(el("span", "why", `not ticked: ${f.why}`));
        li.append(label);
        return li;
      }),
    );
  }

  function update() {
    if (!model) return;
    const chosen = model.files.filter((f) => selected.has(f.p));
    const size = chosen.reduce((s, f) => s + f.s, 0);
    const largest = chosen.reduce((s, f) => Math.max(s, f.s), 0);
    ui.total.textContent = `${chosen.length} of ${model.files.length} files · ${formatBytes(size)} · staging needs ${formatBytes(largest)}`;
    if (typedPrefix === null) ui.prefix.value = suggestedPrefix();

    let problem = "";
    let warning = "";
    let prefix = "";
    try {
      prefix = checkPrefix(ui.prefix.value);
    } catch (e) {
      problem = (e as Error).message;
    }
    const quants = chosenQuants();
    if (!problem) {
      const exists = [...bucket(ui.project.value, ui.conn.value).keys()].some((k) =>
        k.startsWith(`${prefix}/`),
      );
      if (running() && job!.prefix === prefix) problem = "An import into this folder is running.";
      else if (exists)
        warning =
          "This folder exists: files with the same name and size are skipped, others are overwritten.";
    }
    if (model.gguf && quants.length > 1)
      warning = `${quants.length} quantizations ticked (${quants.join(", ")}): they would share one folder, and the GGUF runtime then needs MODEL_FILE.`;
    ui.prefixMsg.textContent = problem || warning || `New folder: ${prefix}/`;
    ui.prefixMsg.className = problem ? "is-error" : warning ? "is-warn" : "";
    ui.start.disabled = !!problem || chosen.length === 0 || running();
    ui.start.textContent = `Import into ${ui.conn.value}`;
  }

  function lookup(value: string) {
    if (running()) {
      ui.msg.textContent = "Wait for the running import to finish, or cancel it.";
      return;
    }
    try {
      const ref = parseModelRef(value);
      const m = MODELS.find((x) => x.repo.toLowerCase() === ref.repo.toLowerCase());
      if (!m) {
        ui.msg.textContent = `The simulation knows only the example models. ${ref.repo} would be looked up on huggingface.co in kweights.`;
        ui.msg.classList.add("is-error");
        return;
      }
      ui.msg.textContent = "";
      ui.msg.classList.remove("is-error");
      ui.input.value = m.repo;
      load(m, ref.revision);
    } catch (e) {
      ui.msg.textContent = (e as Error).message;
      ui.msg.classList.add("is-error");
    }
  }

  // ---------- The simulated job ----------
  function startJob() {
    if (!model) return;
    const prefix = checkPrefix(ui.prefix.value);
    job = {
      model,
      project: ui.project.value,
      conn: ui.conn.value,
      prefix,
      files: model.files
        .filter((f) => selected.has(f.p))
        .map((f) => ({ p: f.p, s: f.s, state: "waiting", done: 0 })),
      state: "queued",
    };
    ui.job.hidden = false;
    ui.result.hidden = true;
    say(`Import of ${model.repo} started`);
    run();
  }

  function run() {
    if (!job) return;
    job.state = "queued";
    ui.cancel.hidden = false;
    ui.resume.hidden = true;
    update();
    render();
    window.setTimeout(() => {
      if (!job || job.state !== "queued") return;
      job.state = "running";
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }, 400);
  }

  function tick(now: number) {
    if (!job || job.state !== "running") return;
    const total = job.files.reduce((s, f) => s + f.s * 2, 0);
    const rate = total / JOB_SECONDS; // bytes per second of simulated time
    let budget = (Math.min(now - last, 100) / 1000) * rate * (reducedMotion() ? 20 : 1);
    last = now;
    const store = bucket(job.project, job.conn);
    for (const f of job.files) {
      if (f.state === "done" || f.state === "skipped") continue;
      if (f.state === "waiting" && store.get(`${job.prefix}/${f.p}`) === f.s) {
        f.state = "skipped"; // already in the bucket with the right size
        continue;
      }
      const step = Math.min(budget, f.s * 2 - f.done);
      f.done += step;
      budget -= step;
      f.state = f.done >= f.s * 2 ? "done" : f.done >= f.s ? "uploading" : "downloading";
      if (f.state === "done") store.set(`${job.prefix}/${f.p}`, f.s);
      if (budget <= 0) break;
    }
    render();
    if (job.files.every((f) => f.state === "done" || f.state === "skipped")) finish();
    else raf = requestAnimationFrame(tick);
  }

  function render() {
    if (!job) return;
    const total = job.files.reduce((s, f) => s + f.s, 0);
    const moved = job.files.reduce(
      (s, f) => s + (f.state === "skipped" ? f.s : Math.min(f.s, f.done / 2)),
      0,
    );
    const finished = job.files.filter((f) => f.state === "done" || f.state === "skipped").length;
    ui.bar.style.width = `${total ? (moved / total) * 100 : 100}%`;
    ui.state.dataset.state = job.state;
    ui.state.textContent = job.state;
    const current = job.files.find((f) => f.state === "downloading" || f.state === "uploading");
    const where = `${job.project} · ${job.conn} · ${job.prefix}/`;
    const skipped = job.files.filter((f) => f.state === "skipped").length;
    let line = `${formatBytes(moved)} of ${formatBytes(total)} · ${finished} of ${job.files.length} files`;
    if (skipped) line += ` (${skipped} skipped: already in the bucket)`;
    if (current) {
      const pct = Math.round(((current.done % current.s) / current.s) * 100);
      line += ` · ${current.state === "downloading" ? "Downloading" : "Uploading"} ${current.p} (${pct}%)`;
    }
    ui.jobMsg.textContent = `${where}\n${line}`;
  }

  function finish() {
    if (!job) return;
    job.state = "done";
    cancelAnimationFrame(raf);
    render();
    const store = bucket(job.project, job.conn);
    const folder = new Map<string, number>();
    for (const [k, s] of store)
      if (k.startsWith(`${job.prefix}/`)) folder.set(k.slice(job.prefix.length + 1), s);
    const check = checkFolder(folder, job.model);
    ui.result.hidden = false;
    ui.resultTitle.textContent =
      check.status === "OK"
        ? "Check passed: the model is complete."
        : check.status === "WARN"
          ? "Check: warnings"
          : "Check failed: do not deploy this folder";
    ui.checks.replaceChildren(
      ...check.passed.map((t) => el("li", "ok", t)),
      ...check.issues.map((t) =>
        el(
          "li",
          t.includes("missing") || t.includes("unreadable") || t === "no weight files"
            ? "bad"
            : "warn",
          t,
        ),
      ),
    );
    ui.deploy.hidden = check.status === "FAIL";
    ui.deployTitle.hidden = ui.deploy.hidden;
    ui.depProject.textContent = job.project;
    ui.depConn.textContent = job.conn;
    ui.depPath.textContent = job.prefix;
    ui.cancel.hidden = true;
    say(`Import done. ${ui.resultTitle.textContent}`);
    update();
  }

  // ---------- Events ----------
  ui.form.addEventListener("submit", (e) => {
    e.preventDefault();
    lookup(ui.input.value);
  });
  presets.forEach((b) => b.addEventListener("click", () => lookup(b.dataset.demoPreset!)));
  root.querySelectorAll<HTMLButtonElement>("[data-demo-select]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!model) return;
      const how = b.dataset.demoSelect;
      selected = new Set(
        model.files.filter((f) => how === "all" || (how === "recommended" && f.on)).map((f) => f.p),
      );
      renderFiles();
      update();
    }),
  );
  ui.project.addEventListener("change", () => {
    fillConnections();
    update();
  });
  ui.conn.addEventListener("change", update);
  ui.prefix.addEventListener("input", () => {
    typedPrefix = ui.prefix.value;
    update();
  });
  ui.start.addEventListener("click", startJob);
  ui.cancel.addEventListener("click", () => {
    if (!job || !running()) return;
    job.state = "cancelled";
    cancelAnimationFrame(raf);
    // A partly transferred file starts again; finished files stay in the bucket.
    job.files.forEach((f) => {
      if (f.state === "downloading" || f.state === "uploading") {
        f.state = "waiting";
        f.done = 0;
      }
    });
    ui.cancel.hidden = true;
    ui.resume.hidden = false;
    render();
    update();
    say("Import cancelled. Resume skips the files that are already in the bucket.");
  });
  ui.resume.addEventListener("click", () => {
    if (!job) return;
    job.files.forEach((f) => {
      if (f.state === "done") {
        f.state = "waiting"; // the next run sees them in the bucket and skips them
        f.done = 0;
      }
    });
    run();
  });

  lookup(MODELS[0]!.repo);
}
