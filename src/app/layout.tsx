import type { Metadata } from "next";
import { Barlow_Condensed, Manrope } from "next/font/google";
import AtmosphericBackground from "@/components/AtmosphericBackground";
import { ComplexProvider } from "@/lib/complex";
import "./globals.css";

const display = Barlow_Condensed({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const body = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Rookie Ball Competition Tracker",
  description:
    "Player-facing weekly hitting competition leaderboard — Damage, Decisions, Launch Quality, Bat to Ball.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="relative min-h-full flex flex-col font-sans">
        <ComplexProvider>
          <AtmosphericBackground />
          <div className="relative z-10 flex min-h-full flex-1 flex-col">
            {children}
          </div>
        </ComplexProvider>
      </body>
    </html>
  );
}
