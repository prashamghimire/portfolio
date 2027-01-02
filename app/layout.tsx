import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import GoogleAnalytics from "@/components/GoogleAnalytics";

import PersonSchema from "@/components/seo/PersonSchema";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Prasham Ghimire | Official Website",
    template: "%s | Prasham Ghimire",
  },

  description:
    "Official website of Prasham Ghimire featuring academic journey, leadership, writings, projects, notices and personal archive.",

  keywords: [
    "Prasham Ghimire",
    "Prasham Ghimire Nepal",
    "Official Website of Prasham Ghimire",
    "Portfolio",
    "Student",
    "Leadership",
    "Nepal",
    "BBM",
    "Writer",
    "Management",
  ],

  authors: [
    {
      name: "Prasham Ghimire",
    },
  ],

  creator: "Prasham Ghimire",

  metadataBase: new URL(
    "https://prashamghimire.com.np"
  ),

  alternates: {
    canonical: "/",
  },

  openGraph: {
  title: "Prasham Ghimire | Official Website",
  description:
    "Official website of Prasham Ghimire featuring academic journey, writings, projects and personal archive.",
  url: "https://prashamghimire.com.np",
  siteName: "Prasham Ghimire",
  locale: "en_US",
  type: "website",

  images: [
    {
      url: "/og-image.png",
      width: 1200,
      height: 630,
      alt: "Prasham Ghimire | Official Website",
    },
  ],
},

  twitter: {
  card: "summary_large_image",
  title: "Prasham Ghimire | Official Website",
  description:
    "Official website of Prasham Ghimire featuring academic journey, writings and projects.",

  images: ["/og-image.png"],
},

};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+Devanagari:ital,wght@0,400;0,600;0,700;1,400;1,700&family=Lora:ital,wght@0,400;0,700;1,400&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Source+Serif+4:ital,wght@0,400;0,700;1,400&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Inter:wght@400;600;700&family=Roboto:ital,wght@0,400;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <PersonSchema />
        <GoogleAnalytics />
        {children}
      </body>
    </html>
  );
}