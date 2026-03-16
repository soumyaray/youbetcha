# YouTube Batch CLI

> **IMPORTANT**: This plan must be kept up-to-date at all times. Assume context can be cleared at any time — this file is the single source of truth for the current state of this work. Update this plan before and after task and subtask implementations.

## Branch

`main`

## Goal

Build a CLI tool for batch-managing YouTube content: uploading multiple videos, attaching subtitle/caption files, and organizing into playlists — all via the YouTube Data API v3.

## Strategy: Vertical Slice

Deliver incrementally, one capability at a time:

1. **Auth** — OAuth 2.0 flow for YouTube API access
2. **Single video upload** — Upload one video with metadata
3. **Batch video upload** — Upload multiple videos from a manifest/directory
4. **Caption management** — Attach subtitle files to videos
5. **Playlist management** — List/create playlists, add videos to playlists

## Current State

- [x] Plan created
- [x] Language/framework decision — TypeScript + Bun
- [x] Project scaffolding (Bun + Biome + DDD folders)
- [x] Domain entities (VideoFile, SubtitleFile, Playlist)
- [x] File discovery (glob + subtitle auto-matching)
- [x] Token storage (encrypted file, strategy pattern)
- [x] YouTube video upload gateway + mapper
- [x] YouTube caption upload gateway + mapper
- [x] Batch upload service (parallel execution)
- [x] CLI entry point with upload command
- [x] **Playlist management** — list/create playlists, add videos to playlists on upload
- [x] OAuth 2.0 authentication flow
- [x] Manual verification of full workflow

## Key Findings

- YouTube Data API v3 daily quota is ~10,000 units. Video uploads cost 1600 units (~6/day). Caption uploads cost 50 units.
- OAuth 2.0 is mandatory for uploads and caption management.
- Videos uploaded via API default to "private" unless specified otherwise.
- Resumable uploads are recommended for reliability (videos can be large).

## Questions

> Questions must be crossed off when resolved. Note the decision made.

- [x] **Q1 — Language**: ~~Python vs TypeScript vs other?~~ **Decision: TypeScript with Bun runtime** — enables code sharing across CLI, web, and desktop targets
- [x] **Q2 — Config format**: ~~YAML manifest? CSV? Directory convention?~~ **Decision: Glob expansion** — user provides a glob pattern (e.g., `CSDS2026-*.mp4`) and the CLI discovers matching files. No manifest needed for now.
- [x] **Q3 — Auth storage**: ~~OS keychain? Local file? XDG config dir?~~ **Decision: Encrypted file storage** via an abstracted `TokenStorage` interface (strategy pattern). Initial backend is AES-256-GCM encrypted local file. Keychain adapter deferred (keytar is deprecated; revisit when a maintained alternative emerges).
- [x] **Q4 — Subtitle pairing**: ~~Naming convention? Explicit mapping?~~ **Decision: Convention-based auto-discovery** — given a video `foo.mp4`, the CLI looks for `foo.en.srt`, `foo.ja.vtt`, etc. (pattern: `<video-stem>.<lang-code>.<ext>`, supports `.srt`, `.vtt`, `.sbv`, `.sub`). BCP-47 language codes. No warning if absent — just log when subtitles are found.
- [x] **Q5 — Progress/resume**: ~~Resumable from where it stopped?~~ **Decision: Deferred** — not needed for initial version
- [x] **Q6 — Rate limiting**: ~~Auto-pause or user-managed?~~ **Decision: Deferred** — not needed for initial version
- [x] **Q7 — Video metadata defaults**: ~~Config file for defaults?~~ **Decision: Derive from filenames + CLI flags.** Title derived from filename (e.g., `my-lecture-01.mp4` → "my lecture 01"). Transformation logic lives in presenters/representers. CLI flags for overrides (privacy, category, tags, etc.).
- [x] **Q8 — Playlist on upload**: ~~Required or optional?~~ **Decision: Optional `--playlist` flag.** Videos are uploaded without playlist association unless specified.
- [x] **Q9 — Playlist search scope**: ~~Own playlists or public search?~~ **Decision: Own playlists only.** CLI structure: `youtube-batch playlist list [search]` — lists authenticated user's playlists, optional search term to filter.

## Scope

**In scope**:

- OAuth 2.0 authentication and token management
- Single and batch video uploads with metadata
- Caption/subtitle file uploads (multiple languages)
- Playlist listing, creation, and adding videos to playlists

**Out of scope (for now)**:

- Video editing/trimming
- Analytics/reporting
- GUI or web interface

## Architecture: DDD

See `CLAUDE.md` → "Architecture" for full layer paths and conventions. Key decisions:

- **Domain layer**: Pure TypeScript, no framework deps. Entities, value objects, policies.
- **Infrastructure**: YouTube API (gateway + mapper pattern), auth storage (strategy pattern), filesystem (glob/subtitle discovery).
- **Application**: Services (one per use case, railway-oriented), response DTOs.
- **Presentation**: CLI commands and output formatting.

### Domain Contexts

- `video/` — VideoFile entity
- `caption/` — SubtitleFile entity
- `playlist/` — Playlist entity (playlistId, title)

## Tasks

