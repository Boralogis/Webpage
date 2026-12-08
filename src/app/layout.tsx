import type { Metadata } from "next";
import { Inter, Playfair_Display, Montserrat } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";
import ContentOverrideLayer from "@/components/ContentOverrideLayer";
import { getCachedContent } from "@/lib/content";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
});

const montserrat = Montserrat({
  variable: "--font-title",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://boralogis.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "BORA | 물류로 무역을 잇다",
    template: "%s | BORA",
  },
  description:
    "광양항 자유무역지역 기반 종합물류·보세창고·내륙운송·물류기기 제조·글로벌 무역 전문 기업, 보라(BORA)입니다.",
  keywords: [
    "보라로지스",
    "BORA",
    "Bora Logistics",
    "광양항 물류",
    "자유무역지역",
    "보세창고",
    "3PL",
    "보라트랜스",
    "보라로지텍",
    "어센틱코리아",
    "RE&UP",
  ],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    alternateLocale: "en_US",
    url: SITE_URL,
    siteName: "BORA",
    title: "BORA | 물류로 무역을 잇다",
    description:
      "광양항 자유무역지역 기반 종합물류·보세창고·내륙운송·물류기기 제조·글로벌 무역 전문 기업, 보라(BORA)입니다.",
    images: [
      {
        url: "/assets/images/active/company_bora_logis_v2.jpg",
        width: 1200,
        height: 630,
        alt: "BORA Logistics Center",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BORA | 물류로 무역을 잇다",
    description:
      "광양항 자유무역지역 기반 종합물류·보세창고·내륙운송·물류기기 제조·글로벌 무역 전문 기업, 보라(BORA)입니다.",
    images: ["/assets/images/active/company_bora_logis_v2.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { overrides, banner } = await getCachedContent();

  return (
    <html lang="ko" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${playfair.variable} ${montserrat.variable} antialiased`}
      >
        <LanguageProvider>
          {children}
          <ContentOverrideLayer
            initialOverrides={overrides}
            initialBanner={banner}
          />
        </LanguageProvider>
      </body>
    </html>
  );
}
