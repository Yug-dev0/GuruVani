import type { Metadata } from "next";
import {
  Newsreader,
  Noto_Sans_Devanagari,
  Noto_Serif_Devanagari,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { GuruProvider } from "@/context/GuruContext";
import { AppShell } from "@/components/AppShell";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const notoSerifDevanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sanskrit-serif",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GuruVani (गुरुवाणी) — Personal Sanskrit Teaching AI",
  description:
    "Personal Sanskrit Acharya for chapter photo/PDF explanations, Hindi & English summaries, regular lessons, live verbal practice, tests, camera homework checking, and study tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${newsreader.variable} ${notoSerifDevanagari.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen antialiased">
        <GuruProvider>
          <AppShell>{children}</AppShell>
        </GuruProvider>
      </body>
    </html>
  );
}
