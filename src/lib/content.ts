import { del, list, put } from "@vercel/blob";
import { unstable_cache } from "next/cache";
import fs from "fs/promises";
import path from "path";

export interface SiteOverrides {
  ko: Record<string, string>;
  en: Record<string, string>;
}

export interface PopupBannerConfig {
  enabled: boolean;
  imageUrl: string;
  title: { ko: string; en: string };
  description: { ko: string; en: string };
  linkUrl: string;
  startDate: string;
  endDate: string;
}

export interface SiteContent {
  overrides: SiteOverrides;
  banner: PopupBannerConfig;
}

export const DEFAULT_BANNER: PopupBannerConfig = {
  enabled: false,
  imageUrl: "",
  title: { ko: "", en: "" },
  description: { ko: "", en: "" },
  linkUrl: "",
  startDate: "",
  endDate: "",
};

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

function normalizeBanner(raw: unknown): PopupBannerConfig {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<PopupBannerConfig>;
  return {
    enabled: Boolean(obj.enabled),
    imageUrl: typeof obj.imageUrl === "string" ? obj.imageUrl : "",
    title: {
      ko: typeof obj.title?.ko === "string" ? obj.title.ko : "",
      en: typeof obj.title?.en === "string" ? obj.title.en : "",
    },
    description: {
      ko: typeof obj.description?.ko === "string" ? obj.description.ko : "",
      en: typeof obj.description?.en === "string" ? obj.description.en : "",
    },
    linkUrl: typeof obj.linkUrl === "string" ? obj.linkUrl : "",
    startDate: typeof obj.startDate === "string" ? obj.startDate : "",
    endDate: typeof obj.endDate === "string" ? obj.endDate : "",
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
        const res = await fetch(latest.url);
        if (res.ok) {
          const parsed = await res.json();
          return {
            overrides: normalizeOverrides(parsed?.overrides),
            banner: normalizeBanner(parsed?.banner),
          };
        }
      }
    } catch (err) {
      console.error("Failed to read content from Vercel Blob:", err);
    }
  }

  try {
    const raw = await fs.readFile(LOCAL_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      overrides: normalizeOverrides(parsed?.overrides),
      banner: normalizeBanner(parsed?.banner),
    };
  } catch {
    return { overrides: { ko: {}, en: {} }, banner: { ...DEFAULT_BANNER } };
  }
}

export const getCachedContent = unstable_cache(
  async () => getContent(),
  ["site-content-v4"],
  { tags: [CONTENT_CACHE_TAG], revalidate: false }
);

export async function saveContent(
  data: Partial<SiteContent>
): Promise<{ storage: "blob" | "local" }> {
  const existing = await readContentDirect();
  const normalized: SiteContent = {
    overrides:
      data.overrides !== undefined
        ? normalizeOverrides(data.overrides)
        : existing.overrides,
    banner:
      data.banner !== undefined
        ? normalizeBanner(data.banner)
        : existing.banner,
  };
  const json = JSON.stringify(normalized, null, 2);

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const newPath = `content-${Date.now()}.json`;

    const { blobs } = await list({ prefix: BLOB_PREFIX });
    const oldUrls = blobs
      .filter((b) => isContentBlob(b.pathname))
      .map((b) => b.url);

    await put(newPath, json, {
      access: "public",
      addRandomSuffix: false,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });

    // Clean up old content JSON blobs AND any replaced banner image only after commit succeeds
    const urlsToDelete = [...oldUrls];
    if (
      existing.banner.imageUrl &&
      existing.banner.imageUrl !== normalized.banner.imageUrl &&
      existing.banner.imageUrl.includes(".public.blob.vercel-storage.com/")
    ) {
      urlsToDelete.push(existing.banner.imageUrl);
    }

    if (urlsToDelete.length > 0) {
      await del(urlsToDelete).catch((err) =>
        console.error("Failed to delete old blobs:", err)
      );
    }

    return { storage: "blob" };
  }

  await fs.writeFile(LOCAL_PATH, json, "utf-8");

  if (
    existing.banner.imageUrl &&
    existing.banner.imageUrl !== normalized.banner.imageUrl &&
    existing.banner.imageUrl.startsWith("/uploads/")
  ) {
    const oldPath = path.join(process.cwd(), "public", existing.banner.imageUrl);
    await fs.unlink(oldPath).catch(() => {});
  }

  return { storage: "local" };
}
