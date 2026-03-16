# Manual Verification: Full Workflow

> Task 17 from PLAN.init-design.md

## Step 1: Create Google Cloud OAuth credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project (or use an existing one)
3. Enable the **YouTube Data API v3** (APIs & Services > Library)
4. Go to **APIs & Services > Credentials > Create Credentials > OAuth client ID**
5. Application type: **Web application**
6. Add authorized redirect URI: `http://localhost:3000/callback`
7. Copy the **Client ID** and **Client Secret**

## Step 2: Set environment variables

Create a `.env` file in the project root (it's gitignored):

```
YOUTUBE_CLIENT_ID=your-client-id-here
YOUTUBE_CLIENT_SECRET=your-client-secret-here
YOUTUBE_TOKEN_SECRET=any-passphrase-you-choose
```

## Step 3: Test the auth flow

```bash
# Load env vars and run
source .env && export YOUTUBE_CLIENT_ID YOUTUBE_CLIENT_SECRET YOUTUBE_TOKEN_SECRET

# Login — opens browser, you grant access, redirects back to localhost:3000
bun run start auth login

# Check status
bun run start auth status

# Logout (clears saved tokens)
bun run start auth logout
```

## Step 4: Test playlist commands

```bash
# List your playlists
bun run start playlist list

# Filter playlists by name
bun run start playlist list "search term"

# Create a new playlist
bun run start playlist create "My New Playlist"
```

## Step 5: Test upload commands

```bash
# Upload a single test video (use a small .mp4, defaults to private)
bun run start upload "test-video.mp4"

# Upload with metadata overrides
bun run start upload "test-video.mp4" --title "My Title" --privacy unlisted --description "A description"

# Upload and add to a playlist (by name or playlist ID starting with PL)
bun run start upload "*.mp4" --playlist "My Playlist"
bun run start upload "*.mp4" --playlist "PLabc123"

# Batch upload with glob pattern
bun run start upload "lectures/*.mp4"
```

## What to verify

- [ ] `auth login` opens browser, redirects back, prints "Authentication successful!"
- [ ] `auth status` prints "Authenticated."
- [ ] `playlist list` shows your YouTube playlists
- [ ] `playlist create` creates a new playlist (check YouTube Studio to confirm)
- [ ] `upload` successfully uploads a video (check YouTube Studio to confirm)
- [ ] Subtitles are auto-discovered and uploaded (place `video-name.en.srt` next to `video-name.mp4`)
- [ ] `--playlist` flag correctly adds uploaded videos to a playlist
- [ ] `auth logout` clears tokens, subsequent commands fail without auth

## Troubleshooting

- **"Not authenticated" errors**: Run `bun run start auth login` first
- **Quota errors**: YouTube API allows ~6 video uploads/day (1600 units each out of 10,000 daily)
- **Port 3000 in use**: The OAuth callback server uses port 3000; make sure it's free before `auth login`
- **Token encryption**: Tokens are stored encrypted at `~/.youtube-batch-tokens`; delete this file to force re-auth
