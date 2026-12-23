# Xmas-3js · Christmas, Delivered 🎄✨

![Christmas, Delivered — Procedural Three.js twilight skyline and snowy rooftops](./social.jpg)

**Live Demo:** [xmas.staynsharp.com](https://xmas.staynsharp.com/) · [To Your Window](https://xmas.staynsharp.com/?window=1) · [A Little Light](https://xmas.staynsharp.com/light/) · [AI Agent Studio](https://xmas.staynsharp.com/agents/) · [Global Glow Map](https://xmas.staynsharp.com/map/) · [Our Story](https://xmas.staynsharp.com/story/)

A bilingual (English & Chinese), mobile-first **procedural Three.js** Christmas greeting experience built with AI—inspired by the 2013 *Burberry Kisses* journey, engineered with **zero external 3D model downloads**, **zero server-stored messages**, and a **self-bootstrapping AI agent protocol** (`/llms.txt`).

---

## Why Xmas-3js?

- **100% Procedural Three.js (No `.glb` / `.gltf` assets):** Every rooftop, fireplace, Santa sleigh, reindeer, snowstorm, Earth globe, and city landmark is generated in code at runtime. Landmarks bake into **2 draw calls** (matte lit + emissive glow) for smooth mobile WebGL.
- **155+ Dedicated City Landmarks + 857 Regional Impressions:** Includes iconic skylines (Canton Tower, Eiffel Tower, Tokyo Tower, CN Tower, Sydney Opera House, Parthenon, Frauenkirche, Yasaka Pagoda, Leifeng Pagoda, Sky Tower, Belém Tower, and more) backed by a sharded full **GeoNames** index searchable in both English and Chinese (`/api/cities?q=...`).
- **Two Experiences, One Link:**
  1. **To Your Window (`/?window=1`):** Write a note by the fireplace, optionally sign with your finger, fly Santa across a night Earth to any world city, and deliver a wrapped gift + unfolding letter.
  2. **A Little Light (`/light/`):** Draw a wish with your finger and watch it bloom into a 6-fold crystal snowflake and glowing Christmas tree spelling the recipient's name—available standalone or as an optional surprise reveal right after reading the letter.
- **AI-Agent Native (`/agents/` & [`/llms.txt`](llms.txt)):** Any AI agent (Claude, ChatGPT, Codex, Cursor, Hermes, OpenClaw) can crawl `/agents/` or `/llms.txt`, ask the sender for nicknames and personal details (never reading memory or contacts), resolve any world city via `/api/cities`, generate compressed `#w=` links locally in 6 lines of Python or Node, present the exact batch for explicit approval, and either hand off copy-paste messages or deliver via authorized private channels.
- **Privacy by Design:** New cards travel entirely inside the URL fragment (`#w=` zlib deflate + base64url). Staynsharp stores **no contacts, no names, and no new messages**. Optional anonymous aggregate metrics respect GPC/DNT, and the public [Global Glow Map](https://xmas.staynsharp.com/map/) snaps opens client-side to coarse `5° × 5°` (~550 km) cells shown only at 3+ opens.

---

## Quick Start (Local)

No build step or `npm install` is required to run the static experience locally:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`.

### Run Tests & Production Build

Requires Node.js 20+ and Python 3 (zero external npm dependencies):

```sh
node --test test/*.test.mjs
node scripts/build.mjs
```

`scripts/build.mjs` validates JS syntax, copies static assets into `dist/`, and builds the MIT-licensed `dist/agents/christmas.zip` skill bundle.

---

## Architecture Overview

| Area | Files | Notes |
|---|---|---|
| Landing & Routing | `index.html`, `app.js`, `welcome/` | Shared bilingual landing with live Three.js sleigh scene; legacy `#gift`, `#gift64`, `?g=...#k=...` bypass landing |
| Core 3D Scenes | `flight.js`, `globe.js`, `window.js`, `music.js` | Procedural Three.js r187 scenes, Natural Earth coastlines, Web Audio synthesized score & hearth crackle |
| Skylines & Geography | `destinations.js`, `canton.js`, `asia.js`, `europe.js`, `world.js`, `monuments.js`, `collection.js`, `collection-a..f.js`, `regional.js`, `cities-data/`, `han-data/` | Lazy-loaded 2-draw-call landmark modules + sharded GeoNames search (`functions/api/cities.js`) |
| A Little Light | `light/`, `surprise.js` | Standalone drawing-to-snowflake experience + combined post-letter surprise reveal |
| AI Agent Studio & Kit | `llms.txt`, `agents/`, `agents/kit/` | Crawlable 4-step playbook, browser 1–20 batch studio, zero-dep CLI (`cli.mjs`), capability planner (`delivery.mjs`), and in-memory approval adapter (`connected.mjs`) |
| Portable Links & Privacy | `portable.js`, `greeting.js`, `measurement.js`, `map/`, `worker.js` | Client-side `CompressionStream('deflate')` `#w=` links, bodyless aggregate counts, coarse 5° k-anonymity map (`GET /api/map`) |

### Deploy on Cloudflare Workers

1. Copy `wrangler.example.jsonc` to `wrangler.jsonc` and fill in your D1 database ID and domain.
2. Initialize the D1 tables once:
   ```sh
   wrangler d1 execute xmas-essential-counts --remote --file=scripts/counts.sql
   ```
3. Build and deploy:
   ```sh
   node scripts/build.mjs
   wrangler deploy
   ```

---

## Attributions & License

- **Three.js r187** (vendored under `assets/` with its MIT license).
- **GeoNames** (`cities500` & `admin1CodesASCII`) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Natural Earth** 1:110m coastlines (public domain).
- **OpenFreeMap / OpenMapTiles / OpenStreetMap** contributors for on-demand vector landmark fallback.
- Third-party promotional video clips from the live story page are intentionally excluded from this open-source repository.

Released under the **MIT License** — see [LICENSE](LICENSE). Created by [Staynsharp](https://staynsharp.com/).
