import { basename, extname } from "node:path";

export class SubtitleFile {
  readonly languageCode: string;
  readonly videoStem: string;
  readonly format: string;

  constructor(public readonly path: string) {
    const name = basename(path);
    this.format = extname(name).slice(1);
    const withoutExt = name.slice(0, name.lastIndexOf("."));
    const langDot = withoutExt.lastIndexOf(".");
    this.languageCode = withoutExt.slice(langDot + 1);
    this.videoStem = withoutExt.slice(0, langDot);
  }

  equals(other: SubtitleFile): boolean {
    return this.path === other.path;
  }
}
