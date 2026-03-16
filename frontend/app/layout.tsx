import type { Metadata } from "next";
import Image from "next/image";
import "./globals.css";

export const metadata: Metadata = {
  title: "BITWORTH — Bitcoin Credit Scoring",
  description:
    "The first Bitcoin-native credit system. Read your Bitcoin history, score your creditworthiness, mint your identity — all on Stacks.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "BITWORTH — Bitcoin Credit Scoring",
    description: "Bitcoin-native credit scoring powered by Stacks",
    siteName: "BITWORTH",
    images: [{ url: "/logo-512.png", width: 512, height: 512 }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-950 text-white antialiased">
        <nav className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2">
              <Image
                src="/logo.png"
                alt="BITWORTH"
                width={36}
                height={36}
                className="rounded-lg"
              />
              <span className="text-orange-400 font-black text-xl tracking-tight">
                BITWORTH
              </span>
              <span className="text-gray-500 text-xs font-mono hidden sm:block">
                Bitcoin Credit Protocol
              </span>
            </a>
            <div className="flex items-center gap-6">
              <a
                href="/score"
                className="text-gray-400 hover:text-white text-sm transition-colors"
              >
                My Score
              </a>
              <a
                href="/leaderboard"
                className="text-gray-400 hover:text-white text-sm transition-colors"
              >
                Leaderboard
              </a>
              <a
                href="/borrow"
                className="text-gray-400 hover:text-white text-sm transition-colors"
              >
                Borrow
              </a>
              <a
                href="/score"
                className="bg-orange-500 hover:bg-orange-400 text-black font-bold text-sm px-4 py-2 rounded-lg transition-colors"
              >
                Get Score
              </a>
            </div>
          </div>
        </nav>
        <main>{children}</main>
        <footer className="border-t border-gray-800 mt-20 py-8 text-center text-gray-600 text-sm">
          <p>
            BITWORTH — Built for Stacks BUIDL Battle #2 — Powered by Bitcoin L1
            state reading
          </p>
        </footer>
      </body>
    </html>
  );
}
