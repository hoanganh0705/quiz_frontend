import { QueryProvider, ThemeProvider, ToastProvider } from "@/providers";

import { LayoutShell } from "@/components/shell";

import { bricolageGrotesque, dmMono } from "@/shared/config/fonts";
import { siteConfig } from "@/shared/lib/seo";

import type { Metadata, Viewport } from "next";
import type React from "react";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — Play, Share, Earn!`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#08c8f0" },
    { media: "(prefers-color-scheme: dark)", color: "#0f091b" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolageGrotesque.variable} ${dmMono.variable}`}
    >
      <body className={`${bricolageGrotesque.className} font-sans antialiased`}>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <ToastProvider>
              <LayoutShell>{children}</LayoutShell>
            </ToastProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
