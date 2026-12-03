# kweights.github.io

The website and documentation of [kweights](https://github.com/kweights/kweights):
load Hugging Face models into Kubernetes and OpenShift AI, verified and ready to serve.

It is served at <https://kweights.github.io> by GitHub Pages.

## Stack

- [Astro](https://astro.build) for the landing page, written as small components.
- [Starlight](https://starlight.astro.build) for the documentation under `/docs/`.
- No web fonts, no analytics, no requests to other sites. The page works without JavaScript;
  only the animations, the step viewers and the simulated import need it.

## Develop

You need Node.js 22.23.4 or later (see `.nvmrc` and `engines` in `package.json`).

```bash
npm ci
npm run dev        # http://localhost:4321
npm run lint       # astro check + prettier --check
npm run build      # writes dist/
npm run preview    # serves dist/
npm run format     # prettier --write
```

Astro sends anonymous telemetry unless you turn it off:
`npx astro telemetry disable`, or set `ASTRO_TELEMETRY_DISABLED=1`. CI sets the variable.

After `npm ci`, `npm run build` works offline.

## Layout

| Path                           | What                                                                                                                                                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/index.astro`        | The landing page: a list of section components                                                                                                                                                                          |
| `src/layouts/Landing.astro`    | Head, theme, header and footer of the landing page                                                                                                                                                                      |
| `src/components/`              | One component per landing section (`Hero`, `ShipAnimation`, `PainPoints`, `ImportDemo`, `HowItWorks`, `Features`, `SecurityModel`, `Compare`, `Roadmap`, `Install`) and shared parts (`Logo`, `SectionHead`, `Stepper`) |
| `src/components/pain/`         | The "Today in OpenShift AI" steps and their mock screens                                                                                                                                                                |
| `src/scripts/`                 | Client scripts: hero replay, step viewer, simulated import (`demo/`)                                                                                                                                                    |
| `src/data/`                    | Content as data: features, related work, hero and demo models                                                                                                                                                           |
| `src/styles/`                  | `tokens.css` (brand colours), `global.css`, `mock.css`, `starlight.css`                                                                                                                                                 |
| `src/content/docs/docs/`       | Documentation pages, generated from `docs/` in the code repository (do not edit)                                                                                                                                        |
| `src/sidebar.mjs`              | The documentation sidebar                                                                                                                                                                                               |
| `public/`                      | Brand files: logos, favicons, social preview                                                                                                                                                                            |
| `.github/workflows/pages.yaml` | Lint, build and deploy to GitHub Pages                                                                                                                                                                                  |

## Documentation pages

The docs live in the kweights code repository, in `docs/`, so a code change and its docs change
land in the same commit. `scripts/sync-docs.mjs` copies them into `src/content/docs/docs/` and
undoes three rules that make them render on GitHub:

| In `kweights/docs/`                            | On the site                          |
| ---------------------------------------------- | ------------------------------------ |
| `README.md`                                    | `index.md` (the docs overview)       |
| Relative links: `../concepts/security.md#a`    | Routes: `/docs/concepts/security/#a` |
| GitHub alerts: `> [!NOTE]`, then `> **Title**` | Asides: `:::note[Title]`             |

`docs/design/`, `docs/images/` and `docs/development.md` are not published.

- Do not edit `src/content/docs/docs/`: change the page in the code repository instead.
- `npm run dev` and `npm run build` sync first. The source is `$KWEIGHTS_REPO`, or `../kweights`
  next to this repository: clone https://github.com/kweights/kweights there. The copy is not
  committed. CI checks out `docs/` of the code repository and syncs before lint and build.
- The code repository can trigger a rebuild with a `repository_dispatch` event of type `docs`.
- `node scripts/sync-docs.mjs --check` fails when the committed copy is out of date.
- A new page needs its slug in `src/sidebar.mjs`: `docs/<folder>/<file name without .md>`.

## Where the other content comes from

The demo's file lists in `src/data/demo-models.json` are real Hugging Face file lists, ticked by
the backend's `default_selection()`.

The brand files in `public/` and `src/assets/` are copies from `brand/` in the main repository.
`src/components/Logo.astro` and `src/components/ShipAnimation.astro` inline paths and keyframes
from `brand/logo-animated.svg`, so the colours follow the page theme.

## Deploy

Pushing to `main` runs `.github/workflows/pages.yaml`: lint, build, then deploy with
`actions/deploy-pages`. In the repository settings, set **Pages → Source** to **GitHub Actions**.
Pull requests are linted and built, not deployed.

## Licence

Apache License 2.0. See [LICENSE](LICENSE).

OpenShift and Red Hat are trademarks of Red Hat, Inc. Kubernetes is a registered trademark of
the Linux Foundation. kweights is not affiliated with or endorsed by Red Hat, the Linux
Foundation or Hugging Face.
