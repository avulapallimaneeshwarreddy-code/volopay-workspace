export const FOLDER_MIME = "application/vnd.google-apps.folder";

export interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  size?: number;
}

/** Read-only view of Drive. The REST client and the fixture client both implement it. */
export interface DriveClient {
  readonly label: string;
  /** A root folder's name (its path decides what may be imported). */
  folder(folderId: string): Promise<{ id: string; name: string }>;
  list(folderId: string): Promise<DriveItem[]>;
  /** File bytes plus the name to ingest under (Google Docs are exported as .txt). */
  fetch(item: DriveItem): Promise<{ name: string; bytes: Uint8Array }>;
}

export interface PlannedFile {
  id: string;
  path: string;
  name: string;
  action: "import" | "skip";
  library?: "product" | "partnerships";
  reason: string;
}
