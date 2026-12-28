import type { Metadata, Viewport } from "next";
import "./globals.css";
import { GadgetWinProvider } from "@/context/GadgetWinContext";
import { AppShell } from "@/components/AppShell";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "GadgetWin — Manajemen Stok & Kas HP Bekas",
  description:
    "Aplikasi manajemen stok HP bekas, Buku Kas & laporan keuangan, bingkai foto otomatis, dan auto-post Instagram/Facebook.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "GadgetWin",
  },
};

export const viewport: Viewport = {
  themeColor: "#D92D20",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
        />
      </head>
      <body suppressHydrationWarning>
        <Providers>
          <GadgetWinProvider>
            <AppShell>{children}</AppShell>
          </GadgetWinProvider>
        </Providers>
      </body>
    </html>
  );
}
