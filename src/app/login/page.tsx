"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ShieldCheck,
  Activity,
  ClipboardCheck,
  Receipt,
  Package,
  Lock,
  Mail,
  CheckCircle2,
} from "lucide-react";
import { BrandMark, inputClass, labelClass } from "@/components/ui/Primitives";
import type { AppRole } from "@/lib/permissions";

const DEMO_PROFILES: Array<{
  role: AppRole;
  title: string;
  subtitle: string;
  email: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: "ADMIN",
    title: "Administrateur 360°",
    subtitle: "Vision globale finances, flux, stocks & équipe",
    email: "admin@gracehealth.cm",
    icon: ShieldCheck,
  },
  {
    role: "RECEPTION",
    title: "Accueil & Carnets",
    subtitle: "Enregistrement patients & file d'attente",
    email: "accueil@gracehealth.cm",
    icon: ClipboardCheck,
  },
  {
    role: "SPECIALIST",
    title: "Spécialiste Machine",
    subtitle: "Bilan corporel machine & prescriptions Shineway",
    email: "specialiste@gracehealth.cm",
    icon: Activity,
  },
  {
    role: "CASHIER",
    title: "Caisse & Facturation",
    subtitle: "Encaissements, reçus/factures & crédits",
    email: "caisse@gracehealth.cm",
    icon: Receipt,
  },
  {
    role: "STOCK_MANAGER",
    title: "Stocks Shineway",
    subtitle: "Catalogue Shinny, livraisons & inventaire",
    email: "stock@gracehealth.cm",
    icon: Package,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@gracehealth.cm");
  const [password, setPassword] = useState("Grace2026!");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<AppRole | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Connexion impossible.");
        return;
      }
      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Erreur de communication avec le serveur.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (role: AppRole) => {
    setError("");
    setDemoLoading(role);
    try {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible d'ouvrir ce profil démo.");
        return;
      }
      router.push(data.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Erreur de communication avec le serveur.");
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#f5f7f6]">
      {/* Colonne gauche — Identité architecturale Grace Health Douala */}
      <div className="lg:col-span-5 xl:col-span-5 relative overflow-hidden bg-[#072e22] text-white p-8 sm:p-12 flex flex-col justify-between">
        {/* Décor géométrique subtil */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #10b981 0%, transparent 45%), radial-gradient(circle at 85% 80%, #0ea5e9 0%, transparent 40%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3.5">
            <BrandMark size={42} inverted />
            <div>
              <p className="text-lg font-extrabold tracking-tight">Grace Health</p>
              <p className="text-xs text-emerald-200/80">
                Douala, Cameroun · Partenaire Shineway (Shinny)
              </p>
            </div>
          </div>

          <div className="mt-12 sm:mt-16">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold tracking-wider uppercase text-emerald-200">
              Système Clinique Intégré 360°
            </span>
            <h1 className="mt-5 text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.12]">
              De l&apos;accueil à la sortie, chaque soin sous maîtrise totale.
            </h1>
            <p className="mt-4 text-sm text-emerald-100/80 leading-relaxed max-w-md">
              Pilotage unifié des carnets de santé, bilans corporels machine,
              prescriptions Shineway, encaissements, paiements différés et
              traçabilité des stocks en temps réel.
            </p>
          </div>

          <div className="mt-10 space-y-3.5">
            {[
              "Parcours patient fluide en temps réel (Consultation & Achat direct)",
              "Comparatif intelligent Médicaments Prescrits vs Achetés",
              "Gestion rigoureuse des crédits clients & recouvrements",
              "Facturation double format : Ticket 80 mm et Facture A4",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-xs text-emerald-50/90">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 pt-10 mt-10 border-t border-white/10 flex items-center justify-between text-[11px] text-emerald-200/70">
          <span>Grace Health Douala — Bonapriso</span>
          <span className="font-mono">XAF · FCFA</span>
        </div>
      </div>

      {/* Colonne droite — Authentification & Accès rapide par rôle */}
      <div className="lg:col-span-7 xl:col-span-7 flex items-center justify-center p-6 sm:p-10 lg:p-14 clinical-grid-bg">
        <div className="w-full max-w-xl space-y-6">
          <div className="bg-white rounded-3xl border border-[#dde6e2] shadow-xl shadow-emerald-950/[0.04] p-7 sm:p-9">
            <div className="mb-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0f6b4e]">
                Espace Personnel Sécurisé
              </p>
              <h2 className="text-2xl font-bold text-[#0b1815] tracking-tight mt-1">
                Connexion au centre Grace Health
              </h2>
              <p className="text-xs text-[#647a73] mt-1">
                Connectez-vous avec votre compte professionnel ou utilisez la
                bascule rapide ci-dessous pour explorer chaque poste de travail.
              </p>
            </div>

            {error && (
              <div className="mb-5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="email">
                  Adresse e-mail professionnelle
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#7e938c] absolute left-3.5 top-3" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`${inputClass} pl-10`}
                    placeholder="nom@gracehealth.cm"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="password">
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#7e938c] absolute left-3.5 top-3" />
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pl-10`}
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#0b4f3a] hover:bg-[#093e2e] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm shadow-emerald-950/15 transition-all cursor-pointer disabled:opacity-60"
              >
                <span>
                  {loading ? "Authentification en cours..." : "Accéder à mon espace"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Accès rapide mode démo */}
            <div className="mt-7 pt-6 border-t border-[#e8efec]">
              <div className="flex items-center justify-between mb-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#5c726b]">
                  Accès Rapide par Poste (Mode Démo)
                </p>
                <span className="text-[11px] font-mono text-[#7c9089]">
                  Mdp : Grace2026!
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                {DEMO_PROFILES.map((profile) => {
                  const Icon = profile.icon;
                  const isBusy = demoLoading === profile.role;
                  return (
                    <button
                      key={profile.role}
                      type="button"
                      onClick={() => handleQuickDemo(profile.role)}
                      disabled={demoLoading !== null}
                      className="group flex items-start gap-3 p-3 rounded-xl border border-[#e2e9e6] hover:border-[#0f6b4e] hover:bg-[#f4faf7] text-left transition-all cursor-pointer disabled:opacity-50"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#eff4f2] group-hover:bg-[#0b4f3a] group-hover:text-white text-[#0b4f3a] flex items-center justify-center shrink-0 transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0b1815] truncate">
                          {isBusy ? "Ouverture..." : profile.title}
                        </p>
                        <p className="text-[11px] text-[#647a73] line-clamp-1 mt-0.5">
                          {profile.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