> **Test-first**: Write or update tests that fail (red) before writing the implementation to make them pass (green).

### Slice 1: Batch Upload Pipeline

Glob-based video discovery → parallel upload → subtitle auto-discovery → caption upload. CLI with `upload` command.

- [x] 1 Decide on language, runtime, and architecture (TypeScript + Bun + DDD)
- [x] 2 Scaffold project (Bun init, DDD folder structure, Biome linter, bun:test)
- [x] 3a Failing test: domain entities (VideoFile, SubtitleFile)
- [x] 3b Implementation: domain entities
- [x] 4a Failing test: file discovery (glob expansion, subtitle auto-matching)
- [x] 4b Implementation: FileDiscovery infrastructure
- [x] 5a Failing test: auth token storage interface + in-memory adapter
- [x] 5b Implementation: encrypted file token storage
- [x] 6a Failing test: YouTube gateway + mapper (video upload)
- [x] 6b Implementation: video upload via YouTube API
- [x] 7a Failing test: caption upload gateway + mapper
- [x] 7b Implementation: caption upload
- [x] 8a Failing test: batch upload service (orchestrates discovery → upload → captions)
- [x] 8b Implementation: batch upload service (parallel execution)
- [x] 9 CLI entry point wiring (commander, upload command, help text)

### Slice 2: Playlist Management

Organize uploaded videos into playlists. The flow:

- `youtube-batch playlist list [search]` — list own playlists, optional filter by search term
- `youtube-batch playlist create <title>` — create a new playlist
- `youtube-batch upload <glob> --playlist <name-or-id>` — upload and add videos to a playlist

The upload command resolves the playlist identifier (name or ID) to a `playlistId` before uploading. If the name is ambiguous (multiple matches), error with the matches so the user can be more specific.

- [x] 11a Failing test: Playlist domain entity (title, playlistId, equality)
- [x] 11b Implementation: Playlist entity
- [x] 12a Failing test: Playlist list/create/addVideo gateway + mapper
- [x] 12b Implementation: Playlist gateway + mapper (list, create, addVideo)
- [x] 13a Failing test: `playlist list` and `playlist create` CLI commands
- [x] 13b Implementation: playlist CLI commands
- [x] 14a Failing test: Playlist resolution in batch upload service (name-or-id → playlistId, error on ambiguous)
- [x] 14b Implementation: Playlist resolution + addVideoToPlaylist after each upload
- [x] 15 Add `--playlist` flag to upload CLI command
- [x] 16 OAuth 2.0 authentication flow (OAuthClient, auth CLI command, index.ts wiring)
- [x] 17 Manual verification of full workflow

### Slice 3: Upload Progress

Large video uploads need visible progress. Percentage display via `onUploadProgress` callback.

- [x] 21a Failing test: video gateway supports progress callback; mapper computes percentage from file size; service passes per-video progress
- [x] 21b Implementation: gateway accepts `onUploadProgress`, mapper stats file and computes %, service threads `onVideoProgress` callback
- [x] 22 CLI displays per-video percentage progress during upload (e.g., `lecture-01: 42%`)
- [x] 23 Caption status shown as suffix on video line (`onVideoComplete` with caption languages)
- [x] 24 `--dry-run` flag: simulates uploads with progress using real file discovery + mock API calls
- [x] 25 Multi-line progress display: `ProgressDisplay` class uses ANSI escape codes to update each video's line in-place during parallel uploads; `onBatchStart` callback allocates lines upfront

### Slice 4: Filename-based Title

Video title is derived from the filename stem (without extension). Filenames may contain spaces. No transformation needed — use as-is. The `--title` flag overrides this for all videos in a batch.

- [x] Already implemented: `video.stem` used as default title in `VideoMapper.upload()`
- [x] Already implemented: `--title` CLI flag overrides

## Future Todos

Deferred items to revisit after initial version:

- [ ] **Keychain token storage adapter** — replace encrypted file with OS keychain once a maintained `keytar` alternative is available
- [ ] **Resumable batch uploads** — track progress so interrupted batches can resume (Q5)
- [ ] **Quota-aware rate limiting** — auto-pause when approaching daily 10,000-unit API quota (Q6)
- [ ] **YAML/CSV manifest** — alternative to glob for specifying uploads with per-video metadata
- [ ] **Web/desktop targets** — leverage TypeScript for code sharing across CLI, web, Electron/Tauri

## Completed

- Slice 1 (tasks 1–9): Scaffolding, domain entities, file discovery, token storage, YouTube video/caption gateway+mapper, batch upload service, CLI upload command
- Slice 2 (tasks 11–17): Playlist entity, playlist list/create/addVideo gateway+mapper, playlist CLI commands, playlist resolution in batch upload, `--playlist` flag on upload command, OAuth 2.0 auth flow, manual verification
- Slice 3 (tasks 21–25): Upload progress — gateway accepts `onUploadProgress`, mapper computes percentage from file size, service threads per-video progress + completion callbacks, multi-line ANSI display for parallel uploads, caption status as suffix, `--dry-run` mode for local testing
- Slice 4: Filename-based title — already working (stem used as default, `--title` overrides)

---

Last updated: 2026-03-16 (Slice 3 complete)
