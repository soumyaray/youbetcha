import { basename } from "node:path";

export class VideoFile {
  readonly stem: string;

  constructor(public readonly path: string) {
    const name = basename(path);
    this.stem = name.slice(0, name.lastIndexOf("."));
  }

  equals(other: VideoFile): boolean {
    return this.path === other.path;
  }
}
