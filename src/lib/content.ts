import { list, put } from "@vercel/blob";
import fs from "fs/promises";
import path from "path";
import defaultContent from "@/data/content.json";

export type SiteContent = typeof defaultContent;

const BLOB_PATH = "content.json";
const LOCAL_PATH = path.join(process.cwd(), "src", "data", "content.json");

export async function getContent(): Promise<SiteContent> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { blobs } = await list({ prefix: BLOB_PATH, limit: 1 });
      const match = blobs.find((b) => b.pathname === BLOB_PATH);
      if (match) {
        const res = await fetch(match.url, { cache: "no-store" });
        if (res.ok) {
          return (await res.json()) as SiteContent;
        }
      }
    } catch (err) {
      console.error("Failed to read content from Vercel Blob:", err);
    }
  }

  try {
    const raw = await fs.readFile(LOCAL_PATH, "utf-8");
    return JSON.parse(raw) as SiteContent;
  } catch {
    return defaultContent;
  }
}

export async function saveContent(data: SiteContent): Promise<{ storage: "blob" | "local" }> {
  const json = JSON.stringify(data, null, 2);

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    await put(BLOB_PATH, json, {
      access: "public",
      allowOverwrite: true,
      contentType: "application/json",
    });
    return { storage: "blob" };
  }

  await fs.writeFile(LOCAL_PATH, json, "utf-8");
  return { storage: "local" };
}
