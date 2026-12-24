# Dullard’s Path

Dullard’s Path is an illustrated collection of eight original fables set in an imagined ancient China and 50 life teachings supplied in `add.md`. Readers explore quotations and their full readings across four seasonal landscapes, with a quiet reading experience inspired by paper, ink, and cinnabar red.

This project recreates the **original red edition** in **TanStack Start and React**, using the supplied artwork, local fonts, SVG controls, styling, and eight complete fables. It preserves the desktop composition, mobile artwork crop, deliberate quotation line breaks, and day/night reading modes.

Content is **Git-managed JSON**. The running container serves `src/data/collection.json` from the configured GitHub repository and branch, and a GitHub push webhook publishes changes within seconds, without rebuilding the image. Git provides editing history, review, and rollback; no database or CMS is involved.

## Implementation status

| Area | Implementation |
| --- | --- |
| Content | 8 fables and 50 life teachings in `src/data/collection.json` ([format](src/data/README.md)), validated on the server at runtime |
| Publishing | Push to the publishing branch; a signed webhook syncs the new commit; periodic reconciliation catches missed webhooks |
| Content persistence | Last good content and its commit SHA are saved to a Docker volume and served if GitHub is unreachable |
| Caching | Section pages are rendered once per content version, served with ETags, and invalidated when content changes |
| Navigation | `/`, `/quotes`, `/stories`, and `/saved` routes; old hash links redirect |
| Bookmarks | Browser-local entry IDs; older position-based bookmarks migrate; unpublished entries are reported in Saved |
| Deployment | `Dockerfile` and `compose.yaml` for a VM behind an HTTPS reverse proxy |

## Reading experience

- Eight original fables, 50 life teachings, and four seasonal paintings.
- Manual quotation navigation using chevrons, diamonds, arrow keys, and horizontal swipes.
- A scrollable reader with highlighted quotations, a sticky close control, and next-reading navigation. New entries are labeled as life teachings.
- Search across quotations, titles, themes, and full story text; theme filters and an illustrated story index.
- Browser-local bookmarks and copying quotations with their story credit.
- Persistent night mode, a mobile navigation menu, visible keyboard focus, and reduced-motion support.
- Selectable text and locally served artwork and fonts.

Every section is server-rendered with its own title. React handles the reading interactions, and TanStack Router handles navigation; a pathless `_collection` layout keeps the carousel position and reader open across sections. Older `/#quotes`, `/#stories`, and `/#saved` links are redirected in the browser, because URL fragments are not sent to the server.

Bookmarks store entry IDs under `path-saved` in local storage (earlier array positions are converted on first load), and reading mode uses `path-mode`. Preferences belong to the current browser and origin; they do not require an account or synchronize between devices.

The 50 teachings are appended after the original eight fables, with the approved **Rebirth** category. Each teaching uses a verbatim excerpt for its quotation, a single-word theme, and an existing painting. Full text, paragraph breaks, and emphasis from `add.md` are retained. The carousel shows eight nearby markers at a time; arrows and the quote index reach all 58 entries. `add.md` is the import reference; content edits go in `src/data/collection.json`, and are published by pushing to the publishing branch.

## Run locally

Use Node.js 24 and install the locked dependencies:

```sh
npm ci
npm run dev
```

Open **http://localhost:3000/**. Without `CONTENT_REPO`, the app serves the bundled `src/data/collection.json` and needs no API keys or external services.

To build and run the production server:

```sh
npm run build
npm start          # or: node --env-file=.env .output/server/index.mjs
```

The server uses port 3000 by default. Stop the development server first or choose another port:

```sh
HOST=0.0.0.0 PORT=3001 node .output/server/index.mjs
```

