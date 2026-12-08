import { NextResponse } from "next/server";
import { del, put } from "@vercel/blob";
import fs from "fs/promises";
import path from "path";
import { isAuthenticated } from "@/lib/auth";

const ALLOWED_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
};

const MAX_BYTES = 4 * 1024 * 1024; // 4MB safety limit

export async function POST(request: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const previousUrl = String(formData.get("previousUrl") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "이미지 파일을 선택해 주세요." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "JPG, PNG, WebP, GIF 이미지만 업로드할 수 있습니다." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "이미지 크기는 최대 4MB 이하만 가능합니다." },
        { status: 400 }
      );
    }

    const filename = `banners/popup-${Date.now()}.${ext}`;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(filename, file, {
        access: "public",
        addRandomSuffix: false,
        contentType: file.type,
        cacheControlMaxAge: 60 * 60 * 24 * 365, // 1 year browser cache
      });

      if (
        previousUrl &&
        previousUrl.includes(".public.blob.vercel-storage.com/")
      ) {
        await del(previousUrl).catch((err) =>
          console.error("Failed to delete old banner blob:", err)
        );
      }

      return NextResponse.json({ ok: true, url: blob.url, storage: "blob" });
    }

    // Local development fallback (public/uploads/)
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    const localName = `popup-${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(uploadsDir, localName), buffer);

    if (previousUrl.startsWith("/uploads/")) {
      const oldPath = path.join(process.cwd(), "public", previousUrl);
      await fs.unlink(oldPath).catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      url: `/uploads/${localName}`,
      storage: "local",
    });
  } catch (err) {
    console.error("Failed to upload banner image:", err);
    return NextResponse.json(
      { error: "이미지 업로드 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  try {
    const { url } = (await request.json()) as { url?: string };
    if (!url) return NextResponse.json({ ok: true });

    if (
      process.env.BLOB_READ_WRITE_TOKEN &&
      url.includes(".public.blob.vercel-storage.com/")
    ) {
      await del(url).catch(() => {});
    } else if (url.startsWith("/uploads/")) {
      const filePath = path.join(process.cwd(), "public", url);
      await fs.unlink(filePath).catch(() => {});
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
