import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="fr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-[#f5f7f6] text-[#0b1815] min-h-screen">
        {children}
      </body>
    </html>
  );
}
