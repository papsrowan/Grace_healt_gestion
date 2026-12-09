import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Grace Health 360° — Système de Gestion Clinique | Douala",
  description:
    "Plateforme complète de gestion du centre de santé Grace Health (Douala) en partenariat avec Shineway (Shinny) : accueil, carnets, bilan machine, prescriptions, caisse, paiements différés et stocks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${plusJakartaSans.variable} ${jetBrainsMono.variable}`}>
      <body className="font-sans antialiased bg-[#f5f7f6] text-[#0b1815] min-h-screen">
        {children}
      </body>
    </html>
  );
}
