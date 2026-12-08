import { del, list, put } from "@vercel/blob";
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
const BLOB_PREFIX = "content";
const LOCAL_PATH = path.join(process.cwd(), "src", "data", "content.json");

function normalizeOverrides(raw: unknown): SiteOverrides {
  const obj = raw as { ko?: Record<string, string>; en?: Record<string, string> } | undefined;
  return {
    ko: obj && typeof obj.ko === "object" && obj.ko ? obj.ko : {},
    en: obj && typeof obj.en === "object" && obj.en ? obj.en : {},
  };
}

function isContentBlob(pathname: string): boolean {
  return pathname === "content.json" || /^content-\d+\.json$/.test(pathname);
}

let buildContentPromise: Promise<SiteContent> | null = null;

export async function getContent(): Promise<SiteContent> {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    if (!buildContentPromise) {
      buildContentPromise = readContentDirect();
    }
    return buildContentPromise;
  }
  return readContentDirect();
}

async function readContentDirect(): Promise<SiteContent> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { blobs } = await list({ prefix: BLOB_PREFIX });
      const latest = blobs
        .filter((b) => isContentBlob(b.pathname))
        .sort(
          (a, b) =>
            new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
        )[0];

      if (latest) {
        const res = await fetch(latest.url, { cache: "no-store" });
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
  ["site-content-v3"],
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
    const newPath = `content-${Date.now()}.json`;

    // List existing content blobs before creating the new versioned blob
    const { blobs } = await list({ prefix: BLOB_PREFIX });
    const oldUrls = blobs
      .filter((b) => isContentBlob(b.pathname))
      .map((b) => b.url);

    // Write a brand-new URL so Vercel Blob's 60s edge CDN cache is completely bypassed
    await put(newPath, json, {
      access: "public",
      addRandomSuffix: false,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });

    // Clean up older content blobs to keep storage clean
    if (oldUrls.length > 0) {
      await del(oldUrls).catch((err) =>
        console.error("Failed to delete old content blobs:", err)
      );
    }

    return { storage: "blob" };
  }

  await fs.writeFile(LOCAL_PATH, json, "utf-8");
  return { storage: "local" };
}
