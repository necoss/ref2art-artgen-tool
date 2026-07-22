# Ref2Art Artgen Tool

Local illustration studio that generates images **locked to a style pack**.

Pick a built-in or custom style (reference images + style prompt), describe a subject, optionally upload a composition/layout sketch, choose an image model (OpenAI or Gemini), and generate. Results can be downloaded and are saved in a local browser gallery.

## Features

- **Style packs** — reference images + prompt that steer linework, palette, and proportions
- **Studio** — subject text, optional layout sketch, background options, model picker
- **My styles** — create custom packs from the Styles page (stored on disk)
- **Models**
  - OpenAI `gpt-image-2`
  - Gemini `gemini-2.5-flash-image`
  - Gemini `gemini-3-pro-image`

## Requirements

- Node.js 20+ recommended
- At least one API key:
  - [OpenAI API key](https://platform.openai.com/api-keys) for `gpt-image-2`
  - [Google AI Studio key](https://aistudio.google.com/apikey) for Gemini models

OpenAI must be called from a [supported country/region](https://platform.openai.com/docs/supported-countries). If you are in a blocked region, route **system** traffic (not only the browser) through a VPN — the Express server makes the API calls.

## Setup

```bash
cp .env.example .env
npm install
```

Edit `.env`:

```env
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=...
PORT=3001
```

You only need the key for the provider you plan to use. Leave the other empty if unused.

## Run

```bash
npm run dev
```

| Service | URL |
|---------|-----|
| Web UI | http://localhost:5173 |
| API | http://localhost:3001 |

Vite proxies `/api` and `/style-assets` to the API.

### Other scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Frontend + API together |
| `npm run dev:web` | Vite only |
| `npm run dev:api` | Express API only |
| `npm run build` | Production frontend build |
| `npm start` | Run API only (after build, serve UI separately or via your own static host) |
| `npm run lint` | Lint |

## What to change

### Environment (`.env`)

| Variable | Purpose |
|----------|---------|
| `OPENAI_API_KEY` | Required for OpenAI models |
| `GEMINI_API_KEY` | Required for Gemini models |
| `PORT` | API port (default `3001`) |

Do not commit `.env` — it is gitignored. Use `.env.example` as a template.

### Built-in style packs (`styles/<id>/`)

Each pack is a folder:

```
styles/my-style/
  manifest.json
  refs/           # PNG / JPG / WebP / GIF references
  thumb.png       # optional; or set "thumb" in manifest
```

`manifest.json` fields:

| Field | Required | Description |
|-------|----------|-------------|
| `id` | yes | Folder id / stable id |
| `name` | yes | UI label |
| `description` | yes | Short blurb |
| `stylePrompt` | yes | Style instructions sent to the model |
| `thumb` | no | Relative path to thumbnail |
| `size` | no | `1024x1024` \| `1536x1024` \| `1024x1536` |
| `defaultSubject` | no | Prefills Studio subject |
| `lockScene` | no | If `true`, skips Studio background suffix (scene baked into prompt) |

Replace placeholder refs under packs like `styles/inky/refs/` with real references.

### Custom styles

Created in the **Styles** UI → stored in `data/my-styles/` (gitignored).

### Models in Studio

Use the **Model** dropdown before Generate. The same style pack / layout flow is used; only the backend provider changes.

To add another model id later, update the allowlists in:

- `server/models.ts`
- `src/api.ts` (`IMAGE_MODEL_OPTIONS`)

### App pages

| Route | Purpose |
|-------|---------|
| Studio | Generate illustrations |
| Styles | Manage custom style packs |
| Tilesets | Related tile / asset tooling |

## Project layout

```
src/          React UI
server/       Express API + OpenAI / Gemini generators
styles/       Built-in style packs
data/         Local user data (my-styles, gitignored)
```

## Notes

- Gallery items are stored in **browser localStorage**, not on the server.
- Generation can take tens of seconds depending on the model and references.
- Billing / geo limits come from the provider accounts, not this app.
