import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authed = await isAuthenticated();
  if (!authed) {
    const res = NextResponse.redirect(
      new URL("/bora-cms-9x7k2p/gate-4m8q", request.url)
    );
    res.cookies.set("bora_admin_ui", "", {
      httpOnly: false,
      path: "/",
      maxAge: 0,
    });
    return res;
  }

  const res = NextResponse.redirect(new URL("/", request.url));
  res.cookies.set("bora_admin_ui", "1", {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return res;
}
