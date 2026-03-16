import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { Glob } from "bun";
import { SubtitleFile } from "../../domain/caption/entities/subtitle-file.ts";
import { VideoFile } from "../../domain/video/entities/video-file.ts";

const SUBTITLE_EXTENSIONS = ["srt", "vtt", "sbv", "sub"];
const GLOB_CHARS = /[*?[\]]/;

function expandTilde(pattern: string): string {
  if (pattern.startsWith("~/")) {
    return join(homedir(), pattern.slice(2));
  }
  return pattern;
}

export class FileDiscovery {
  async findVideos(patterns: string | string[]): Promise<VideoFile[]> {
    const list = Array.isArray(patterns) ? patterns : [patterns];
    const seen = new Set<string>();
    const videos: VideoFile[] = [];
    for (const raw of list) {
      const pattern = expandTilde(raw);
      if (GLOB_CHARS.test(pattern)) {
        const glob = new Glob(pattern);
        for await (const path of glob.scan()) {
          if (!seen.has(path)) {
            seen.add(path);
            videos.push(new VideoFile(path));
          }
        }
      } else if (existsSync(pattern) && !seen.has(pattern)) {
        seen.add(pattern);
        videos.push(new VideoFile(pattern));
      }
    }
    return videos;
  }

  async findSubtitles(video: VideoFile): Promise<SubtitleFile[]> {
    const dir = dirname(video.path);
    const subs: SubtitleFile[] = [];
    for (const ext of SUBTITLE_EXTENSIONS) {
      const pattern = `${video.stem}.*.${ext}`;
      const glob = new Glob(pattern);
      for await (const path of glob.scan(dir)) {
        subs.push(new SubtitleFile(join(dir, path)));
      }
    }
    return subs;
  }
}
