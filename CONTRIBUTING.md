# Contributing to the kweights website

Thank you for helping. Fixes to wording, docs and layout are all welcome.
For a large change, please open an issue first.

- `README.md` explains how to run the site and add a documentation page.
- Keep claims true. Mark features that do not exist yet as planned or "coming".
- Write plain, short sentences, with real file names and commands. No marketing tone.
- Keep components small. Put content that is a list (features, related work) in `src/data/`.
- No external requests: no CDNs, web fonts, analytics or embeds.
- Respect `prefers-reduced-motion`, keep buttons as `<button>`, and keep text contrast at WCAG AA.
- Pin dependency versions exactly, and choose releases that are at least two weeks old.
- Run `npm run lint` and `npm run build` before you open a pull request.

Changes to the application itself belong in [kweights/kweights](https://github.com/kweights/kweights).

By contributing you agree that your work is licensed under the Apache License 2.0.
