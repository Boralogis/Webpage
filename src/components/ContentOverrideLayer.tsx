"use client";

import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import type { SiteOverrides } from "@/lib/content";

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
      if (parent.closest('[data-bora-no-edit="true"]')) {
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

export default function ContentOverrideLayer({
  initialOverrides,
}: {
  initialOverrides: SiteOverrides;
}) {
  const { language, setLanguage } = useLanguage();
  const pathname = usePathname();
  const overridesRef = useRef<SiteOverrides>(initialOverrides);
  const pauseOverrideRef = useRef(false);
  const origByNodeRef = useRef(
    new WeakMap<Text, Partial<Record<"ko" | "en", string>>>()
  );
  const appliedOverrideRef = useRef(new WeakMap<Text, string>());

  useEffect(() => {
    overridesRef.current = initialOverrides;
  }, [initialOverrides]);

  const applyOverrides = (lang: "ko" | "en") => {
    if (pauseOverrideRef.current) return;
    const map = overridesRef.current?.[lang];
    if (!map) return;

    const nodes = getTextNodes(document.body);
    for (const textNode of nodes) {
      if (
        textNode.parentElement?.closest(
          '[data-bora-header="true"], [data-bora-no-edit="true"]'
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

      // If React updated this text node (e.g. tab switch or language change),
      // treat the new DOM value as the fresh original instead of reverting it.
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

  // Apply overrides after React hydration completes (prevents hydration mismatch)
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
  }, [language, pathname, initialOverrides]);

  // Edit mode inside /admin iframe
  useEffect(() => {
    if (pathname?.startsWith("/bora-cms-9x7k2p")) return;
    if (typeof window === "undefined") return;
    if (window.self === window.top) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get("editMode") === "1") {
      sessionStorage.setItem("bora_edit_mode", "1");
    }
    if (sessionStorage.getItem("bora_edit_mode") !== "1") return;

    // Notify parent of current route
    window.parent.postMessage(
      { type: "BORA_ROUTE_CHANGE", pathname },
      window.location.origin
    );

    const style = document.createElement("style");
    style.id = "bora-edit-mode-style";
    style.textContent = `
      html, body {
        overscroll-behavior: contain !important;
      }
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
        background-color: transparent !important;
      }
    `;
    document.head.appendChild(style);

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Never intercept clicks inside Header
      if (target.closest('[data-bora-header="true"]')) return;

      // If clicking inside an edit-group (e.g., bold label + description, or bullet + label),
      // redirect editing directly to its data-bora-edit-target child
      const group = target.closest('[data-bora-edit-group="true"]') as HTMLElement | null;
      let el: HTMLElement | null = null;

      if (group) {
        el = group.querySelector('[data-bora-edit-target="true"]') as HTMLElement | null;
      } else {
        if (target.closest('[data-bora-no-edit="true"]')) return;
        el = target.closest(
          "h1, h2, h3, h4, p, span, strong, li, a, button"
        ) as HTMLElement | null;
        if (!el || el.closest('[data-bora-header="true"], [data-bora-no-edit="true"]')) return;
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
      const hasApplied = appliedOverrideRef.current.get(textNodes[0]) === curTextVal;
      const savedOrigCurrent = hasApplied
        ? origByNodeRef.current.get(textNodes[0])?.[currentLang]
        : curTextVal;

      // Synchronously capture exact original texts for BOTH KO and EN before browser paints (zero flicker)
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
      const origCurrent = savedOrigCurrent || currentNodes[0]?.nodeValue?.trim() || "";

      pauseOverrideRef.current = false;
      applyOverrides(currentLang);

      const origKo = currentLang === "ko" ? origCurrent : origOther;
      const origEn = currentLang === "en" ? origCurrent : origOther;

      window.parent.postMessage(
        {
          type: "BORA_EDIT_TEXT",
          origKo,
          origEn,
        },
        window.location.origin
      );
    };

    const handleMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === "BORA_PREVIEW_OVERRIDES" && e.data.overrides) {
        overridesRef.current = e.data.overrides;
        applyOverrides(language);
      }
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("message", handleMessage);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("message", handleMessage);
      style.remove();
    };
  }, [language, pathname, setLanguage]);

  return null;
}
