import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { APP_NAME, TAGLINE } from "@/lib/brand";
import "./globals.css";

const font = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font" });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: TAGLINE,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#e9eef6" }, { media: "(prefers-color-scheme: dark)", color: "#0d1526" }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={font.variable}><body>{children}</body></html>;
}
