# youbetcha

CLI tool for batch-managing YouTube content via the YouTube Data API v3.

## Install

```bash
bun install
bun link    # makes `youbetcha` available globally
```

## Setup

Store your YouTube API credentials in the OS keychain (once):

```bash
youbetcha auth setup --client-id YOUR_CLIENT_ID --client-secret YOUR_CLIENT_SECRET
youbetcha auth login
```

Credentials are stored securely in the OS keychain (macOS Keychain, Linux libsecret, Windows Credential Manager). No environment variables needed after setup.

## Usage

### Upload videos

```bash
youbetcha upload "~/Videos/lectures/*.mp4"
```

Videos are uploaded as **private** by default. Override with `--privacy`:

```bash
youbetcha upload "*.mp4" --privacy unlisted
```

### Subtitle auto-discovery

Subtitles are automatically discovered by naming convention:

```
<video-stem>.<language-code>.<ext>
```

For example, given `lecture-01.mp4`, the CLI looks for:

```
lecture-01.en.srt     # English SRT
lecture-01.ja.vtt     # Japanese VTT
lecture-01.pt-BR.sbv  # Brazilian Portuguese SBV
```

**Requirements:**
- Language code is mandatory (YouTube needs it for the CC menu)
- Supported formats: `.srt`, `.vtt`, `.sbv`, `.sub`
- Language codes follow BCP-47 (e.g., `en`, `ja`, `pt-BR`, `zh-CN`)
- Subtitle files must be in the same directory as the video

### Playlists

```bash
youbetcha playlist list                       # list your playlists
youbetcha playlist list "Lectures"            # filter by name
youbetcha playlist create "Fall 2026"         # create a new playlist
youbetcha upload "*.mp4" --playlist "Fall 2026"  # upload and add to playlist
```

### Dry run

Test the upload flow without calling the YouTube API:

```bash
youbetcha upload "~/Downloads/*.mp4" --dry-run
```

### All upload options

```
-t, --title <title>       Override video title (default: derived from filename)
-d, --description <desc>  Video description
-p, --privacy <status>    private, unlisted, or public (default: private)
    --tags <tags...>      Tags for the video
    --playlist <name-or-id>  Add to a playlist (name or ID starting with PL)
    --dry-run             Simulate uploads without calling the YouTube API
```

## YouTube API Quota

The YouTube Data API has a daily quota of 10,000 units (default). Key costs:

| Operation | Units |
|-----------|-------|
| Video upload | 1,600 |
| Caption upload | 50 |
| Playlist create | 50 |
| Add to playlist | 50 |

This allows roughly 6 video uploads per day. Organizational accounts can request higher limits via the Google Cloud Console.
