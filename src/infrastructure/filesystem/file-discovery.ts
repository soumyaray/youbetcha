import { dirname, join } from "node:path";
import { Glob } from "bun";
import { SubtitleFile } from "../../domain/caption/entities/subtitle-file.ts";
import { VideoFile } from "../../domain/video/entities/video-file.ts";

const SUBTITLE_EXTENSIONS = ["srt", "vtt", "sbv", "sub"];

export class FileDiscovery {
  async findVideos(pattern: string): Promise<VideoFile[]> {
    const glob = new Glob(pattern);
    const paths: VideoFile[] = [];
    for await (const path of glob.scan()) {
      paths.push(new VideoFile(path));
    }
    return paths;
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
