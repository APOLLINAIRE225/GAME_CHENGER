import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Sora } from "next/font/google";
import AuthBootstrap from "@/components/AuthBootstrap";
import InstallAppPrompt from "@/components/InstallAppPrompt";
import LiveNotifications from "@/components/LiveNotifications";
import Navbar from "@/components/Navbar";
import SwRegister from "@/components/SwRegister";
import "./globals.css";

const hankenGrotesk = Hanken_Grotesk({
  variable: "--font-hanken-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GAME CHANGER",
  description: "Compete. Deposit. Win.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GAME CHANGER",
  },
};

export const viewport: Viewport = {
  themeColor: "#3B82F6",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${hankenGrotesk.variable} ${sora.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full flex flex-col">
        <SwRegister />
        <AuthBootstrap />
        <LiveNotifications />
        <Navbar />
        <InstallAppPrompt />
        {children}
      </body>
    </html>
  );
}
