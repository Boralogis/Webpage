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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.boralogis.com";

const SITE_TITLE = "BORA | 물류와 무역으로 세상을 잇다";
const SITE_DESCRIPTION =
  "광양항 자유무역지역을 거점으로 국제물류·보세창고·내륙운송·제조물류·종합무역·재생에너지 사업을 아우르는 보라(BORA)입니다.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | BORA",
  },
  description: SITE_DESCRIPTION,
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
    "리앤업",
    "RE&UP",
  ],
  openGraph: {
    type: "website",
    locale: "ko_KR",
    alternateLocale: "en_US",
    url: SITE_URL,
    siteName: "BORA",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/assets/images/active/og_main.png",
        width: 1200,
        height: 630,
        alt: SITE_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/assets/images/active/og_main.png"],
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
