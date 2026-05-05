import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Controle de Presença",
  description: "MVP de presença com QR Code dinâmico para eventos acadêmicos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
