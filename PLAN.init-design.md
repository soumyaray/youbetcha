# YouTube Batch CLI

> **IMPORTANT**: This plan must be kept up-to-date at all times. Assume context can be cleared at any time — this file is the single source of truth for the current state of this work. Update this plan before and after task and subtask implementations.

## Branch

`main`

## Goal

Build a CLI tool for batch-managing YouTube channels: uploading multiple videos, attaching subtitle/caption files, and basic channel management — all via the YouTube Data API v3.

## Strategy: Vertical Slice

Deliver incrementally, one capability at a time:

1. **Auth** — OAuth 2.0 flow for YouTube API access
2. **Single video upload** — Upload one video with metadata
3. **Batch video upload** — Upload multiple videos from a manifest/directory
4. **Caption management** — Attach subtitle files to videos
5. **Channel operations** — List/create channels

## Current State

- [x] Plan created
- [x] Language/framework decision — TypeScript + Bun
- [x] Project scaffolding (Bun + Biome + DDD folders)
- [ ] OAuth 2.0 authentication
- [ ] Single video upload
- [ ] Batch upload
- [ ] Caption/subtitle management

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

## Scope

**In scope**:

- OAuth 2.0 authentication and token management
- Single and batch video uploads with metadata
- Caption/subtitle file uploads (multiple languages)
- Basic channel listing

**Out of scope (for now)**:

- Playlist management
- Video editing/trimming
- Analytics/reporting
- GUI or web interface

## Architecture: DDD

See `CLAUDE.md` → "Architecture" for full layer paths and conventions. Key decisions:

- **Domain layer**: Pure TypeScript, no framework deps. Entities, value objects, policies.
- **Infrastructure**: YouTube API (gateway + mapper pattern), auth storage (strategy pattern), filesystem (glob/subtitle discovery).
- **Application**: Services (one per use case, railway-oriented), response DTOs.
- **Presentation**: CLI commands and output formatting.

### Domain Contexts (initial)

- `video/` — Video entity, VideoMetadata value object
- `caption/` — Caption entity, SubtitleFile value object, language codes
- `channel/` — Channel entity

## Tasks

> **Test-first**: Write or update tests that fail (red) before writing the implementation to make them pass (green).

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
- [ ] 10 Manual verification of full workflow (requires OAuth setup)

## Future Todos

Deferred items to revisit after initial version:

- [ ] **Keychain token storage adapter** — replace encrypted file with OS keychain once a maintained `keytar` alternative is available
- [ ] **Resumable batch uploads** — track progress so interrupted batches can resume (Q5)
- [ ] **Quota-aware rate limiting** — auto-pause when approaching daily 10,000-unit API quota (Q6)
- [ ] **Playlist management** — add videos to playlists during batch upload
- [ ] **YAML/CSV manifest** — alternative to glob for specifying uploads with per-video metadata
- [ ] **Web/desktop targets** — leverage TypeScript for code sharing across CLI, web, Electron/Tauri

## Completed

- Tasks 1–4: Language decision, scaffolding, domain entities, file discovery
- Task 5a: Token storage interface + in-memory adapter

---

Last updated: 2026-03-16
