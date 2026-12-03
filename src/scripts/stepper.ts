// Turns each [data-stepper] into accessible tabs: one panel at a time, arrow keys between tabs.
export function initSteppers(): void {
  document.querySelectorAll<HTMLElement>("[data-stepper]").forEach((root) => {
    if (root.dataset.ready) return;
    root.dataset.ready = "1";
    const list = root.querySelector<HTMLElement>(".step-list");
    const tabs = [...root.querySelectorAll<HTMLButtonElement>(".step-tab")];
    const panels = [...root.querySelectorAll<HTMLElement>(".step-panel")];
    if (!list || tabs.length !== panels.length) return;

    list.setAttribute("role", "tablist");
    list.setAttribute("aria-orientation", "vertical");
    list.querySelectorAll("li").forEach((li) => li.setAttribute("role", "presentation"));
    panels.forEach((p, i) => {
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", tabs[i]!.id);
      p.tabIndex = -1;
    });

    function select(index: number, focus: "tab" | "panel" | null) {
      tabs.forEach((t, i) => {
        const on = i === index;
        t.setAttribute("role", "tab");
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        panels[i]!.hidden = !on;
      });
      const tab = tabs[index]!;
      // On narrow screens the tabs scroll sideways: bring the selected one into view
      // without scrolling the page itself.
      if (list!.scrollWidth > list!.clientWidth) {
        list!.scrollTo({ left: tab.parentElement!.offsetLeft - list!.offsetLeft - 8 });
      }
      if (focus === "tab") tab.focus({ preventScroll: true });
      if (focus === "panel") {
        const panel = panels[index]!;
        panel.focus({ preventScroll: true });
        if (panel.getBoundingClientRect().top < 64) root.scrollIntoView({ block: "start" });
      }
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(i, null));
      tab.addEventListener("keydown", (e) => {
        const last = tabs.length - 1;
        const next: Record<string, number> = {
          ArrowDown: i === last ? 0 : i + 1,
          ArrowRight: i === last ? 0 : i + 1,
          ArrowUp: i === 0 ? last : i - 1,
          ArrowLeft: i === 0 ? last : i - 1,
          Home: 0,
          End: last,
        };
        if (e.key in next) {
          e.preventDefault();
          select(next[e.key]!, "tab");
        }
      });
    });
    root
      .querySelectorAll<HTMLButtonElement>("[data-step-go]")
      .forEach((b) => b.addEventListener("click", () => select(Number(b.dataset.stepGo), "panel")));
    select(0, null);
  });
}
