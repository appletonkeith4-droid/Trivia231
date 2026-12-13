import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Mono font with a slashed zero, used for scores and timers (#7)
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

// Set NEXT_PUBLIC_SITE_URL to your real address once you deploy (#2)
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const title = "Lib3via: How well do you know Liberia?";
const description =
  "A Liberian trivia game for Liberians at home and in the diaspora. Pick a category, answer questions about Liberia, earn points and play a new Daily Challenge every day.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: "%s | Lib3via" },
  description,
  applicationName: "Lib3via",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Lib3via",
    title,
    description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#071426",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jetbrainsMono.variable} antialiased`}>
      <body className="flex flex-col">{children}</body>
    </html>
  );
}
