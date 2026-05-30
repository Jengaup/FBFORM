import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FBFORM - Matrícula Digital",
  description: "Sistema de digitalización de paquetes de matrícula escolar",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="h-full">
      <body className="min-h-full antialiased bg-gray-50 text-gray-900">{children}</body>
    </html>
  );
}
