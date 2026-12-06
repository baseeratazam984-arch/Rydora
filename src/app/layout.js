import { Manrope, Sora } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { PwaProvider } from "@/components/providers/PwaProvider";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "RYDORA — Your city. Your price. Your ride.",
    template: "%s · RYDORA",
  },
  description:
    "RYDORA is a premium ride-hailing marketplace where passengers and drivers agree on the fare. Live negotiation, verified drivers, transparent 10% commission and driver wallets.",
  applicationName: "RYDORA",
  keywords: ["ride hailing", "ride booking", "fare negotiation", "taxi", "RYDORA", "Pakistan"],
  authors: [{ name: "RYDORA" }],
  creator: "RYDORA",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "RYDORA",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/favicon.ico"],
  },
  openGraph: {
    title: "RYDORA — Your city. Your price. Your ride.",
    description:
      "Book a ride at a fare you choose. Verified drivers, live tracking, transparent commission and instant driver payouts.",
    url: APP_URL,
    siteName: "RYDORA",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "RYDORA" }],
    locale: "en_PK",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "RYDORA — Your city. Your price. Your ride.",
    description: "Live fare negotiation between passengers and verified drivers.",
    images: ["/icons/icon-512.png"],
  },
  robots: { index: true, follow: true },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#164e63",
  colorScheme: "light",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${manrope.variable} ${sora.variable}`}>
      <body className="min-h-dvh bg-ink text-strong antialiased">
        <PwaProvider>
          <ToastProvider>{children}</ToastProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
