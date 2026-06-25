import type { Metadata } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display" });
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Royal Barber Salon | Premium Barbershop, Trinidad",
  description:
    "Book your next cut at Royal Barber Salon — a premium, modern barbershop experience. Real-time booking, loyalty rewards, and a queue you can track from your phone.",
  openGraph: {
    title: "Royal Barber Salon",
    description: "A premium, modern barbershop experience.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="font-body bg-brand-black text-white min-h-screen">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
