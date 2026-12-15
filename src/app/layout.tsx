import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, JetBrains_Mono, Manrope, Sora, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { PWARegister } from "@/components/pwa/pwa-register";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const hankenGrotesk = Hanken_Grotesk({ variable: "--font-hanken-grotesk", subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

const TITLE = "Zytrixtoken | Digital Wallet and Token Credit";
const DESCRIPTION = "Zytrixtoken is a mobile-first token wallet workspace: choose a package, submit your payment proof, track every request and reach support in one place.";

export const metadata: Metadata = {
  metadataBase: new URL("https://zytrixtoken.vercel.app"),
  title: {
    default: TITLE,
    template: "%s | Zytrixtoken",
  },
  description: DESCRIPTION,
  applicationName: "Zytrixtoken",
  manifest: "/manifest.webmanifest",
  keywords: ["Zytrixtoken", "token wallet", "wallet credit", "deposit requests", "mobile wallet"],
  authors: [{ name: "Zytrixtoken" }],
  openGraph: {
    type: "website",
    siteName: "Zytrixtoken",
    title: TITLE,
    description: "A mobile-first token wallet with clear request history and built-in support.",
    url: "https://zytrixtoken.vercel.app",
    images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: "Zytrixtoken" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: "A mobile-first token wallet with clear request history and built-in support.",
    images: ["/og-image.svg"],
  },
  icons: {
    icon: [{ url: "/icons/icon-192.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#F5B800",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${manrope.variable} ${sora.variable} ${spaceGrotesk.variable} ${hankenGrotesk.variable} ${jetbrainsMono.variable} h-full`}>
      <head>
        {/* Applies the saved theme (light unless the visitor chose dark) before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.classList.toggle('dark',localStorage.getItem('zt-theme')==='dark')}catch(e){}" }} />
      </head>
      <body className="min-h-full bg-background text-text antialiased">
        <ThemeProvider>
          {children}
          <PWARegister />
        </ThemeProvider>
      </body>
    </html>
  );
}
