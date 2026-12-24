# Xmas-3js · Christmas, Delivered 🎄✨

[![Live Demo](https://img.shields.io/badge/Live_Demo-xmas.staynsharp.com-c83e3b?style=for-the-badge)](https://xmas.staynsharp.com/)
[![100 Featured Skylines](https://img.shields.io/badge/Featured_Skylines-100-1e3a5f?style=for-the-badge)](#100-skylines--global-geonames-search)
[![Zero 3D Models](https://img.shields.io/badge/3D_Models-Zero_(.glb%2F.gltf)-2d6a4f?style=for-the-badge)](#zero-assets-pure-procedural-threejs)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-6b4c9a?style=for-the-badge)](#quick-start)
[![MIT License](https://img.shields.io/badge/License-MIT-d4a373?style=for-the-badge)](LICENSE)

**A bilingual (English & 中文) procedural Three.js Christmas greeting experience—zero `.glb` downloads, zero server-readable messages, and a self-bootstrapping AI agent protocol (`/llms.txt`).**

Write a note by a crackling WebGL fireplace, launch Santa across a night Earth to any city on the planet, deliver an unfolding letter beneath a procedural skyline, and reveal a 3D crystal snowflake drawn with your finger—all from a single link.

---

## Visual Showcase

| Skyline Arrival | Handwritten Letter | Crystal Snowflake | AI Agent Studio |
| :---: | :---: | :---: | :---: |
| ![Procedural Canton Tower skyline with Santa sleigh](docs/skyline-arrival.jpg) | ![Fireplace, Christmas tree, and unfolding letter](docs/handwritten-letter.png) | ![Finger-drawn wish blooming into a crystal tree](docs/crystal-snowflake.png) | ![AI Agent Studio batch card builder](docs/agent-studio.png) |
| **Santa & Reindeer Arrival** | **Hearth & Unfolding Letter** | **A Little Light (`/light/`)** | **Batch Studio (`/agents/`)** |

**Explore Live:** [Christmas, Delivered](https://xmas.staynsharp.com/) · [A Little Light](https://xmas.staynsharp.com/light/) · [AI Agent Studio](https://xmas.staynsharp.com/agents/) · [Our Story](https://xmas.staynsharp.com/story/)

---

## Engineering Craft

### 1. Zero Assets, Pure Procedural Three.js
Every sleigh, reindeer, rooftop, fireplace, snowstorm, Earth globe, and city skyline is generated in pure JavaScript on **Three.js r187**—with **zero `.glb` or `.gltf` model files**.
- **2-Draw-Call Merged Landmarks:** Landmark modules bake vertex positions and vertex colors directly into two `BufferGeometry` batches—one matte lit mesh (`MeshStandardMaterial`) and one emissive glow mesh (`MeshBasicMaterial`)—keeping mobile WebGL smooth even on complex towers, pagodas, and bridges.
- **Synthesized Web Audio:** Hearth crackle and seasonal score are synthesized in-browser (`music.js`) with no audio file downloads.

### 2. 100 Skylines + Global GeoNames Search
- **100 Featured City Skylines** (`destinations.js`) + **115 Collection Landmarks** (`collection.js`, `collection-a.js`–`collection-f.js`) + **857 Regional Impressions** (`regional.js`) lazy-loaded only when a recipient's city matches.
- **Bilingual GeoNames Search (`/api/cities`):** Sharded `cities500` index (`cities-data/`, `han-data/`) supporting English and Chinese city queries, plus Natural Earth 1:110m coastlines on the globe and on-demand OpenFreeMap vector fallback.

### 3. Privacy by Design: E2EE Short Links & Zero-Backend `#w=` Links
Your words never sit in a readable database:
- **Zero-Backend `#w=` Links (`portable.js`):** New cards are JSON payloads compressed with `CompressionStream('deflate')` and base64url-encoded directly into the URL fragment (`#w=...`). The server never sees the greeting, recipient, or sender.
- **End-to-End Encrypted Short Links (`?g=id#k=key`):** `greeting.js` encrypts payloads client-side with **AES-256-GCM** (`crypto.subtle`); only ciphertext is stored behind `?g=id`, while the decryption key stays strictly in the URL fragment (`#k=key`).
- **Zero Contact Harvesting:** Staynsharp stores no address books, no names, and no readable card content.

### 4. Agent-Native (`/llms.txt` + MIT Skill Kit)
Point **Claude, ChatGPT, Codex, Cursor, Hermes, or OpenClaw** at **[`https://xmas.staynsharp.com/agents/`](https://xmas.staynsharp.com/agents/)** (or [`llms.txt`](llms.txt)):
1. The agent asks you for nicknames, personal notes, and optional cities (never reading your contacts or memory).
2. It resolves coordinates via `GET /api/cities?q=...` and builds compressed `#w=` links locally in ~6 lines of Python or Node.js stdlib.
3. After your explicit batch approval, it hands off copy-paste messages or delivers via your authorized channels (`WhatsApp, email, Telegram, Feishu, etc.`).

You can also download the MIT-licensed **[`christmas.zip`](https://xmas.staynsharp.com/agents/christmas.zip)** skill bundle (`agents/kit/`) with the zero-dependency CLI (`cli.mjs`), capability planner (`delivery.mjs`), and approval adapter (`connected.mjs`).

---

## Contribute Your Hometown Skyline in 1 PR

Want to see your hometown skyline lit up under Santa's sleigh? Each landmark in `collection-a.js`–`collection-f.js` uses a tiny **2-draw-call** builder—no Blender required:

```js
// 1. Append primitives into two vertex-color batches (0 = matte lit, 1 = emissive glow)
function add(geo, x, y, z, w, h, d, color) {
  const b = GLOW_COLORS.has(color) ? 1 : 0; // glow colors -> MeshBasicMaterial
  // transform geo vertices by (x, y, z, w, h, d) -> push into batches[b] & tints[b]
}

// 2. Build your landmark using box(), round(), orb(), or polyEaves()
if (i === YOUR_SITE_KEY) {
  box(0, 0, 0, 6, 1.2, 4, slate);   // podium
  box(0, 1.2, 0, 2, 12, 2, dark);   // tower shaft
  box(0, 13.2, 0, 2.2, 0.25, 2.2, gold); // glowing crown
}

// 3. Emit at most 2 draw calls for the entire skyline
for (const b of [0, 1]) {
  if (!batches[b].length) continue;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(batches[b], 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(tints[b], 3));
  geo.computeVertexNormals();
  group.add(new T.Mesh(geo, b
    ? new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    : new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 })));
}
```

**How to submit:**
1. Pick a city and reference silhouette (bounded within width `[-22..22]`, height `[0..26]`, depth `[-10..10]`, resting at `y = 0`).
2. Add your procedural model to a `collection-*.js` batch and register its GeoNames ID + coordinates in `collection.js` (or `destinations.js`).
3. Run `node --test test/*.test.mjs` and open a PR with a screenshot of your skyline!

---

## Quick Start

No build step or `npm install` is required to run the static experience locally:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open `http://127.0.0.1:8765/`.

### Tests & Production Build

Requires **Node.js 20+** and **Python 3** (zero external npm dependencies):

```sh
node --test test/*.test.mjs
node scripts/build.mjs
```

`scripts/build.mjs` validates JS syntax, copies static assets into `dist/`, and packages `dist/agents/christmas.zip`.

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

## Architecture

| Area | Files | Notes |
|---|---|---|
| Landing & Routing | `index.html`, `app.js`, `welcome/` | Shared bilingual landing with live Three.js sleigh scene; `?g=...#k=...` and `#w=...` links bypass landing |
| Core 3D Scenes | `flight.js`, `globe.js`, `window.js`, `music.js` | Procedural Three.js r187 scenes, Natural Earth coastlines, Web Audio synthesized score & hearth crackle |
| Skylines & Geography | `destinations.js`, `canton.js`, `asia.js`, `europe.js`, `world.js`, `monuments.js`, `collection.js`, `collection-a..f.js`, `regional.js`, `cities-data/`, `han-data/` | Lazy-loaded 2-draw-call landmark modules + sharded GeoNames search (`functions/api/cities.js`) |
| A Little Light | `light/`, `surprise.js` | Standalone drawing-to-snowflake experience + optional post-letter reveal |
| AI Agent Studio & Kit | `llms.txt`, `agents/`, `agents/kit/` | Crawlable 4-step playbook, browser 1–20 batch studio, zero-dep CLI (`cli.mjs`), capability planner (`delivery.mjs`), and approval adapter (`connected.mjs`) |
| Portable Links & Privacy | `portable.js`, `greeting.js`, `measurement.js`, `worker.js` | Client-side `CompressionStream('deflate')` `#w=` links, AES-256-GCM `?g=id#k=key` links, privacy-preserving aggregate counts |

---

## Attributions & License

- **Three.js r187** — vendored under `assets/` under the [MIT License](https://github.com/mrdoob/three.js/blob/dev/LICENSE).
- **GeoNames** (`cities500` & `admin1CodesASCII`) — [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Natural Earth** — 1:110m coastlines (public domain).
- **OpenFreeMap / OpenMapTiles / OpenStreetMap** contributors — on-demand vector landmark fallback.
- Third-party promotional video clips from the live story page are intentionally excluded from this open-source repository.

Released under the **MIT License** — see [LICENSE](LICENSE). Built by [Staynsharp](https://staynsharp.com/).
