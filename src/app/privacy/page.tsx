"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useLanguage } from "@/context/LanguageContext";

export default function PrivacyPolicyPage() {
  const { language } = useLanguage();

  return (
    <div className="bg-white text-black font-sans min-h-screen flex flex-col selection:bg-[#6A0DAD] selection:text-white">
      <Header />

      <main className="flex-1 pt-28 md:pt-36 pb-20 px-6 md:px-10 max-w-[900px] w-full mx-auto">
        <div className="mb-10 border-b border-neutral-200 pb-6">
          <span className="text-xs md:text-sm font-bold text-[#6A0DAD] uppercase tracking-widest block mb-2">
            Privacy Policy
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-neutral-900 tracking-tight">
            {language === "ko" ? "개인정보처리방침" : "Privacy Policy"}
          </h1>
          <p className="text-xs md:text-sm text-neutral-400 font-medium mt-2">
            {language === "ko"
              ? "시행일자: 2026년 1월 1일"
              : "Effective Date: January 1, 2026"}
          </p>
        </div>

        {language === "ko" ? (
          <div className="space-y-8 text-sm md:text-base text-neutral-700 leading-relaxed break-keep">
            <p>
              (주)보라로지스(이하 &ldquo;회사&rdquo;)는 「개인정보 보호법」에 따라 이용자의 개인정보를 보호하고 이와 관련한 고충을 신속하고 원활하게 처리할 수 있도록 다음과 같이 개인정보처리방침을 수립·공개합니다.
            </p>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">1. 개인정보의 수집 및 이용 목적</h2>
              <p>회사는 홈페이지 문의하기(물류 서비스 문의, 무역 서비스 문의)를 통해 접수된 고객 상담, 견적 안내 및 문의 회신을 위한 목적으로만 개인정보를 처리합니다.</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">2. 수집하는 개인정보 항목</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>필수 항목</strong>: 성함 및 직책, 이메일 주소</li>
                <li><strong>선택 항목</strong>: 회사명, 연락처, 문의내용</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">3. 개인정보의 보유 및 이용 기간</h2>
              <p>수집된 개인정보는 문의 접수 및 답변 완료 시까지 보관하며, 목적 달성 후 최대 1년 이내 또는 정보주체의 삭제 요청 시 지체 없이 파기합니다. 단, 관계 법령에 따라 보존이 필요한 경우 해당 법령이 정한 기간 동안 보관합니다.</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">4. 개인정보의 제3자 제공 및 위탁</h2>
              <p>회사는 이용자의 동의 없이 개인정보를 외부에 제공하지 않습니다. 다만, 법령에 근거한 요청이 있는 경우는 예외로 합니다.</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">5. 정보주체의 권리 및 행사 방법</h2>
              <p>이용자는 언제든지 본인의 개인정보 열람, 정정, 삭제 및 처리정지를 요청할 수 있으며, 아래 개인정보 보호책임자에게 연락하시면 지체 없이 조치하겠습니다.</p>
            </section>

            <section className="space-y-2 bg-neutral-50 border border-neutral-200/80 rounded-xl p-5">
              <h2 className="text-base font-bold text-neutral-900">6. 개인정보 보호책임자 및 문의처</h2>
              <ul className="space-y-1 text-sm text-neutral-600">
                <li><strong>상호</strong>: (주)보라로지스</li>
                <li><strong>주소</strong>: 전남광주통합특별시 광양시 항만8로 18-35</li>
                <li><strong>전화</strong>: 061-795-9951~3</li>
                <li><strong>이메일</strong>: bora9954@boralogis.com</li>
              </ul>
            </section>
          </div>
        ) : (
          <div className="space-y-8 text-sm md:text-base text-neutral-700 leading-relaxed">
            <p>
              Bora Logistics Co., Ltd. (&ldquo;the Company&rdquo;) establishes and discloses this Privacy Policy in accordance with applicable personal information protection laws to protect users&apos; personal information and handle related inquiries promptly.
            </p>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">1. Purpose of Collection and Use</h2>
              <p>The Company collects and uses personal information solely to process inquiries submitted via the website (Logistics Inquiry and Trade Inquiry), provide quotations, and respond to client requests.</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">2. Personal Information Collected</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Required</strong>: Name &amp; Position, Email Address</li>
                <li><strong>Optional</strong>: Company Name, Contact Number, Inquiry Details</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">3. Retention and Use Period</h2>
              <p>Collected personal information is retained until the inquiry is resolved and destroyed without delay within 1 year after achieving the purpose, or immediately upon the user&apos;s deletion request, unless retention is required by applicable laws.</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">4. Provision to Third Parties</h2>
              <p>The Company does not provide personal information to external third parties without the user&apos;s prior consent, except where required by law.</p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-neutral-900">5. Rights of Data Subjects</h2>
              <p>Users may request access, correction, deletion, or suspension of processing of their personal information at any time by contacting our Privacy Officer below.</p>
            </section>

            <section className="space-y-2 bg-neutral-50 border border-neutral-200/80 rounded-xl p-5">
              <h2 className="text-base font-bold text-neutral-900">6. Privacy Contact</h2>
              <ul className="space-y-1 text-sm text-neutral-600">
                <li><strong>Company</strong>: Bora Logistics Co., Ltd.</li>
                <li><strong>Address</strong>: 18-35, Hangman 8-ro, Gwangyang-si, Jeonnam-Gwangju, Republic of Korea 57772</li>
                <li><strong>Tel</strong>: (+82)61-795-9951~3</li>
                <li><strong>Email</strong>: bora9954@boralogis.com</li>
              </ul>
            </section>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
