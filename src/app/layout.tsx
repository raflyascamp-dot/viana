import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
