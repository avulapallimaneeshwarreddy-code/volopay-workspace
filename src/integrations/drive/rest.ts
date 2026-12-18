import { accessToken, type ServiceAccount } from "./auth";
import { isGoogleDoc } from "./policy";
import type { DriveClient, DriveItem } from "./types";

const API = "https://www.googleapis.com/drive/v3";
const SHARED = "supportsAllDrives=true&includeItemsFromAllDrives=true";

/** Google Drive REST v3 as a service account. Only sees folders shared with that account. */
export function createRestClient(sa: ServiceAccount): DriveClient {
  const get = async (url: string) => {
    const res = await fetch(url, { headers: { authorization: `Bearer ${await accessToken(sa)}` } });
    if (!res.ok) throw new Error(`Drive returned ${res.status}`);
    return res;
  };
  return {
    label: `Google Drive (${sa.client_email})`,
    async folder(id) {
      const j = await (
        await get(`${API}/files/${encodeURIComponent(id)}?fields=id,name&supportsAllDrives=true`)
      ).json();
      return { id: j.id, name: j.name };
    },
    async list(folderId) {
      const out: DriveItem[] = [];
      let page = "";
      do {
        const q = encodeURIComponent(`'${folderId.replace(/'/g, "")}' in parents and trashed = false`);
        const fields = encodeURIComponent("nextPageToken,files(id,name,mimeType,modifiedTime,size)");
        const j = await (
          await get(`${API}/files?q=${q}&fields=${fields}&pageSize=200&${SHARED}${page ? `&pageToken=${page}` : ""}`)
        ).json();
        for (const f of j.files ?? [])
          out.push({ ...f, size: f.size === undefined ? undefined : Number(f.size) } as DriveItem);
        page = j.nextPageToken ?? "";
      } while (page);
      return out;
    },
    async fetch(item) {
      const id = encodeURIComponent(item.id);
      if (isGoogleDoc(item)) {
        const res = await get(`${API}/files/${id}/export?mimeType=text/plain`);
        return { name: `${item.name}.txt`, bytes: new Uint8Array(await res.arrayBuffer()) };
      }
      const res = await get(`${API}/files/${id}?alt=media&supportsAllDrives=true`);
      return { name: item.name, bytes: new Uint8Array(await res.arrayBuffer()) };
    },
  };
}
