import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

const title = `${SITE_NAME}: practice English and interviews out loud`;

// Icons and the share image come from the files next to this one. Vercel supplies
// the site's address for them. On any other host, set `metadataBase` here.
export const metadata: Metadata = {
  title,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title: SITE_NAME },
  // Stops phones turning numbers in a report into call links.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#1c77c3" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
