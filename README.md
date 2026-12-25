# Taisir Hassan's Portfolio

Personal site: [taisirhassan.netlify.app](https://taisirhassan.netlify.app)

Every job gets an object, modelled in Blender: a robotaxi for Tesla, a satellite for Telesat, a vault for BitGo. The stills are Cycles renders; the work section swaps in the same model live, so you can turn it and set off its animation. On phones each model waits for a tap.

llaccel and PiHive have their own pages, with interactive figures built from a logged hardware simulation and the cluster's real failover rules.

## Stack

- React 19 with React Compiler (the native port, via oxc-transform-react), TypeScript 7
- Vite+ (Vite 8 / Rolldown, Oxlint with type-aware rules, Oxfmt) behind the `vp` CLI
- TanStack Router (file-based routes)
- Tailwind CSS 4 and tailwind-variants
- three.js through @react-three/fiber and drei
- Blender 5.2, scripted in Python, for every 3D asset
- Node 26 and pnpm 12 (no Corepack), deployed on Netlify

## Scripts

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # typecheck and production build into build/
pnpm preview      # serves build/ with the same Content-Security-Policy as Netlify
pnpm check        # format, lint, types, unused code, CSP hash, React Compiler coverage
pnpm format
pnpm models       # rebuild the 3D models and stills with Blender (pnpm models car for just one)
pnpm assets       # rebuild the icons and link-preview image
```

## Where things are

- `src/data/`: the roles, projects and skills shown on the page
- `src/routes/projects.*.tsx`: the project pages, on the shared layout in `src/components/case-study/`. A new one also needs a redirect in `netlify.toml` and a sitemap entry
- `src/data/llaccel.ts`: when each of llaccel's engines was busy while writing one token, logged from its RTL simulation
- `scripts/blender/`: the models. `build.py` poses, lights, renders and exports them; `kit.py` has the shared materials and mesh helpers
- `public/projects/`: project pictures. PiHive's is its real dashboard replaying the log from the hackathon, the crypto chip's is its GDS layout animated in Blender (`scripts/blender/layout.py` renders the frames, `layout_encode.py` makes the video), and the Mandelbrot strip is 19 simulated frames
- `public/renders/`, `public/models/`: what `pnpm models` writes. Committed, so building the site doesn't need Blender
