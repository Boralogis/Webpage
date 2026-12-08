"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X, ExternalLink } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { PopupBannerConfig } from "@/lib/content";

const HIDE_KEY = "bora_popup_hide_until";

function isWithinSchedule(startDate: string, endDate: string): boolean {
  const now = new Date();
  const kstDate = now.toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }); // YYYY-MM-DD
  if (startDate && kstDate < startDate) return false;
  if (endDate && kstDate > endDate) return false;
  return true;
}

export default function PopupBanner({
  banner,
  forceShow = false,
  onClosePreview,
}: {
  banner: PopupBannerConfig;
  forceShow?: boolean;
  onClosePreview?: () => void;
}) {
  const { language } = useLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const hasContent = Boolean(
    banner.imageUrl ||
      banner.title.ko.trim() ||
      banner.title.en.trim() ||
      banner.description.ko.trim() ||
      banner.description.en.trim()
  );

  useEffect(() => {
    if (forceShow) {
      setOpen(true);
      return;
    }

    if (pathname !== "/") {
      setOpen(false);
      return;
    }

    if (!banner.enabled || !hasContent) {
      setOpen(false);
      return;
    }

    if (!isWithinSchedule(banner.startDate, banner.endDate)) {
      setOpen(false);
      return;
    }

    try {
      const hideUntil = Number(localStorage.getItem(HIDE_KEY) || "0");
      if (hideUntil > Date.now()) {
        setOpen(false);
        return;
      }
    } catch {
      // ignore storage errors
    }

    setOpen(true);
  }, [banner, forceShow, hasContent, pathname]);

  if (!open || !hasContent) return null;

  const title = banner.title[language] || banner.title.ko || banner.title.en;
  const description =
    banner.description[language] || banner.description.ko || banner.description.en;
  const rawLink = banner.linkUrl.trim();
  const isExternal = /^https?:\/\//i.test(rawLink);
  const linkUrl = isExternal || rawLink.startsWith("/") ? rawLink : "";

  const handleClose = () => {
    setOpen(false);
    if (forceShow && onClosePreview) onClosePreview();
  };

  const handleHideToday = () => {
    if (!forceShow) {
      try {
        const until = Date.now() + 1000 * 60 * 60 * 24;
        localStorage.setItem(HIDE_KEY, String(until));
      } catch {
        // ignore storage errors
      }
    }
    handleClose();
  };

  const mediaContent = banner.imageUrl ? (
    <div className="w-full bg-neutral-100 overflow-hidden">
      <img
        src={banner.imageUrl}
        alt={title || "BORA Notice"}
        className="w-full max-h-[60vh] object-contain mx-auto block"
      />
    </div>
  ) : null;

  return (
    <div
      data-bora-admin-ui="true"
      className={`fixed inset-0 ${forceShow ? "z-[90]" : "z-[65]"} bg-black/50 md:bg-transparent md:pointer-events-none flex items-center justify-center md:items-start md:justify-start p-4 md:pt-24 md:pl-10`}
      onClick={handleClose}
    >
      <div
        className="pointer-events-auto bg-white w-full max-w-[380px] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.22)] border border-neutral-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Optional Image (clickable if linkUrl exists) */}
        {mediaContent &&
          (linkUrl ? (
            isExternal ? (
              <a
                href={linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block hover:opacity-95 transition-opacity"
              >
                {mediaContent}
              </a>
            ) : (
              <Link
                href={linkUrl}
                onClick={handleClose}
                className="block hover:opacity-95 transition-opacity"
              >
                {mediaContent}
              </Link>
            )
          ) : (
            mediaContent
          ))}

        {/* Optional Text Body */}
        {(title || description || linkUrl) && (
          <div className="p-5 sm:p-6 space-y-2.5">
            {title && (
              <h3 className="text-lg sm:text-xl font-black text-neutral-900 leading-snug break-keep">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-sm text-neutral-600 leading-relaxed whitespace-pre-line break-keep">
                {description}
              </p>
            )}
            {linkUrl && (
              <div className="pt-2">
                {isExternal ? (
                  <a
                    href={linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6A0DAD] hover:underline"
                  >
                    {language === "ko" ? "자세히 보기" : "Learn More"}
                    <ExternalLink size={13} />
                  </a>
                ) : (
                  <Link
                    href={linkUrl}
                    onClick={handleClose}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6A0DAD] hover:underline"
                  >
                    {language === "ko" ? "자세히 보기" : "Learn More"}
                    <ExternalLink size={13} />
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        {/* Bottom Controls */}
        <div className="px-4 py-3 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between text-xs font-semibold text-neutral-500">
          <button
            type="button"
            onClick={handleHideToday}
            className="hover:text-neutral-900 transition-colors"
          >
            {language === "ko" ? "오늘 하루 보지 않기" : "Don't show today"}
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="inline-flex items-center gap-1 font-bold text-neutral-800 hover:text-black px-2 py-1 rounded-md hover:bg-neutral-200/60 transition-colors"
          >
            <X size={14} />
            {language === "ko" ? "닫기" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
