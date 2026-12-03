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
| `src/content/docs/docs/`       | Documentation pages (Markdown), served under `/docs/`                                                                                                                                                                   |
| `src/sidebar.mjs`              | The documentation sidebar                                                                                                                                                                                               |
| `public/`                      | Brand files: logos, favicons, social preview                                                                                                                                                                            |
| `.github/workflows/pages.yaml` | Lint, build and deploy to GitHub Pages                                                                                                                                                                                  |

## Add a documentation page

1. Create a Markdown file under `src/content/docs/docs/`, in the section folder that fits:
   `getting-started`, `user-guides`, `administration`, `concepts`, `reference` or `project`.
   Example: `src/content/docs/docs/user-guides/my-page.md` is served at `/docs/user-guides/my-page/`.
2. Start it with front matter:

   ```markdown
   ---
   title: My page
   description: One sentence about the page.
   ---
   ```

3. Add its slug (`docs/user-guides/my-page`) to `src/sidebar.mjs`.
4. Run `npm run lint` and `npm run build`.

Mark anything that does not exist yet as planned, with a `:::caution[Planned for v0.3]` aside
or a `sidebar.badge`. Write plain, short sentences, with real file names and commands.

## Where the content comes from

The docs follow the main repository: `README.md`, `docs/installation.md`,
`docs/configuration.md` and `docs/design/kweight-crd.md`. When those change, update the
matching pages here. The demo's file lists in `src/data/demo-models.json` are real Hugging Face
file lists, ticked by the backend's `default_selection()`.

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
