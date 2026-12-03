// Replays the example imports in the hero card: files one by one, then the checks,
// then the deploy hint. With reduced motion the card only switches between finished states.
import { stories, targetLabel, type HeroStory } from "../data/hero-stories";
import { el, formatBytes, reducedMotion } from "./format";

const FILE_MS = 1100; // time for the largest file of a story
const CHECK_MS = 380;
const HOLD_MS = 3200;

export function initHero(): void {
  const root = document.querySelector<HTMLElement>("[data-hero]");
  if (!root) return;
  const q = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
  const ui = {
    state: q("[data-hero-state]"),
    repo: q("[data-hero-repo]"),
    access: q("[data-hero-access]"),
    target: q("[data-hero-target]"),
    folder: q("[data-hero-folder]"),
    kind: q("[data-hero-kind]"),
    name: q("[data-hero-name]"),
    path: q("[data-hero-path]"),
    rows: q("[data-hero-rows]"),
    skipped: q("[data-hero-skipped]"),
    checks: q("[data-hero-checks]"),
    deploy: q("[data-hero-deploy]"),
    toggle: q<HTMLButtonElement>("[data-hero-toggle]"),
  };
  if (Object.values(ui).some((x) => !x)) return;
  const chips = [...document.querySelectorAll<HTMLButtonElement>("[data-hero-story]")];

  let index = 0;
  let playing = !reducedMotion();
  let raf = 0;
  let startedAt = 0;
  let pausedAt = 0;
  let bars: HTMLElement[] = [];
  let rows: HTMLElement[] = [];
  let checkItems: HTMLElement[] = [];
  let schedule: { start: number; end: number }[] = [];
  let story: HeroStory = stories[0]!;

  function setState(state: "running" | "checking" | "done") {
    ui.state!.dataset.state = state;
    ui.state!.textContent =
      state === "running" ? "Importing" : state === "checking" ? "Checking" : "Verified";
  }

  function render(s: HeroStory) {
    story = s;
    ui.repo!.textContent = s.repo;
    ui.access!.textContent = s.access;
    ui.target!.textContent = targetLabel(s.target);
    ui.folder!.textContent = s.folder;
    ui.kind!.textContent = s.target.kind === "s3" ? "connection" : "cluster storage";
    ui.name!.textContent = s.target.name;
    ui.path!.textContent = s.folder;
    ui.skipped!.textContent = s.skipped;
    ui.rows!.replaceChildren();
    rows = [];
    bars = [];
    for (const r of s.rows) {
      const li = el("li");
      const bar = el("span", "bar");
      bar.setAttribute("aria-hidden", "true");
      const fill = el("i");
      bar.append(fill);
      li.append(el("span", "name", r.name), el("span", "size", formatBytes(r.bytes)), bar);
      ui.rows!.append(li);
      rows.push(li);
      bars.push(fill);
    }
    ui.checks!.replaceChildren(...s.checks.map((c) => el("li", undefined, c)));
    checkItems = [...ui.checks!.children] as HTMLElement[];
    // Each file takes time by the logarithm of its size, so small files still show up.
    const max = Math.max(...s.rows.map((r) => Math.log10(r.bytes + 10)));
    let t = 0;
    schedule = s.rows.map((r) => {
      const d = 180 + (FILE_MS * Math.log10(r.bytes + 10)) / max;
      const slot = { start: t, end: t + d };
      t += d;
      return slot;
    });
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.heroStory === s.id)));
  }

  function draw(elapsed: number) {
    const filesEnd = schedule.at(-1)!.end;
    schedule.forEach((slot, i) => {
      const p = Math.min(1, Math.max(0, (elapsed - slot.start) / (slot.end - slot.start)));
      bars[i]!.style.setProperty("--p", String(p));
      rows[i]!.classList.toggle("is-done", p >= 1);
    });
    const checksOn = Math.floor((elapsed - filesEnd) / CHECK_MS);
    checkItems.forEach((c, i) => c.classList.toggle("is-on", i < checksOn));
    const checksEnd = filesEnd + (checkItems.length + 1) * CHECK_MS;
    ui.deploy!.classList.toggle("is-on", elapsed >= checksEnd);
    setState(elapsed < filesEnd ? "running" : elapsed < checksEnd ? "checking" : "done");
    return elapsed >= checksEnd + HOLD_MS;
  }

  function frame(now: number) {
    if (draw(now - startedAt)) {
      index = (index + 1) % stories.length;
      render(stories[index]!);
      startedAt = now;
    }
    raf = requestAnimationFrame(frame);
  }

  function play() {
    playing = true;
    startedAt = performance.now() - pausedAt;
    raf = requestAnimationFrame(frame);
    ui.toggle!.textContent = "Pause";
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    pausedAt = performance.now() - startedAt;
    ui.toggle!.textContent = "Play";
  }

  chips.forEach((chip, i) =>
    chip.addEventListener("click", () => {
      index = i;
      render(stories[i]!);
      pausedAt = 0;
      startedAt = performance.now();
      if (!playing) draw(Number.MAX_SAFE_INTEGER);
    }),
  );
  ui.toggle!.addEventListener("click", () => (playing ? pause() : play()));

  // Stop when the hero is off screen, to save battery.
  const io = new IntersectionObserver(([entry]) => {
    if (!entry) return;
    if (!entry.isIntersecting && playing) {
      pause();
      root.dataset.autoPaused = "1";
    } else if (entry.isIntersecting && root.dataset.autoPaused) {
      delete root.dataset.autoPaused;
      play();
    }
  });

  render(story);
  if (playing) {
    play();
    io.observe(root);
  } else {
    draw(Number.MAX_SAFE_INTEGER);
    ui.toggle!.textContent = "Play";
  }
}
