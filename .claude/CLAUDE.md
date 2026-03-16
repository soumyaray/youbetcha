# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

youtube-batch is a CLI tool for batch-managing YouTube channels via the YouTube Data API v3. Primary use cases:

- Batch uploading multiple videos to a YouTube channel
- Adding/managing subtitle (caption) files for videos
- Channel management operations

This tool exists because YouTube Studio's web interface lacks robust batch processing capabilities.

## Tech Stack

- **Language**: TBD (to be decided during initial development)
- **API**: YouTube Data API v3 (OAuth 2.0 for authentication)

## YouTube API Notes

- Upload quota: YouTube API has a daily quota (~10,000 units). Video uploads cost 1600 units each, so plan for ~6 uploads/day by default.
- Caption uploads cost 50 units each.
- OAuth 2.0 is required for uploading videos and managing captions (API keys alone are insufficient).
- Videos uploaded via API are initially set to "private" unless explicitly specified otherwise.
