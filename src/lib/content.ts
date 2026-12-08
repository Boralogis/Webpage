import { list, put } from "@vercel/blob";
import { unstable_cache } from "next/cache";
import fs from "fs/promises";
import path from "path";

export interface SiteOverrides {
  ko: Record<string, string>;
  en: Record<string, string>;
}

export interface SiteContent {
  overrides: SiteOverrides;
}

export const CONTENT_CACHE_TAG = "site-content";
const BLOB_PATH = "content.json";
const LOCAL_PATH = path.join(process.cwd(), "src", "data", "content.json");

function normalizeOverrides(raw: unknown): SiteOverrides {
  const obj = raw as { ko?: Record<string, string>; en?: Record<string, string> } | undefined;
  return {
    ko: obj && typeof obj.ko === "object" && obj.ko ? obj.ko : {},
    en: obj && typeof obj.en === "object" && obj.en ? obj.en : {},
  };
}

export async function getContent(): Promise<SiteContent> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { blobs } = await list({ prefix: BLOB_PATH, limit: 1 });
      const match = blobs.find((b) => b.pathname === BLOB_PATH);
      if (match) {
        const res = await fetch(`${match.url}?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const parsed = await res.json();
          return { overrides: normalizeOverrides(parsed?.overrides) };
        }
      }
    } catch (err) {
      console.error("Failed to read content from Vercel Blob:", err);
    }
  }

  try {
    const raw = await fs.readFile(LOCAL_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return { overrides: normalizeOverrides(parsed?.overrides) };
  } catch {
    return { overrides: { ko: {}, en: {} } };
  }
}

export const getCachedContent = unstable_cache(
  async () => getContent(),
  ["site-content-v2"],
  { tags: [CONTENT_CACHE_TAG], revalidate: false }
);

export async function saveContent(
  data: SiteContent
): Promise<{ storage: "blob" | "local" }> {
  const normalized: SiteContent = {
    overrides: normalizeOverrides(data?.overrides),
  };
  const json = JSON.stringify(normalized, null, 2);

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    await put(BLOB_PATH, json, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 0,
    });
    return { storage: "blob" };
  }

  await fs.writeFile(LOCAL_PATH, json, "utf-8");
  return { storage: "local" };
}
