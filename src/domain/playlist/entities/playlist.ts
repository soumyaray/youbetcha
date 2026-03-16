export class Playlist {
  constructor(
    public readonly playlistId: string,
    public readonly title: string,
  ) {}

  equals(other: Playlist): boolean {
    return this.playlistId === other.playlistId;
  }
}
