import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Fit Tracker",
  description: "Peso corporal y entrenamiento, en un solo sitio.",
};

export const viewport: Viewport = {
  themeColor: "#F5F5F7",
  // La barra inferior tiene que convivir con el indicador de inicio del iPhone
  // sin quedar tapada (ROADMAP Fase 2). Se prepara desde ya: rehacer el layout
  // después sale más caro que hacerlo bien ahora.
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${inter.variable} h-full antialiased`}>
      <body className="font-sans min-h-full flex flex-col">{children}</body>
    </html>
  );
}
