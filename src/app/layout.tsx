import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "@/styles/globals.css";
import { SessionProvider } from "next-auth/react";
import { auth } from "@/lib/auth";
import { FloatingActionButton } from "@/components/layout/FloatingActionButton";
import { Navbar } from "@/components/layout/Navbar";
import { Toaster } from "@/components/ui/Toaster";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });

export const metadata: Metadata = {
  title: { default: "DWELLZER — Premium Property, Travel & Marketplace", template: "%s | DWELLZER" },
  description: "Nigeria's premier platform for real estate, hotels, shortlets, marketplace auctions, and legal services.",
  keywords: ["real estate Nigeria", "shortlets Lagos", "property auction", "legal directory", "escrow platform"],
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: "DWELLZER",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="min-h-screen bg-navy antialiased">
        <SessionProvider session={session}>
          <Toaster>
            <Navbar session={session} />
            <main className="min-h-[calc(100vh-64px)]">{children}</main>
            <FloatingActionButton session={session} />
          </Toaster>
        </SessionProvider>
      </body>
    </html>
  );
}