The `.output/` directory contains the standalone production output. See [Nitro’s Node deployment documentation](https://nitro.build/deploy/runtimes/node).

## Publishing content from GitHub

### How it works

```mermaid
flowchart TD
    A[Edit collection.json and push to main] --> B[GitHub push webhook]
    B --> C[Verify signature, repository, and branch]
    C --> D[Look up the branch head commit]
    D --> E[Fetch collection.json at that exact SHA]
    E --> F{Valid?}
    F -- yes --> G[Swap content in memory and save snapshot]
    G --> H[Clear page cache; next request renders new content]
    F -- no --> I[Keep serving the previous content; report the error]
```

- **By commit, not branch.** The webhook only triggers a sync. The server asks the GitHub API for the branch head and fetches `raw.githubusercontent.com/<repo>/<sha>/<path>`. Branch URLs on raw GitHub are cached for minutes, SHA URLs are not, and asking for the head means out-of-order deliveries or force-pushes always settle on the real latest commit.
- **One sync at a time.** Overlapping webhooks and reconciliation runs are queued.
- **Validation before activation.** Every entry is checked (unique lowercase id, `kind`, `scene`, single-word `theme`, non-empty text). Any problem rejects the whole file and the previous content keeps serving.
- **Startup.** The server serves the snapshot from the volume (or the copy bundled into the image on first start), then syncs with GitHub in the background.
- **Reconciliation.** Every `CONTENT_RECONCILE_SECONDS` (default 86400, once a day) the server checks the branch head, so a missed or failed webhook delivery is picked up.
- **Visitors never wait for GitHub.** Pages render from memory. Content is fetched once per visit through the layout route loader, so an open tab keeps its content until it is reloaded.

Content-only changes need no rebuild. Changes to code, dependencies, or the content format need a new image. New artwork also needs a new image, because paintings are served from `public/dullards-path/`.

The repository is public, so **anything committed is public**, including through Git history.

### Caching

`/`, `/quotes`, `/stories`, and `/saved` are identical for every visitor (bookmarks and night mode live in the browser), so the server renders each once per content version and reuses the HTML. Responses carry `Cache-Control: public, no-cache` and an `ETag` of the deploy and content version: browsers and proxies may store pages but must revalidate, which returns `304 Not Modified` until content changes. A content change clears the cache, so the next request renders fresh HTML. `X-Page-Cache: hit|miss` shows which happened.

Don't add a long `max-age` at a CDN or proxy in front: it could not be purged by the webhook. The design assumes one application process; several replicas would each sync independently and could briefly serve different commits.

### Configuration

Copy `.env.example` to `.env`:

| Variable | Purpose |
| --- | --- |
| `CONTENT_REPO` | `owner/name` of this repository. Empty serves only the bundled content. |
| `CONTENT_BRANCH` | Publishing branch (default `main`). |
| `CONTENT_PATH` | Path to the JSON (default `src/data/collection.json`). |
| `GITHUB_WEBHOOK_SECRET` | Shared webhook secret. The webhook endpoint is disabled without it. |
| `GITHUB_TOKEN` | Optional read-only token; raises the API limit from 60 to 5,000 requests per hour. |
| `CONTENT_RECONCILE_SECONDS` | Interval for checking the branch head (default 86400, once a day). |
| `CONTENT_SNAPSHOT_DIR` | Where the last good snapshot is saved (`/data` in the container). |

### GitHub webhook setup

In the repository, open **Settings → Webhooks → Add webhook**:

- **Payload URL:** `https://<your-domain>/api/github-webhook`
- **Content type:** `application/json`
- **Secret:** the value of `GITHUB_WEBHOOK_SECRET`
- **Events:** *Just the push event*

GitHub sends a ping when the webhook is saved; the server answers `200`. Each delivery's response in **Recent Deliveries** shows whether the content changed or why it was rejected.

`GET /api/health` reports the active source (`github`, `snapshot`, or `bundled`), commit SHA, content version, last check, and last error.

## Container deployment

```sh
cp .env.example .env   # then fill in CONTENT_REPO and GITHUB_WEBHOOK_SECRET
docker compose up -d --build
curl http://127.0.0.1:3000/api/health
```

The image is a two-stage build on `node:24-alpine`: dependencies are installed with `npm ci` and the app is built, then only the self-contained `.output/` is copied into the runtime image, which runs as the unprivileged `node` user with a health check on `/api/health`. The `content` volume at `/data` keeps the last good snapshot across restarts and redeploys.

Compose publishes the app on `127.0.0.1:3000` only. Put an HTTPS reverse proxy such as Caddy, nginx, or Traefik in front and forward your domain to it; GitHub needs the public HTTPS URL for the webhook. For example, a Caddyfile containing `example.com { reverse_proxy 127.0.0.1:3000 }` handles certificates automatically.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/routes/__root.tsx` | Document shell, metadata, stylesheet, font/image preloads, and early reading-mode initialization |
| `src/routes/_collection.tsx` | Layout route rendering the collection for every section |
| `src/routes/_collection/*.tsx` | Home, Quotes, Stories, and Saved routes with their page titles |
| `src/features/dullards-path/dullards-path.tsx` | Shared state, section routing, clipboard, and keyboard handling |
| `src/features/dullards-path/{header,carousel,library,reader,actions,display-line}.tsx` | Header, home carousel, quote/story indexes, reader dialog, quote actions, and emphasis/highlight rendering |
| `src/features/dullards-path/use-bookmarks.ts` | Bookmark storage and migration |
| `src/features/dullards-path/sections.ts` | Section names, paths, and titles |
| `src/data/collection.json` | All fables and teachings; the copy in the publishing branch is the live content |
| `src/data/README.md` | Field rules for editing the content |
| `src/features/dullards-path/collection.ts` | Entry types and the client-side collection (quotes, search text, themes) |
| `src/features/dullards-path/content.functions.ts` | Server function the layout loader uses to read the active content |
| `src/features/dullards-path/legacy-bookmarks.ts` | Original entry order, used to migrate position-based bookmarks |
| `src/server/content.server.ts` | Content store: GitHub sync by SHA, snapshot, reconciliation, status |
| `src/server/validate-collection.ts` | Runtime validation of the content JSON |
| `src/server/page-cache.ts` | Per-version HTML cache and ETags (request middleware, registered in `src/start.ts`) |
| `src/routes/api/github-webhook.ts` | Signed GitHub push webhook |
| `src/routes/api/health.ts` | Health check and active content status |
| `Dockerfile`, `compose.yaml`, `.env.example` | Container image, deployment, and configuration |
| `src/features/dullards-path/collection.css` | Responsive additions for longer teaching excerpts and titles |
| `src/features/dullards-path/icons.tsx` | Original SVG symbols and brush filter |
| `src/styles.css` | Original stylesheet with local WOFF2 font URLs (TTF fallback) |
| `public/dullards-path/` | Original runtime paintings, logo, fonts, font license, and reading-mode script |
| `scripts/verify-red-edition.mjs` | Checks the integrated edition against the supplied originals |
| `scripts/verify-teachings.mjs` | Checks all imported paragraphs, excerpt accuracy, themes, and artwork references |
| `Dullards-Path-Red/` | Untouched supplied site, full-resolution paintings, references, README, and verifier |

## Verification

Run the current checks:

```sh
node scripts/verify-red-edition.mjs
node scripts/verify-teachings.mjs
npm exec --no -- tsc --noEmit
npm exec --no -- biome check src/features/dullards-path src/routes/__root.tsx src/routes/index.tsx
npm run build
```

The edition verifier checks the supplied package and compares the first eight fables, original stylesheet, and copied assets with the originals, allowing the approved Rebirth rename. The teachings verifier separately checks all 50 imported entries against `add.md`, including every paragraph and quote excerpt. The original reference files remain untouched.

The scoped Biome command checks the integrated feature. The repository-wide `npm run check` also includes untouched reference HTML and starter files that had existing lint/format findings during the initial port.

To compare with the original site:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory Dullards-Path-Red/site
```

Compare **http://127.0.0.1:8000/** with the app at 1363 × 936 and 390 × 844. Check all eight quotation layouts at 320 px as well. Follow the full interaction checklist in [the supplied README](Dullards-Path-Red/README.MD). System Georgia rendering and native scrollbars vary by platform; the bundled display fonts, artwork, and layout rules are preserved.

During the initial integration, 75 browser assertions passed for navigation, reader behavior, search, filters, bookmark persistence, clipboard credits, direct hash links, night mode, touch input, keyboard focus, reduced motion, and local requests. All eight reference views were compared with the supplied running site. These were one-off browser checks, not a checked-in automated browser suite.

Before shipping Git-based publishing, add tests for webhook verification, duplicate/out-of-order events, invalid content, failed fetches, atomic replacement, restart recovery, reconciliation, and bookmark migration. Test newly authored quotes at desktop and mobile sizes before publishing.

## Original materials

Keep `Dullards-Path-Red/` available for comparison. The bundled Cormorant Garamond fonts include their [SIL Open Font License](public/dullards-path/fonts/OFL.txt), which must remain with redistributed fonts.
