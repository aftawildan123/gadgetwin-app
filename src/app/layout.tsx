import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans, Manrope } from "next/font/google";
import "./globals.css";
import { GadgetWinProvider } from "@/context/GadgetWinContext";
import { AppShell } from "@/components/AppShell";
import { Providers } from "@/components/Providers";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
  display: "swap",
});

const instrument = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F4F5" },
    { media: "(prefers-color-scheme: dark)", color: "#111312" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('gw_theme');var m=s==='light'||s==='dark'||s==='system'?s:'system';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var t=d?'dark':'light';var el=document.documentElement;el.setAttribute('data-theme',t);if(d){el.classList.add('dark');}else{el.classList.remove('dark');}var meta=document.querySelector('meta[name="theme-color"]');if(!meta){meta=document.createElement('meta');meta.name='theme-color';document.head.appendChild(meta);}meta.setAttribute('content',d?'#111312':'#F6F4F5');}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${bricolage.variable} ${instrument.variable} ${manrope.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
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
