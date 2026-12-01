import type { Metadata, Viewport } from "next";
import { PwaRegister } from "./pwa-register";
import { clientConfig } from "@/config/client.config";
import "./globals.css";

export const metadata: Metadata = {
  title: clientConfig.appTitle,
  description: clientConfig.appDescription,
  manifest: "/manifest.webmanifest",
  applicationName: clientConfig.appName,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: clientConfig.appName,
  },
  icons: {
    shortcut: [{ url: "/icons/white-icon-192.png", sizes: "192x192", type: "image/png" }],
    icon: [
      { url: "/icons/white-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/white-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/white-apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
    "apple-mobile-web-app-title": clientConfig.appName,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#fff7fa",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
