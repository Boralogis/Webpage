import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAuthenticated } from "@/lib/auth";
import {
  CONTENT_CACHE_TAG,
  getContent,
  saveContent,
  SiteContent,
} from "@/lib/content";

export async function GET() {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }
  const data = await getContent();
  return NextResponse.json(data);
}

export async function PUT(request: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<SiteContent>;
    const result = await saveContent(body);
    revalidateTag(CONTENT_CACHE_TAG, { expire: 0 });
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, storage: result.storage });
  } catch (err) {
    console.error("Failed to save content:", err);
    return NextResponse.json(
      { error: "저장 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
