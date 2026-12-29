import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  title: "MOB'YAUH - Mobilidade e Entregas",
  description: "Plataforma brasileira de mobilidade urbana, corridas de moto, carro e entregas.",
  icons: {
    icon: "/icons/mobyauh.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased min-h-screen bg-[#F5F6F8] text-[#111827]">
        {children}
      </body>
    </html>
  );
}
