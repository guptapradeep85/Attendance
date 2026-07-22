import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const bodyFont = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const monoFont = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "AKGEC Faculty Attendance Manager",
    template: "%s · AKGEC Attendance",
  },
  description:
    "Secure faculty attendance management for the Department of Computer Science and Engineering at AKGEC.",
  applicationName: "AKGEC Attendance",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    title: "AKGEC Faculty Attendance Manager",
    description:
      "Secure multi-faculty attendance, reporting, follow-ups, and institutional Excel exports.",
    images: [
      {
        url: "/og-attendance.png",
        width: 1734,
        height: 907,
        alt: "Abstract secure cloud attendance and reporting illustration",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AKGEC Faculty Attendance Manager",
    description:
      "Secure multi-faculty attendance, reporting, follow-ups, and institutional Excel exports.",
    images: ["/og-attendance.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AKGEC Attendance",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#102a4c",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${bodyFont.variable} ${monoFont.variable}`}>
        <a
          href="#main-content"
          className="fixed top-3 left-3 z-[100] -translate-y-24 rounded-lg bg-white px-4 py-2 font-semibold text-slate-900 shadow-lg transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
        <Toaster position="top-right" richColors closeButton />
        <PwaRegister />
      </body>
    </html>
  );
}
