"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export default function TradePage() {
  const { language } = useLanguage();

  return (
    <div className="bg-white text-black font-sans min-h-screen flex flex-col selection:bg-[#FF6A00] selection:text-white">
      <Header />

      {/* Sub-Navigation Bar */}
      <div data-bora-no-edit="true" className="fixed top-[56px] md:top-[68px] left-0 w-full z-40 bg-white py-2 md:py-2.5 transition-all border-b border-neutral-100 md:border-b-0">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 flex justify-start sm:justify-center overflow-x-auto scrollbar-none">
          <div className="flex gap-1.5 sm:gap-4 md:gap-6 whitespace-nowrap">
            <Link
              href="/trade"
              className="px-3 md:px-5 py-1.5 md:py-2 rounded-lg text-xs sm:text-sm font-black transition-all bg-[#FF6A00] text-white shadow-sm"
            >
              {language === "ko" ? "종합무역" : "General Trade"}
            </Link>
            <Link
              href="/brand"
              className="px-3 md:px-5 py-1.5 md:py-2 rounded-lg text-xs sm:text-sm font-black transition-all text-neutral-400 hover:text-neutral-800 hover:bg-neutral-50"
            >
              {language === "ko" ? "브랜드 소개" : "Brand"}
            </Link>
          </div>
        </div>
      </div>

      <main className="flex-1 flex flex-col justify-start md:justify-center pt-28 md:pt-32 pb-12 md:pb-16">
        <div className="max-w-[1400px] w-full mx-auto px-6 md:px-10">
          {/* Header */}
          <div className="mb-6 md:mb-8">
            <span data-bora-no-edit="true" className="text-sm md:text-base font-bold text-[#FF6A00] block mb-1.5">
              {language === "ko" ? "무역 사업" : "Trade Business"}
            </span>
            <h1 data-bora-no-edit="true" className="text-3xl md:text-5xl font-black tracking-tight text-neutral-900 mb-2 md:mb-3">
              {language === "ko" ? "종합무역" : "General Trade"}
            </h1>
            <p className="text-base md:text-lg text-neutral-600 font-medium break-keep">
              {language === "ko"
                ? "어센틱코리아는 본질(Authenticity)에 충실한 산업 자재와 장인의 고유성이 담긴 제품을 수출입·유통하는 무역회사입니다."
                : "Authentic Korea is a trading company importing and exporting industrial materials and artisan products."}
            </p>
          </div>

          <div className="flex flex-col gap-3.5 md:gap-4">
            {/* 1. 산업재 종합무역 (Always Open) */}
            <div className="bg-neutral-50 border border-neutral-200/70 rounded-xl overflow-hidden">
              <div className="px-4 md:px-6 py-4 md:py-5">
                <p className="text-base md:text-lg text-neutral-800 font-medium leading-relaxed break-keep">
                  <strong className="font-black text-neutral-900">
                    {language === "ko" ? "산업재 종합무역" : "Industrial General Trade"}
                  </strong>
                  <span data-bora-no-edit="true"> : </span>
                  <span>
                    {language === "ko"
                      ? "고객사의 사양과 요청에 최적화된 해외 자재 소싱부터 수출입 통관, 현장 공급까지 직접 진행합니다."
                      : "Direct sourcing of overseas raw materials, customs clearance, and on-site supply tailored to client specifications."}
                  </span>
                </p>
              </div>
            </div>

            {/* 2. 한국-프랑스 문화상품 플랫폼 구축 (Static) */}
            <div className="bg-neutral-50 border border-neutral-200/70 rounded-xl px-4 md:px-6 py-4 md:py-5">
              <p className="text-base md:text-lg text-neutral-800 font-medium leading-relaxed mb-3 break-keep">
                <strong className="font-black text-neutral-900">
                  {language === "ko"
                    ? "한국-프랑스 문화상품 플랫폼 구축"
                    : "Korea-France Cultural Product Platform"}
                </strong>
                <span data-bora-no-edit="true"> : </span>
                <span>
                  {language === "ko"
                    ? "한국과 프랑스의 각 지역 장인의 고유성을 담은 제품을 수출입 유통합니다."
                    : "Importing, exporting, and distributing products reflecting the uniqueness of regional artisans in Korea and France."}
                </span>
              </p>
              <ul className="space-y-1.5 text-base md:text-lg text-neutral-700 pl-1">
                <li data-bora-edit-group="true" className="flex items-center gap-2">
                  <span data-bora-no-edit="true" className="font-bold text-neutral-900">·</span>
                  <span data-bora-edit-target="true">{language === "ko" ? "남도지역 특산품" : "Namdo Regional Specialties"}</span>
                </li>
                <li data-bora-edit-group="true" className="flex items-center gap-2">
                  <span data-bora-no-edit="true" className="font-bold text-neutral-900">·</span>
                  <span data-bora-edit-target="true">{language === "ko" ? "지역의 공예작가 작품" : "Regional Artisan Crafts"}</span>
                </li>
                <li data-bora-edit-group="true" className="flex items-center gap-2">
                  <span data-bora-no-edit="true" className="font-bold text-neutral-900">·</span>
                  <span data-bora-edit-target="true">
                    {language === "ko"
                      ? "해외 디자인 조명, 수공예 인테리어 소품"
                      : "Overseas Design Lighting & Handmade Interior Objets"}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
