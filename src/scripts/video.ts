// Demo videos: muted, looping, loaded only when they come into view (preload="none").
// A video plays while at least a third of it is on screen and pauses when it leaves.
// Reduced motion: no autoplay; the controls still play it. A video the user paused stays paused.
// Other scripts dispatch "kw-videos" on document after showing or hiding a video (tabs, dialogs).

export function initVideos(): void {
  const videos = [...document.querySelectorAll<HTMLVideoElement>("video[data-autoplay]")];
  if (videos.length === 0) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const inView = new Map<HTMLVideoElement, boolean>();
  const userPaused = new Set<HTMLVideoElement>();
  const autoPausing = new Set<HTMLVideoElement>();

  const update = (v: HTMLVideoElement) => {
    // getClientRects() is empty inside a hidden tab panel or a closed dialog.
    const visible = v.getClientRects().length > 0 && inView.get(v) === true;
    if (!visible) {
      if (!v.paused) {
        autoPausing.add(v);
        v.pause();
      }
      return;
    }
    if (v.paused && !reduce.matches && !userPaused.has(v)) {
      v.muted = true;
      v.play().catch(() => undefined); // the browser may refuse; the controls still work
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        inView.set(v, e.isIntersecting && e.intersectionRatio >= 0.33);
        update(v);
      }
    },
    { threshold: [0, 0.33, 0.66] },
  );

  for (const v of videos) {
    v.addEventListener("pause", () => {
      if (autoPausing.has(v)) autoPausing.delete(v);
      else if (!v.ended) userPaused.add(v);
    });
    v.addEventListener("play", () => userPaused.delete(v));
    io.observe(v);
  }
  document.addEventListener("kw-videos", () => videos.forEach(update));
  reduce.addEventListener("change", () => videos.forEach(update));
}
