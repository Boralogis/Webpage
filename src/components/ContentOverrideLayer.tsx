"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import {
  Check,
  Eye,
  ImagePlus,
  LogOut,
  Megaphone,
  Pencil,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import PopupBanner from "@/components/PopupBanner";
import type { PopupBannerConfig, SiteOverrides } from "@/lib/content";

interface EditPair {
  origKo: string;
  origEn: string;
}

function hasAdminCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((c) => c.trim() === "bora_admin_ui=1");
}

function getElementPath(el: HTMLElement): number[] {
  const path: number[] = [];
  let cur: HTMLElement | null = el;
  while (cur && cur !== document.body) {
    const parent: HTMLElement | null = cur.parentElement;
    if (!parent) break;
    const idx = Array.prototype.indexOf.call(parent.children, cur);
    path.unshift(idx);
    cur = parent;
  }
  return path;
}

function getElementByPath(path: number[]): HTMLElement | null {
  let cur: HTMLElement | null = document.body;
  for (const idx of path) {
    if (!cur || !cur.children[idx]) return null;
    cur = cur.children[idx] as HTMLElement;
  }
  return cur;
}

function getTextNodes(root: HTMLElement): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      const tag = parent.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") {
        return NodeFilter.FILTER_REJECT;
      }
      if (
        parent.closest(
          '[data-bora-no-edit="true"], [data-bora-admin-ui="true"]'
        )
      ) {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node.nodeValue || !node.nodeValue.trim()) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let current = walker.nextNode();
  while (current) {
    nodes.push(current as Text);
    current = walker.nextNode();
  }
  return nodes;
}

