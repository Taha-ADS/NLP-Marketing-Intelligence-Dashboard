import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "NLP Marketing Intelligence Dashboard",
  description: "Zero-shot text classification and TF-IDF keyword extraction for marketing data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased font-sans bg-[#070b14] text-white">
        {children}
      </body>
    </html>
  );
}
