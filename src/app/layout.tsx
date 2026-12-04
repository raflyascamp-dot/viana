import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// One typeface for the whole app. Self-hosted by next/font and exposed as
// --font-inter so CSS (and canvas text, via canvasFont) can use it.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VIANA EnergyTwin · Prototipe Dashboard 3D Digital Twin",
  description:
    "Prototipe VIANA EnergyTwin: pemantauan okupansi ruangan dari CCTV (VIANA) dan kendali AC otomatis dalam dashboard 3D Digital Twin. Data simulasi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
