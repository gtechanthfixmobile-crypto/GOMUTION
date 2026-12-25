# GOMUTION — Streams Module (`users_page_assets/streams/`)

This folder contains the streaming feeds, short-form playback, creator studio, profile view, stream settings, and layered client-side modules for **GOMUTION**. It is organized so UI pages stay thin while data validation, caching, search, auth, AI routing, and playback lifecycles live in dedicated scripts.

## Folder & File Inventory

| File | Layer | Responsibility |
| :--- | :--- | :--- |
| `schema.js` | Data Contract | Defines canonical payload shapes and Firebase Realtime Database / RTDB-style path conventions so records stay grouped and readable. |
| `manifest.js` | Connection & Routing | Controls cohort/connection rotation, active stream descriptors, and feed/manifest metadata. |
| `cacheManager.js` | Prefetch & Media Cache | Speculatively preloads upcoming media/metadata off the critical render path to reduce startup lag. |
| `services.js` | Data & API Layer | Centralizes fetch/RPC/Firebase calls and normalizes responses before they reach HTML views. |
| `search.js` | Indexing & Query | Handles client-side/indexed filtering across videos, creators, notes, and linked search inputs. |
| `auth.js` | Session & Identity | Manages session state, roles, and guard checks for stream/studio actions. |
| `streamPlayer.js` | Playback Engine | Controls active video lifecycle, play/pause transitions, buffer/teardown, and cleanup. |
| `aiBridge.js` | External AI Relay | Forwards user prompts/queries to the configured Gomo AI endpoint and routes responses back to the originating UI slot. |
| `feed-normal.html` | View | Standard long/mixed community feed view. |
| `feed-pro.html` | View | Extended/pro feed experience sharing the underlying data modules. |
| `short-stream.html` | View | Vertical / short-form stream view. |
| `studio.html` | View | Creator upload, drafting, and publishing workspace. |
| `profile-webpage.html` | View | Creator/user profile and published work view. |
| `settings.html` | View | Stream-specific preferences, playback toggles, and connection controls. |

## Execution & Data Flow

1. **Schema & Auth Gate**: `schema.js` validates shapes; `auth.js` resolves identity/permissions.
2. **Manifest & Cache Warmup**: `manifest.js` resolves active stream/cohort targets; `cacheManager.js` warms adjacent media/metadata.
3. **Service & Search**: `services.js` mediates network/database reads and writes; `search.js` serves instant queries over loaded/indexed records.
4. **Playback & AI**: `streamPlayer.js` governs the active media element; `aiBridge.js` isolates prompt transport to Gomo AI.

## Suggested Firebase Path Conventions (for `schema.js`)

Keep writes nested by entity and ID rather than flat root dumps:

- `streams/catalog/{streamId}`
- `streams/manifests/{cohortId}`
- `users/{uid}/profile`
- `users/{uid}/streamSettings`
- `chats/{roomId}/messages/{messageId}`
- `searchIndex/items/{itemId}`

## Handoff & Future Editing Notes

- **Secrets & Endpoints**: Keep API keys and private webhooks out of client HTML; expose only public/config endpoints or server-mediated routes.
- **Updating Safely**: Prefer changing wire formats in `schema.js` and `services.js` before editing `feed-normal.html`, `feed-pro.html`, `short-stream.html`, `studio.html`, or `profile-webpage.html`.
- **Adding a Module**: Register any new file in this table and document its inputs/outputs before wiring it into multiple HTML entry points.
