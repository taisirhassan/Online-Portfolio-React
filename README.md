# Taisir Hassan’s portfolio

I study computer engineering at the University of Waterloo. [My portfolio](https://taisirhassan.netlify.app) is where I show what I’ve built at school and on co-op.

<a href="https://taisirhassan.netlify.app"><img src="docs/readme/home.webp" width="900" alt="Hovering opens the doors of a gold Tesla and the door of BitGo’s blue vault. Dragging turns the llaccel chip." /></a>

<details>
<summary>Home page in dark mode</summary>

<img src="docs/readme/home-dark.png" width="900" alt="Six models on a charcoal background, from a gold robotaxi on the left to a chip on the right, with links to my software and hardware resumes above." />

</details>

## From a still image to a live model

Each job has a 3D object. Hover over the Tesla to open its doors, then drag to turn the car. On a phone, tap **Open the doors** under Tesla in the Experience section.

The car starts out as a WebP image. [Python scripts in Blender](scripts/blender/build.py) render the still and export the same model as a GLB file. The [three.js viewer](src/components/work/ModelViewer.tsx) loads on demand and matches Blender’s camera and lighting so the car stays put during the swap.

## Inside the projects

<p>
  <a href="https://taisirhassan.netlify.app/projects/crypto"><img src="docs/readme/crypto.webp" width="48%" alt="Scrolling lifts the coloured wiring layers off a patch of the chip, exposing the red and green transistor patterns underneath." /></a>
  <a href="https://taisirhassan.netlify.app/projects/mandelbrot"><img src="docs/readme/mandelbrot.png" width="48%" alt="The Mandelbrot explorer at 512× with 28-bit coordinates, showing a blue spiral against yellow and red bands." /></a>
</p>

- At UW ASIC, our team of more than 30 students is designing a [cryptography chip](https://taisirhassan.netlify.app/projects/crypto). Scroll to peel back the wiring one layer at a time. Each image comes from our chip’s layout file (GDS).
- Zoom into the [Mandelbrot set](https://taisirhassan.netlify.app/projects/mandelbrot). A [Web Worker](src/mandelbrot/worker.ts) repeats the fixed-point arithmetic of a chip I designed with a partner. A [test](tests/projects.spec.ts) checks all 19 frames from the chip simulation against the browser math, pixel for pixel.
- The [llaccel timeline](https://taisirhassan.netlify.app/projects/llaccel) replays [logs from two hardware simulations](src/data/llaccel.ts) in Verilator. Watch how much sooner the chip finishes a token when it loads data while computing.
- Four of us built [PiHive](https://taisirhassan.netlify.app/projects/pihive) with eight Raspberry Pis. Unplug one in the [demo](src/components/case-study/Failover.tsx) and the cluster’s failover rules determine which boards keep working.

## How the site works

I use React and TypeScript with TanStack Router and Tailwind CSS. Every page has its own HTML and link preview metadata before JavaScript runs. [React hydrates that HTML](src/main.tsx), attaching the controls to the page you’re already reading.

```mermaid
flowchart TD
    B["scripts/models.ts<br/>Blender + Python"] --> M["Committed stills and GLBs"]
    G["GDS and simulation data"] --> P["Project media"]
    M --> V["Vite+ builds the app"]
    P --> V
    C["GitHub Actions<br/>pnpm check"] -.-> V
    V --> R["scripts/prerender.ts"]
    S["src/pages.ts"] --> R
    R --> O["build/<br/>HTML per page<br/>404.html + sitemap.xml"]
    O --> T["GitHub Actions<br/>Playwright tests"]
    O --> N["Netlify serves build/<br/>with a strict CSP"]
    N --> H["React hydrates HTML<br/>3D loads on demand"]
```

[GitHub Actions](.github/workflows/ci.yml) runs on pull requests and pushes to `master`. Playwright tests the production build under [Netlify’s Content-Security-Policy](netlify.toml). Every page gets layout checks and an axe accessibility scan in both themes at desktop and phone sizes.

## Run it locally

Use Node.js 26 and pnpm 12.30.1 or newer. The repo includes the rendered assets, so you don’t need Blender to run the site.

```sh
pnpm install
pnpm dev       # http://localhost:3000
```

Install Chromium once with `pnpm exec playwright install chromium` before running the browser tests.

```sh
pnpm check     # formatting, lint, types, unused code, CSP and React Compiler checks
pnpm build     # write the production site to build/
pnpm test      # starts its own preview on port 4175
```

Use `pnpm preview` to browse the build and `pnpm format` to reformat the source.

## Adding a project page

Edit the experience and project listings in [src/data/](src/data/). For a project with its own page, follow [PiHive](src/routes/projects.pihive.tsx) as an example.

1. With the dev server running, create `src/routes/projects.<slug>.tsx` using the [shared layout](src/components/case-study/CaseStudy.tsx).
2. Register `/projects/<slug>` and its preview metadata in [src/pages.ts](src/pages.ts).
3. Set the project’s `page` to the same path in [src/data/projects.ts](src/data/projects.ts).
4. Add a preview to `projectCards` in [scripts/brand-assets.ts](scripts/brand-assets.ts). Run `pnpm assets` and include the new image from [public/cards/](public/cards/).

## Rebuilding the artwork

- `pnpm assets` draws the preview cards and icons, plus the four Mandelbrot passes.
- `pnpm models` rebuilds [stills](public/renders/) and [GLBs](public/models/). Use `pnpm models car` for just the sedan. [The script](scripts/models.ts) expects Blender on a Mac with a Metal GPU.
- For the [crypto images and video](public/media/), the `scripts/blender/layout*.py` scripts need [the chip repository’s GDS file](https://uw-asic.github.io/Crypto-Digital-Top/tinytapeout.gds). See the commands in [layout_layers.py](scripts/blender/layout_layers.py) for the scroll animation and [layout.py](scripts/blender/layout.py) for the video.
