"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Check, LogOut, Save } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import type { SiteContent } from "@/lib/content";

interface EditPair {
  origKo: string;
  origEn: string;
}

const ROUTE_LABELS: Record<string, string> = {
  "/": "메인",
  "/company": "회사소개",
  "/logistics": "물류 사업",
  "/trade": "무역 사업",
  "/brand": "브랜드 소개",
  "/contact": "문의하기",
};

export default function AdminEditor({
  initialContent,
}: {
  initialContent: SiteContent;
}) {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [content, setContent] = useState<SiteContent>(initialContent);
  const [currentRoute, setCurrentRoute] = useState("/");
  const [editPair, setEditPair] = useState<EditPair | null>(null);
  const [draftKo, setDraftKo] = useState("");
  const [draftEn, setDraftEn] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "BORA_ROUTE_CHANGE" && typeof e.data.pathname === "string") {
        setCurrentRoute(e.data.pathname);
        iframeRef.current?.contentWindow?.postMessage(
          { type: "BORA_PREVIEW_OVERRIDES", overrides: content.overrides },
          window.location.origin
        );
        return;
      }

      if (e.data?.type === "BORA_EDIT_TEXT") {
        const { origKo, origEn } = e.data as EditPair;
        setEditPair({ origKo, origEn });
        setDraftKo(content.overrides.ko[origKo] ?? origKo);
        setDraftEn(content.overrides.en[origEn] ?? origEn);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [content.overrides]);

  const applyModal = () => {
    if (!editPair) return;
    const nextKo = { ...content.overrides.ko };
    const nextEn = { ...content.overrides.en };

    if (editPair.origKo) {
      if (draftKo.trim() && draftKo.trim() !== editPair.origKo) {
        nextKo[editPair.origKo] = draftKo.trim();
      } else {
        delete nextKo[editPair.origKo];
      }
    }

    if (editPair.origEn) {
      if (draftEn.trim() && draftEn.trim() !== editPair.origEn) {
        nextEn[editPair.origEn] = draftEn.trim();
      } else {
        delete nextEn[editPair.origEn];
      }
    }

    const nextOverrides = { ko: nextKo, en: nextEn };
    setContent({ overrides: nextOverrides });
    setEditPair(null);
    setMessage("미리보기에 반영되었습니다. 상단 '저장 및 반영'을 눌러 최종 저장하세요.");

    iframeRef.current?.contentWindow?.postMessage(
      { type: "BORA_PREVIEW_OVERRIDES", overrides: nextOverrides },
      window.location.origin
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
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
    router.push("/bora-cms-9x7k2p/gate-4m8q");
    router.refresh();
  };

  const routeLabel = ROUTE_LABELS[currentRoute] || currentRoute;

  return (
    <div className="bg-white text-black font-sans min-h-screen flex flex-col">
      <Header />

      {/* Admin Control Bar (Page tabs removed — navigate via mini-page header) */}
      <div className="mt-[56px] md:mt-[68px] sticky top-[56px] md:top-[68px] z-30 bg-neutral-900 text-white border-b border-neutral-800">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#C084FC]">
              편집 모드
            </span>
            <span className="text-xs font-semibold text-neutral-300 bg-neutral-800 px-2.5 py-1 rounded-md">
              현재 페이지: {routeLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#6A0DAD] hover:bg-[#7e1cd1] text-white disabled:opacity-60"
            >
              <Save size={14} />
              {saving ? "저장 중..." : "저장 및 반영"}
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-neutral-300 hover:bg-neutral-800"
            >
              <LogOut size={14} />
              로그아웃
            </button>
          </div>
        </div>
      </div>

      {/* Live Scaled Webpage Iframe */}
      <main className="flex-1 pt-6 pb-12 px-4 md:px-10 max-w-[1280px] w-full mx-auto">
        {(message || error) && (
          <div
            className={`mb-4 px-4 py-3 rounded-xl text-sm font-semibold border ${
              error
                ? "bg-red-50 text-red-700 border-red-200"
                : "bg-emerald-50 text-emerald-700 border-emerald-200"
            }`}
          >
            {error || message}
          </div>
        )}

        <div className="rounded-2xl border border-neutral-200 shadow-lg overflow-hidden bg-white">
          <div className="bg-neutral-100 border-b border-neutral-200 px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>
            <span className="text-[11px] font-semibold text-neutral-500">
              미니 페이지의 상단 헤더로 페이지를 이동하고, 본문 문구를 클릭해 수정하세요
            </span>
            <span className="text-[11px] font-bold text-[#6A0DAD]">
              {currentRoute}
            </span>
          </div>

          <div className="relative w-full h-[74vh] overflow-hidden overscroll-contain isolate bg-white">
            <iframe
              ref={iframeRef}
              src="/?editMode=1"
              className="w-[125%] h-[125%] origin-top-left scale-[0.8] border-0"
              title="Live Page Editor"
            />
          </div>
        </div>
      </main>

      <Footer />

      {/* KO / EN Edit Modal */}
      {editPair !== null && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#6A0DAD] uppercase tracking-wider block">
                  문구 수정 (한글 / 영문)
                </span>
                <h3 className="text-sm font-bold text-neutral-700 truncate max-w-md">
                  {editPair.origKo || editPair.origEn}
                </h3>
              </div>
              <button
                onClick={() => setEditPair(null)}
                className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  한국어 (KO)
                </label>
                <textarea
                  rows={3}
                  value={draftKo}
                  onChange={(e) => setDraftKo(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-[#6A0DAD] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  English (EN)
                </label>
                <textarea
                  rows={3}
                  value={draftEn}
                  onChange={(e) => setDraftEn(e.target.value)}
                  className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-[#6A0DAD] focus:bg-white"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-100 flex justify-end gap-2">
              <button
                onClick={() => setEditPair(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-200/70"
              >
                취소
              </button>
              <button
                onClick={applyModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#6A0DAD] hover:bg-[#580b91] text-white"
              >
                <Check size={14} /> 적용
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
