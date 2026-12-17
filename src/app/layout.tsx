import type { Metadata } from "next";
import { Andika } from "next/font/google";
import "./globals.css";

// Andika is drawn for people learning to read, and covers phonetic symbols.
const andika = Andika({
  variable: "--font-andika",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Conversella",
  description: "Practice English, interviews and US pronunciation out loud.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${andika.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
