import { readFileSync, statSync } from "node:fs";

const UPLOAD_URL =
  "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable";
const CHUNK_SIZE = 5 * 1024 * 1024; // 5 MB (must be multiple of 256 KB)

export interface VideoInsertParams {
  part: string[];
  requestBody: Record<string, unknown>;
  mediaPath: string;
  onUploadProgress?: (event: { bytesRead: number }) => void;
}

export class VideoGateway {
  constructor(
    private readonly getAccessToken: () => Promise<string>,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async insert(params: VideoInsertParams): Promise<Record<string, unknown>> {
    const token = await this.getAccessToken();
    const fileSize = statSync(params.mediaPath).size;
    const fileData = readFileSync(params.mediaPath);

    // Step 1: Initiate resumable session
    const sessionUri = await this.initiateSession(
      token,
      params.part,
      params.requestBody,
      fileSize,
    );

    // Step 2: Upload in chunks with server-confirmed progress
    return this.uploadChunks(
      sessionUri,
      token,
      fileData,
      fileSize,
      params.onUploadProgress,
    );
  }

  private async initiateSession(
    token: string,
    part: string[],
    requestBody: Record<string, unknown>,
    fileSize: number,
  ): Promise<string> {
    const url = `${UPLOAD_URL}&part=${part.join(",")}`;
    const response = await this.fetchFn(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": String(fileSize),
        "X-Upload-Content-Type": "video/*",
      },
      body: JSON.stringify(requestBody),
    });

    const sessionUri = response.headers.get("Location");
    if (!sessionUri) {
      throw new Error(
        `Failed to initiate resumable upload: ${response.status} ${response.statusText}`,
      );
    }
    return sessionUri;
  }

  private async uploadChunks(
    sessionUri: string,
    token: string,
    fileData: Buffer,
    fileSize: number,
    onProgress?: (event: { bytesRead: number }) => void,
  ): Promise<Record<string, unknown>> {
    let offset = 0;

    while (offset < fileSize) {
      const end = Math.min(offset + CHUNK_SIZE, fileSize);
      const chunk = fileData.subarray(offset, end);
      const contentRange = `bytes ${offset}-${end - 1}/${fileSize}`;

      const response = await this.fetchFn(sessionUri, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "video/*",
          "Content-Length": String(chunk.length),
          "Content-Range": contentRange,
        },
        body: chunk,
      });

      if (response.status === 308) {
        // Incomplete — parse Range header for confirmed bytes
        const range = response.headers.get("Range");
        if (range) {
          const confirmed = Number.parseInt(range.split("-")[1] ?? "0", 10) + 1;
          onProgress?.({ bytesRead: confirmed });
          offset = confirmed;
        } else {
          offset = end;
        }
      } else if (response.status === 200 || response.status === 201) {
        // Complete
        onProgress?.({ bytesRead: fileSize });
        return (await response.json()) as Record<string, unknown>;
      } else {
        const body = await response.text();
        throw new Error(
          `Upload failed at ${contentRange}: ${response.status} ${body}`,
        );
      }
    }

    throw new Error("Upload ended without completion response");
  }
}
