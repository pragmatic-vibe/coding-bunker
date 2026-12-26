# Saigon Cyberpunk Rooftop Coding Bunker

A procedural, interactive 3D cutaway diorama built with Next.js, React Three Fiber, Three.js, Tailwind CSS and shadcn/ui. No external models, textures, fonts or audio files are required.

## Run

```bash
npm install
npm run dev
```

## Build for Cloudflare Pages

```bash
npm run build
# deploy the generated `out/` directory with Cloudflare Pages
npx wrangler pages deploy out --project-name=saigon-coding-bunker
```

The Next.js config uses `output: "export"`. The 3D canvas is loaded client-side only.

## Controls

- **LIVE** keeps scene lighting synchronized with the device clock; scrubbing the 24-hour timeline switches to manual time.
- Weather: clear, rain, storm (lightning + synthesized thunder) and fog.
- Camera presets: overview, desk, server rack and rooftop. Drag to orbit, scroll/pinch to zoom.
- Overdrive changes neon/LED colors and speeds up infrastructure animation.
- Audio is muted by default and synthesized locally with Web Audio after opting in.
