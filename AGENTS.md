<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# coding-bunker — Saigon Cyberpunk Rooftop Coding Bunker

Canonical context: `../AGENTS.md` (coding-bunker section). Detail: `README.md` here.

- **Purpose:** interactive procedural 3D diorama of a cyberpunk rooftop coding den. Business intent beyond a visual demo is uncertain — don't invent one. No external models/textures/fonts/audio.
- **Entry:** `src/app/page.tsx` → `src/scene/SceneCanvas.tsx` (client-only), `CoderBunker`, `SaigonRooftop`, `LightingRig`, `WeatherSystem`, `primitives`; `src/core/time-lighting.ts`, `ambient-audio.ts` (synthesized, muted by default); HUD `src/components/SceneHUD.tsx`.
- **Features:** LIVE clock-synced vs manual 24h lighting, weather (clear/rain/storm/fog), camera presets (overview/desk/server/rooftop), Overdrive neon mode. Nothing persists between visits.
- **Stack:** Next 16.5.3, React Three Fiber/drei/postprocessing/three, Tailwind **v3**, Radix slider/switch. npm.
- **Commands:** `npm install; npm run dev; npm run build; npm run lint; npm run typecheck; npm run preview` (`npx --yes serve out`). No deploy script: static export `out/` → Cloudflare Pages `saigon-coding-bunker` via `npx wrangler pages deploy out --project-name=saigon-coding-bunker` (`wrangler.jsonc` sets `pages_build_output_dir`). No tests; no env vars.
