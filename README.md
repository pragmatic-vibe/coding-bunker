# Saigon Cyberpunk Rooftop Coding Bunker

A procedural, interactive 3D cutaway diorama built with Next.js, React Three Fiber, Three.js, Tailwind CSS and shadcn/ui. No external models, textures, fonts or audio files are required.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run lint
```

## Build and deploy to Cloudflare Pages

```bash
npm run build      # static export -> out/
npm run preview    # serve out/ locally: npx --yes serve out
npx wrangler pages deploy out --project-name=saigon-coding-bunker
```

There is no `deploy` script by design; deploy with the Wrangler command above. `wrangler.jsonc` sets `pages_build_output_dir: "./out"`. The Next.js config uses `output: "export"`, and the 3D canvas is loaded client-side only.

GitHub Actions (`.github/workflows/deploy.yml`) runs on pushes and pull requests to `main` (and manual dispatch): the build job runs `npm ci`, typecheck, lint and build, and the deploy job publishes `out/` to Cloudflare Pages project `saigon-coding-bunker` on `main` using the `CLOUDFLARE_API_TOKEN` (Cloudflare Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID` repository secrets. If the token secret is missing, the deploy job skips with a warning instead of failing.

## Controls

- **LIVE** keeps scene lighting synchronized with the device clock; scrubbing the 24-hour timeline switches to manual time.
- Weather: clear, rain, storm (lightning + synthesized thunder) and fog.
- Camera presets: overview, desk, server rack and rooftop. Drag to orbit, scroll/pinch to zoom.
- Overdrive changes neon/LED colors and speeds up infrastructure animation.
- Audio is muted by default and synthesized locally with Web Audio after opting in.
- **About me** (top-right pill) opens the author's portfolio at https://hoaxvo16-portfolio.pages.dev in a new tab.

Nothing is persisted: time, weather, camera, audio and Overdrive reset on reload.

## How to use it, step by step

1. **Open the page.** You will see the 3D rooftop room (desk, server rack, window and neon) before you touch anything — there is nothing to sign up for and no file to open first.
2. **Look around.** Drag to orbit the camera and scroll or pinch to zoom. Use the camera preset buttons (overview, desk, server rack, rooftop) to jump straight to a viewpoint.
3. **Play with the time of day.** Leave **LIVE** on and the lighting follows your device clock. Scrub the 24-hour timeline to any hour to preview that moment manually; the scene switches to manual time.
4. **Change the weather.** Pick clear, rain, storm (with lightning flashes and synthesized thunder) or fog, and watch/hear the scene respond.
5. **Turn on Overdrive** if you want the neon/LED colours changed and the infrastructure animation sped up.
6. **Turn sound on (optional).** Audio starts muted. Opt in with the audio control when you want the locally synthesized ambience; no audio files are downloaded.

## FAQ / limitations

- **Is this a coding environment — can I write or run code in it?** No. It is an interactive 3D diorama (a "living" picture of a coding den), not an editor or terminal. The controls change lighting, weather, camera, ambience, and colours only.
- **Where do the graphics and sounds come from?** Everything is generated in code (Next.js, React Three Fiber, Three.js and the Web Audio API). No external models, textures, fonts, or audio files are required.
- **Why is there no sound at first?** Sound is muted by default and synthesized locally only after you opt in with the audio control.
- **Can I run it offline once installed?** The scene needs no external assets (see above); the 3D canvas runs client-side only. Building/deployment details are under "Run" and "Build and deploy" above.

## Project layout (for the curious)

- `src/app/` — page and global styles; the 3D canvas is loaded client-side only.
- `src/scene/` — the room itself (`SceneCanvas`, `CoderBunker`, `SaigonRooftop`, `LightingRig`, `WeatherSystem`, shared `primitives`).
- `src/core/` — time-to-lighting mapping (`time-lighting.ts`), synthesized ambience (`ambient-audio.ts`), and shared types.
- `src/components/SceneHUD.tsx` — the on-screen controls described above; `src/components/ui/` holds the small shadcn/ui controls.