async function compressBannerImage(file: File): Promise<File> {
  // Keep GIFs as-is to preserve animations
  if (file.type === "image/gif") return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxWidth = 1000;
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          resolve(
            new File([blob], "banner.webp", {
              type: "image/webp",
              lastModified: Date.now(),
            })
          );
        },
        "image/webp",
        0.84
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export default function ContentOverrideLayer({
  initialOverrides,
  initialBanner,
}: {
  initialOverrides: SiteOverrides;
  initialBanner: PopupBannerConfig;
}) {
  const { language, setLanguage } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const [isAdmin, setIsAdmin] = useState(false);
  const [editEnabled, setEditEnabled] = useState(true);
  const [overrides, setOverrides] = useState<SiteOverrides>(initialOverrides);
  const [banner, setBanner] = useState<PopupBannerConfig>(initialBanner);
  const [dirty, setDirty] = useState(false);

  const [editPair, setEditPair] = useState<EditPair | null>(null);
  const [draftKo, setDraftKo] = useState("");
  const [draftEn, setDraftEn] = useState("");

  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [bannerDraft, setBannerDraft] =
    useState<PopupBannerConfig>(initialBanner);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [previewBanner, setPreviewBanner] = useState(false);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const overridesRef = useRef<SiteOverrides>(initialOverrides);
  const pauseOverrideRef = useRef(false);
  const origByNodeRef = useRef(
    new WeakMap<Text, Partial<Record<"ko" | "en", string>>>()
  );
  const appliedOverrideRef = useRef(new WeakMap<Text, string>());

  useEffect(() => {
    setIsAdmin(hasAdminCookie());
  }, [pathname]);

  useEffect(() => {
    if (!dirty) {
      overridesRef.current = initialOverrides;
      setOverrides(initialOverrides);
      setBanner(initialBanner);
    }
  }, [initialOverrides, initialBanner, dirty]);

  useEffect(() => {
    overridesRef.current = overrides;
  }, [overrides]);

  const applyOverrides = (lang: "ko" | "en") => {
    if (pauseOverrideRef.current) return;
    const map = overridesRef.current?.[lang];
    if (!map) return;

    const nodes = getTextNodes(document.body);
    for (const textNode of nodes) {
      if (
        textNode.parentElement?.closest(
          '[data-bora-header="true"], [data-bora-no-edit="true"], [data-bora-admin-ui="true"]'
        )
      ) {
        continue;
      }

      let record = origByNodeRef.current.get(textNode);
      if (!record) {
        record = {};
        origByNodeRef.current.set(textNode, record);
      }

      const currentVal = textNode.nodeValue?.trim() || "";
      const lastApplied = appliedOverrideRef.current.get(textNode);

      if (lastApplied === undefined || currentVal !== lastApplied) {
        record[lang] = currentVal;
        appliedOverrideRef.current.delete(textNode);
      }

      const orig = record[lang]!;
      const replacement = map[orig];
      if (replacement !== undefined) {
        if (currentVal !== replacement) {
          textNode.nodeValue = replacement;
        }
        appliedOverrideRef.current.set(textNode, replacement);
      } else if (lastApplied !== undefined && currentVal === lastApplied) {
        textNode.nodeValue = orig;
        appliedOverrideRef.current.delete(textNode);
      }
    }
  };

  // Apply overrides after React hydration completes
  useEffect(() => {
    if (pathname?.startsWith("/bora-cms-9x7k2p")) return;

    const rafId = requestAnimationFrame(() => {
      applyOverrides(language);
    });

    const observer = new MutationObserver(() => {
      applyOverrides(language);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [language, pathname, overrides]);

  // Direct floating edit mode (no iframe!)
  useEffect(() => {
    if (!isAdmin || !editEnabled) return;
    if (pathname?.startsWith("/bora-cms-9x7k2p")) return;
    if (typeof window === "undefined") return;

    const style = document.createElement("style");
    style.id = "bora-edit-mode-style";
    style.textContent = `
      main h1:hover, main h2:hover, main h3:hover, main h4:hover, main p:hover, main span:hover, main strong:hover, main li:hover, main a:hover, main button:hover,
      section h1:hover, section h2:hover, section h3:hover, section h4:hover, section p:hover, section span:hover, section strong:hover, section li:hover, section a:hover, section button:hover,
      footer h1:hover, footer h2:hover, footer h3:hover, footer p:hover, footer span:hover, footer strong:hover, footer a:hover {
        outline: 2px dashed #6A0DAD !important;
        outline-offset: 2px !important;
        background-color: rgba(106, 13, 173, 0.06) !important;
        cursor: pointer !important;
      }
      [data-bora-header="true"]:hover,
      [data-bora-header="true"] *:hover,
      [data-bora-no-edit="true"]:hover,
      [data-bora-no-edit="true"] *:hover {
        outline: none !important;
        background-color: revert !important;
      }
    `;
    document.head.appendChild(style);

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      if (
        target.closest(
          '[data-bora-header="true"], [data-bora-admin-ui="true"]'
        )
      ) {
        return;
      }

      const group = target.closest(
        '[data-bora-edit-group="true"]'
      ) as HTMLElement | null;
      let el: HTMLElement | null = null;

      if (group) {
        el = group.querySelector(
          '[data-bora-edit-target="true"]'
        ) as HTMLElement | null;
      } else {
        if (target.closest('[data-bora-no-edit="true"]')) return;
        el = target.closest(
          "h1, h2, h3, h4, p, span, strong, li, a, button"
        ) as HTMLElement | null;
        if (
          !el ||
          el.closest(
            '[data-bora-header="true"], [data-bora-no-edit="true"], [data-bora-admin-ui="true"]'
          )
        ) {
          return;
        }
      }

      if (!el) return;

      const textNodes = getTextNodes(el);
      if (textNodes.length === 0) return;

      e.preventDefault();
      e.stopPropagation();

      const elPath = getElementPath(el);
      const currentLang = language;
      const otherLang: "ko" | "en" = currentLang === "ko" ? "en" : "ko";
      const curTextVal = textNodes[0].nodeValue?.trim() || "";
      const hasApplied =
        appliedOverrideRef.current.get(textNodes[0]) === curTextVal;
      const savedOrigCurrent = hasApplied
        ? origByNodeRef.current.get(textNodes[0])?.[currentLang]
        : curTextVal;

      pauseOverrideRef.current = true;
      if (hasApplied && savedOrigCurrent !== undefined) {
        textNodes[0].nodeValue = savedOrigCurrent;
      }

      flushSync(() => setLanguage(otherLang));
      const elOther = getElementByPath(elPath);
      const otherNodes = elOther ? getTextNodes(elOther) : [];
      const origOther = otherNodes[0]?.nodeValue?.trim() || "";

      flushSync(() => setLanguage(currentLang));
      const elCurrent = getElementByPath(elPath);
      const currentNodes = elCurrent ? getTextNodes(elCurrent) : [];
      const origCurrent =
        savedOrigCurrent || currentNodes[0]?.nodeValue?.trim() || "";

      pauseOverrideRef.current = false;
      applyOverrides(currentLang);

      const origKo = currentLang === "ko" ? origCurrent : origOther;
      const origEn = currentLang === "en" ? origCurrent : origOther;

      setEditPair({ origKo, origEn });
      setDraftKo(overridesRef.current.ko[origKo] ?? origKo);
      setDraftEn(overridesRef.current.en[origEn] ?? origEn);
    };

    document.addEventListener("click", handleClick, true);
    return () => {
      document.removeEventListener("click", handleClick, true);
      style.remove();
    };
  }, [isAdmin, editEnabled, language, pathname, setLanguage]);

  const applyModal = () => {
    if (!editPair) return;
    const nextKo = { ...overrides.ko };
    const nextEn = { ...overrides.en };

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

    const nextOverrides: SiteOverrides = { ko: nextKo, en: nextEn };
    overridesRef.current = nextOverrides;
    setOverrides(nextOverrides);
    setDirty(true);
    setEditPair(null);
    setToast({
      type: "ok",
      text: "화면에 반영되었습니다. 하단 '저장 및 반영'을 눌러 최종 저장하세요.",
    });
    requestAnimationFrame(() => applyOverrides(language));
  };

  const openBannerModal = () => {
    setBannerDraft({
      ...banner,
      title: { ...banner.title },
      description: { ...banner.description },
    });
    setBannerModalOpen(true);
  };

  const handleBannerImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    if (!rawFile) return;

    setUploadingBanner(true);
    setToast(null);
    try {
      const optimized = await compressBannerImage(rawFile);
      const formData = new FormData();
      formData.append("file", optimized);
      // Only delete an unsaved draft image; keep the live saved image intact until final Save
      if (bannerDraft.imageUrl && bannerDraft.imageUrl !== initialBanner.imageUrl) {
        formData.append("previousUrl", bannerDraft.imageUrl);
      }

      const res = await fetch("/api/banner/upload", {
        method: "POST",
        body: formData,
      });
      if (res.status === 401) {
        document.cookie = "bora_admin_ui=; path=/; max-age=0";
        setIsAdmin(false);
        router.push("/bora-cms-9x7k2p/gate-4m8q");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          text: data.error || "이미지 업로드에 실패했습니다.",
        });
        return;
      }

      setBannerDraft((prev) => ({ ...prev, imageUrl: data.url }));
      setToast({
        type: "ok",
        text: "이미지가 최적화되어 업로드되었습니다. '적용' 후 '저장 및 반영'을 눌러주세요.",
      });
    } catch {
      setToast({
        type: "err",
        text: "이미지 업로드 중 네트워크 오류가 발생했습니다.",
      });
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleRemoveBannerImage = async () => {
    const oldUrl = bannerDraft.imageUrl;
    setBannerDraft((prev) => ({ ...prev, imageUrl: "" }));
    // Only immediately delete unsaved draft images; live saved image is cleaned up on final Save
    if (oldUrl && oldUrl !== initialBanner.imageUrl) {
      fetch("/api/banner/upload", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: oldUrl }),
      }).catch(() => {});
    }
  };

  const applyBannerModal = () => {
    setBanner(bannerDraft);
    setDirty(true);
    setBannerModalOpen(false);
    setToast({
      type: "ok",
      text: "배너 설정이 반영되었습니다. 하단 '저장 및 반영'을 눌러 최종 저장하세요.",
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overrides, banner }),
      });
      if (res.status === 401) {
        document.cookie = "bora_admin_ui=; path=/; max-age=0";
        setIsAdmin(false);
        router.push("/bora-cms-9x7k2p/gate-4m8q");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          text: data.error || "저장에 실패했습니다.",
        });
      } else {
        setDirty(false);
        setToast({
          type: "ok",
          text:
            data.storage === "blob"
              ? "Vercel Blob에 저장 및 반영되었습니다."
              : "로컬 JSON 파일에 저장 및 반영되었습니다.",
        });
        router.refresh();
      }
    } catch {
      setToast({
        type: "err",
        text: "저장 중 네트워크 오류가 발생했습니다.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setIsAdmin(false);
    setEditPair(null);
    setBannerModalOpen(false);
    setDirty(false);
    setToast(null);
    router.refresh();
  };

  const activeBanner = bannerModalOpen ? bannerDraft : banner;

  return (
    <>
      {/* Visitor Popup Banner (always active for visitors on /; previewable by admin) */}
      <PopupBanner
        banner={activeBanner}
        forceShow={previewBanner}
        onClosePreview={() => setPreviewBanner(false)}
      />

      {/* Admin Floating Bar & Modals */}
      {isAdmin && !pathname?.startsWith("/bora-cms-9x7k2p") && (
        <>
          <div
            data-bora-admin-ui="true"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] flex flex-col items-center gap-2 px-4 max-w-[95vw]"
          >
            {toast && (
              <div
                className={`px-4 py-2 rounded-xl text-xs font-bold shadow-lg border flex items-center gap-2 ${
                  toast.type === "err"
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }`}
              >
                <span>{toast.text}</span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="opacity-60 hover:opacity-100"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            <div className="bg-neutral-900/95 backdrop-blur-md text-white rounded-full shadow-2xl border border-neutral-700/80 px-3 sm:px-4 py-2 flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap">
              <button
                type="button"
                onClick={() => setEditEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  editEnabled
                    ? "bg-[#6A0DAD] text-white"
                    : "bg-neutral-800 text-neutral-300 hover:text-white"
                }`}
              >
                <Pencil size={12} />
                {editEnabled ? "편집 ON" : "편집 OFF"}
              </button>

              <button
                type="button"
                onClick={openBannerModal}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  banner.enabled
                    ? "bg-[#6A0DAD] text-white"
                    : "bg-neutral-800 text-neutral-300 hover:text-white"
                }`}
              >
                <Megaphone size={12} />
                <span>{banner.enabled ? "배너 ON" : "배너 설정"}</span>
              </button>

              {dirty && (
                <span className="hidden md:inline text-[11px] font-semibold text-amber-300">
                  미저장 변경
                </span>
              )}

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-white text-neutral-900 hover:bg-neutral-200 disabled:opacity-60 transition-colors"
              >
                <Save size={13} />
                {saving ? "저장 중..." : "저장 및 반영"}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
              >
                <LogOut size={13} />
                <span className="hidden sm:inline">로그아웃</span>
              </button>
            </div>
          </div>

          {/* KO / EN Text Edit Modal */}
          {editPair !== null && (
            <div
              data-bora-admin-ui="true"
              className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            >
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
                    type="button"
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
                    type="button"
                    onClick={() => setEditPair(null)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-200/70"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={applyModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#6A0DAD] hover:bg-[#580b91] text-white"
                  >
                    <Check size={14} /> 적용
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Popup Banner Settings Modal */}
          {bannerModalOpen && (
            <div
              data-bora-admin-ui="true"
              className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <div className="bg-white w-full max-w-xl max-h-[90vh] rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col">
                <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between flex-shrink-0">
                  <div>
                    <span className="text-[11px] font-bold text-[#6A0DAD] uppercase tracking-wider block">
                      Popup Banner
                    </span>
                    <h3 className="text-base font-black text-neutral-900">
                      팝업 배너 설정
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBannerModalOpen(false)}
                    className="p-1.5 rounded-lg text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto flex-1">
                  {/* ON / OFF Toggle */}
                  <div className="flex items-center justify-between bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-3">
                    <div>
                      <p className="text-sm font-bold text-neutral-900">
                        팝업 배너 노출
                      </p>
                      <p className="text-xs text-neutral-500">
                        켜면 메인 페이지 첫 접속 시 방문자에게 팝업이 표시됩니다.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBannerDraft((prev) => ({
                          ...prev,
                          enabled: !prev.enabled,
                        }))
                      }
                      className={`px-3.5 py-1.5 rounded-full text-xs font-black transition-colors ${
                        bannerDraft.enabled
                          ? "bg-[#6A0DAD] text-white"
                          : "bg-neutral-200 text-neutral-600"
                      }`}
                    >
                      {bannerDraft.enabled ? "ON" : "OFF"}
                    </button>
                  </div>

                  {/* Image Upload */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-neutral-700">
                      배너 이미지 (선택 · 자동 압축 업로드)
                    </label>
                    {bannerDraft.imageUrl ? (
                      <div className="relative rounded-xl border border-neutral-200 overflow-hidden bg-neutral-50">
                        <img
                          src={bannerDraft.imageUrl}
                          alt="Banner preview"
                          className="w-full max-h-48 object-contain mx-auto"
                        />
                        <div className="p-2.5 bg-white border-t border-neutral-100 flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-neutral-100 hover:bg-neutral-200 text-neutral-800 cursor-pointer">
                            <ImagePlus size={14} />
                            {uploadingBanner ? "업로드 중..." : "이미지 교체"}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              onChange={handleBannerImageUpload}
                              disabled={uploadingBanner}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={handleRemoveBannerImage}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={14} /> 삭제
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-200 hover:border-[#6A0DAD] rounded-xl p-6 cursor-pointer bg-neutral-50/60 hover:bg-[#6A0DAD]/5 transition-colors">
                        <ImagePlus size={22} className="text-[#6A0DAD]" />
                        <span className="text-xs font-bold text-neutral-700">
                          {uploadingBanner
                            ? "이미지 최적화 및 업로드 중..."
                            : "클릭하여 배너 이미지 업로드 (JPG, PNG, WebP, GIF)"}
                        </span>
                        <span className="text-[11px] text-neutral-400">
                          가로 최대 1000px · WebP로 자동 압축되어 용량을 절약합니다
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleBannerImageUpload}
                          disabled={uploadingBanner}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {/* Title KO / EN */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        제목 (한국어 · 선택)
                      </label>
                      <input
                        type="text"
                        value={bannerDraft.title.ko}
                        onChange={(e) =>
                          setBannerDraft((prev) => ({
                            ...prev,
                            title: { ...prev.title, ko: e.target.value },
                          }))
                        }
                        placeholder="예: 추석 연휴 운영 안내"
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-[#6A0DAD] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        제목 (English · 선택)
                      </label>
                      <input
                        type="text"
                        value={bannerDraft.title.en}
                        onChange={(e) =>
                          setBannerDraft((prev) => ({
                            ...prev,
                            title: { ...prev.title, en: e.target.value },
                          }))
                        }
                        placeholder="e.g. Holiday Notice"
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-[#6A0DAD] focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Description KO / EN */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        내용 (한국어 · 선택)
                      </label>
                      <textarea
                        rows={3}
                        value={bannerDraft.description.ko}
                        onChange={(e) =>
                          setBannerDraft((prev) => ({
                            ...prev,
                            description: {
                              ...prev.description,
                              ko: e.target.value,
                            },
                          }))
                        }
                        placeholder="이미지만 띄우려면 비워두셔도 됩니다."
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-[#6A0DAD] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        내용 (English · 선택)
                      </label>
                      <textarea
                        rows={3}
                        value={bannerDraft.description.en}
                        onChange={(e) =>
                          setBannerDraft((prev) => ({
                            ...prev,
                            description: {
                              ...prev.description,
                              en: e.target.value,
                            },
                          }))
                        }
                        placeholder="Optional description in English"
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-[#6A0DAD] focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Link URL */}
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      클릭 시 이동 링크 (선택)
                    </label>
                    <input
                      type="text"
                      value={bannerDraft.linkUrl}
                      onChange={(e) =>
                        setBannerDraft((prev) => ({
                          ...prev,
                          linkUrl: e.target.value,
                        }))
                      }
                      placeholder="예: /contact 또는 https://..."
                      className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3.5 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-[#6A0DAD] focus:bg-white"
                    />
                  </div>

                  {/* Schedule Dates */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        노출 시작일 (선택)
                      </label>
                      <input
                        type="date"
                        value={bannerDraft.startDate}
                        onChange={(e) =>
                          setBannerDraft((prev) => ({
                            ...prev,
                            startDate: e.target.value,
                          }))
                        }
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-sm text-neutral-900 outline-none focus:border-[#6A0DAD] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-neutral-700 mb-1">
                        노출 종료일 (선택)
                      </label>
                      <input
                        type="date"
                        value={bannerDraft.endDate}
                        onChange={(e) =>
                          setBannerDraft((prev) => ({
                            ...prev,
                            endDate: e.target.value,
                          }))
                        }
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-sm text-neutral-900 outline-none focus:border-[#6A0DAD] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewBanner(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700"
                  >
                    <Eye size={14} /> 미리보기
                  </button>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setBannerModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-neutral-600 hover:bg-neutral-200/70"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={applyBannerModal}
                      disabled={uploadingBanner}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#6A0DAD] hover:bg-[#580b91] text-white disabled:opacity-60"
                    >
                      <Check size={14} /> 적용
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
