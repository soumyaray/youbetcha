# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

youtube-batch is a CLI tool for batch-managing YouTube content via the YouTube Data API v3. Primary use cases:

- Batch uploading multiple videos to YouTube
- Adding/managing subtitle (caption) files for videos
- Playlist management (list, create, add videos to playlists)

This tool exists because YouTube Studio's web interface lacks robust batch processing capabilities.

## Tech Stack

- **Language**: TypeScript
- **Runtime**: Bun
- **API**: YouTube Data API v3 (OAuth 2.0 for authentication)

## Commands

```bash
bun test              # run all tests
bun test --watch      # watch mode
bun test test/path    # run a single test file
bun run lint          # check lint (biome)
bun run lint:fix      # auto-fix lint
bun run typecheck     # TypeScript type checking
bun run start         # run CLI entry point
```

## Architecture

Domain-Driven Design with inward-only dependencies. Domain is at the center — it never imports from outer layers.

```text
src/
├── domain/                     # Pure domain (no framework/infra dependencies)
│   ├── types/                  # Shared constrained types
│   ├── <context>/
│   │   ├── entities/           # Aggregate roots and entities
│   │   ├── values/             # Value objects
│   │   └── policies/           # Domain policies (business rules, actor-agnostic)
│
├── infrastructure/
│   ├── youtube/                # YouTube API gateway + mapper
│   ├── auth/                   # OAuth token storage (keychain strategy)
│   └── filesystem/             # File discovery (glob, subtitle matching)
│
├── application/
│   ├── services/               # Use cases, orchestration
│   ├── cli/                    # CLI commands (controllers — parse args, call services)
│   │   └── commands/
│   ├── policies/               # Application policies (actor-dependent)
│   └── responses/              # Response DTOs
│
└── presentation/
    └── representers/           # Output formatting, filename→title transformation
```

### Dependency Rules

- `infrastructure/` → imports `domain/`
- `application/` → imports `domain/`, `infrastructure/`
- `presentation/` → imports `application/`
- `domain/` → NEVER imports from infrastructure, application, or presentation

### Domain vs Application Policies

**Domain policies** = actor-agnostic business rules a domain expert would articulate. Constants/thresholds belong in the domain, not in config.

**Application policies** = rules that depend on who is acting or application-level context (roles, requestor identity).

**Heuristic:** If the rule is actor-agnostic → `domain/policies/`. If it references roles or requestor context → `application/policies/`.

### Entities vs Value Objects

**Entities** have identity — two entities with identical attributes but different IDs are different things.

**Value Objects** are attributes of entities — two value objects with the same attributes are interchangeable. Value objects belong to entities (the "belongingness test").

If a concept doesn't naturally belong as an attribute of an existing entity, it's likely an entity itself.

### Service Pattern

One service per use case. Each step returns success or failure (railway-oriented). Services call policies — they never contain business rule logic inline.

Typical flow: validate input → authorize → check domain rules → execute → return response DTO.

### Gateway/Mapper Pattern

External APIs (YouTube) use Gateway + Mapper:

- **Gateway**: Raw I/O (HTTP, auth headers). Returns success/failure with raw data.
- **Mapper**: Transforms external data ↔ domain vocabulary. Isolates external field names.

Services inject the Mapper, not the Gateway.

### Auth Storage

OAuth tokens stored in OS keychain via an abstracted storage interface (strategy pattern) so backends can be swapped later.

## YouTube API Notes

- Upload quota: YouTube API has a daily quota (~10,000 units). Video uploads cost 1600 units each, so plan for ~6 uploads/day by default.
- Caption uploads cost 50 units each.
- OAuth 2.0 is required for uploading videos and managing captions (API keys alone are insufficient).
- Videos uploaded via API are initially set to "private" unless explicitly specified otherwise.

## File Conventions

- Video files discovered via glob expansion (e.g., `CSDS2026-*.mp4`)
- Subtitles auto-discovered by convention: `<video-stem>.<lang-code>.<ext>` (e.g., `lecture-01.en.srt`, `lecture-01.ja.vtt`)
- Supported subtitle formats: `.srt`, `.vtt`, `.sbv`, `.sub`
- Language codes: BCP-47 (e.g., `en`, `ja`, `pt-BR`)
