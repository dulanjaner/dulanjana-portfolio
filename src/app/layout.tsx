import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://dulanjaner.vercel.app/"),
  title: "Dulanjana Kumarasinghe - Portfolio",
  description:
    "Portfolio of Dulanjana Kumarasinghe - Information Technology Undergraduate, Developer, and Technology Enthusiast.",
  openGraph: {
    type: "website",
    siteName: "Dulanjana Kumarasinghe - Portfolio",
    title: "Dulanjana Kumarasinghe - Portfolio",
    description:
      "Portfolio of Dulanjana Kumarasinghe - Information Technology Undergraduate, Developer, and Technology Enthusiast.",
  },
  twitter: {
    card: "summary",
    title: "Dulanjana Kumarasinghe - Portfolio",
    description:
      "Portfolio of Dulanjana Kumarasinghe - Information Technology Undergraduate, Developer, and Technology Enthusiast.",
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
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
