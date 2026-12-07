"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { SiteContent } from "@/lib/content";

export default function AdminEditor({
  initialContent,
}: {
  initialContent: SiteContent;
}) {
  const router = useRouter();
  const [content, setContent] = useState<SiteContent>(initialContent);
  const [rawJson, setRawJson] = useState(
    JSON.stringify(initialContent, null, 2)
  );
  const [mode, setMode] = useState<"form" | "json">("form");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    setError("");

    let payload: SiteContent = content;
    if (mode === "json") {
      try {
        payload = JSON.parse(rawJson) as SiteContent;
        setContent(payload);
      } catch {
        setError("JSON 형식이 올바르지 않습니다.");
        setSaving(false);
        return;
      }
    } else {
      setRawJson(JSON.stringify(payload, null, 2));
    }

    try {
      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "저장에 실패했습니다.");
      } else {
        setMessage(
          data.storage === "blob"
            ? "Vercel Blob에 저장 및 반영되었습니다."
            : "로컬 JSON 파일에 저장 및 반영되었습니다."
        );
        router.refresh();
      }
    } catch {
      setError("저장 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const updateField = (
    section: keyof SiteContent,
    field: string,
    lang: "ko" | "en",
    value: string
  ) => {
    setContent((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: {
          ...(prev[section] as Record<string, { ko: string; en: string }>)[
            field
          ],
          [lang]: value,
        },
      },
    }));
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="bg-white border-b border-neutral-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold tracking-widest uppercase text-[#6A0DAD] block">
              BORA CMS
            </span>
            <h1 className="text-lg font-black">홈페이지 콘텐츠 관리</h1>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="px-3.5 py-2 rounded-lg text-xs font-bold border border-neutral-200 hover:bg-neutral-50"
            >
              홈페이지 보기
            </Link>
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-lg text-xs font-bold text-neutral-600 hover:bg-neutral-100"
            >
              로그아웃
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-[#6A0DAD] hover:bg-[#580b91] text-white disabled:opacity-60"
            >
              {saving ? "저장 중..." : "저장 및 반영"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        {(message || error) && (
          <div
            className={`px-4 py-3 rounded-xl text-sm font-semibold border ${
              error
                ? "bg-red-50 text-red-700 border-red-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            {error || message}
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => {
              setRawJson(JSON.stringify(content, null, 2));
              setMode("form");
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold ${
              mode === "form"
                ? "bg-neutral-900 text-white"
                : "bg-white border border-neutral-200 text-neutral-600"
            }`}
          >
            항목별 편집
          </button>
          <button
            onClick={() => {
              setRawJson(JSON.stringify(content, null, 2));
              setMode("json");
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold ${
              mode === "json"
                ? "bg-neutral-900 text-white"
                : "bg-white border border-neutral-200 text-neutral-600"
            }`}
          >
            JSON 직접 편집
          </button>
        </div>

        {mode === "json" ? (
          <div className="bg-white border border-neutral-200 rounded-2xl p-6">
            <textarea
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              rows={24}
              className="w-full font-mono text-xs bg-neutral-50 border border-neutral-200 rounded-xl p-4 outline-none focus:border-[#6A0DAD]"
            />
          </div>
        ) : (
          <div className="space-y-6">
            <section className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-black text-neutral-900">
                메인 페이지 (Family Companies)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-600 mb-1">
                    부제목 (한국어)
                  </label>
                  <input
                    type="text"
                    value={content.home.familyCompaniesSubtitle.ko}
                    onChange={(e) =>
                      updateField(
                        "home",
                        "familyCompaniesSubtitle",
                        "ko",
                        e.target.value
                      )
                    }
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#6A0DAD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-600 mb-1">
                    부제목 (English)
                  </label>
                  <input
                    type="text"
                    value={content.home.familyCompaniesSubtitle.en}
                    onChange={(e) =>
                      updateField(
                        "home",
                        "familyCompaniesSubtitle",
                        "en",
                        e.target.value
                      )
                    }
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#6A0DAD]"
                  />
                </div>
              </div>
            </section>

            <section className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-black text-neutral-900">
                푸터 (Footer)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-600 mb-1">
                    회사명 (한국어)
                  </label>
                  <input
                    type="text"
                    value={content.footer.companyName.ko}
                    onChange={(e) =>
                      updateField("footer", "companyName", "ko", e.target.value)
                    }
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#6A0DAD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-600 mb-1">
                    회사명 (English)
                  </label>
                  <input
                    type="text"
                    value={content.footer.companyName.en}
                    onChange={(e) =>
                      updateField("footer", "companyName", "en", e.target.value)
                    }
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#6A0DAD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-600 mb-1">
                    주소 (한국어)
                  </label>
                  <input
                    type="text"
                    value={content.footer.address.ko}
                    onChange={(e) =>
                      updateField("footer", "address", "ko", e.target.value)
                    }
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#6A0DAD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-600 mb-1">
                    주소 (English)
                  </label>
                  <input
                    type="text"
                    value={content.footer.address.en}
                    onChange={(e) =>
                      updateField("footer", "address", "en", e.target.value)
                    }
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#6A0DAD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-600 mb-1">
                    전화번호 (한국어)
                  </label>
                  <input
                    type="text"
                    value={content.footer.tel.ko}
                    onChange={(e) =>
                      updateField("footer", "tel", "ko", e.target.value)
                    }
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#6A0DAD]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-neutral-600 mb-1">
                    전화번호 (English)
                  </label>
                  <input
                    type="text"
                    value={content.footer.tel.en}
                    onChange={(e) =>
                      updateField("footer", "tel", "en", e.target.value)
                    }
                    className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#6A0DAD]"
                  />
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
