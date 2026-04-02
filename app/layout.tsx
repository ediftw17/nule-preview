import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { CustomCursor } from "@/components/ui/custom-cursor";
import { SparkEffect } from "@/components/ui/spark-effect";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Free Website Preview — Nule & Co.",
  description:
    "Paste your Google Business listing and see your new website in 60 seconds. No payment required.",
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-icon.png",
  },
  openGraph: {
    title: "Free Website Preview — Nule & Co.",
    description:
      "Paste your Google Business listing and see your new website in 60 seconds. No payment required.",
    type: "website",
    siteName: "Nule & Co.",
  },
  metadataBase: new URL("https://nule.io"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geist.variable}`}>
      <body style={{ cursor: "none" }}>
        <SparkEffect
          amount={3000}
          speed={0.03}
          lifetime={300}
          direction={{ x: -0.3, y: 0.8 }}
          size={[2, 2]}
          maxopacity={0.5}
          color="180, 180, 180"
          randColor={false}
          acceleration={[3, 15]}
        />
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}
