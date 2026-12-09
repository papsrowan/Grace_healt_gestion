"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Building2,
  UserPlus,
  Save,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import {
  Card,
  PageHeader,
  Button,
  Modal,
  StatusPill,
  inputClass,
  textareaClass,
  labelClass,
} from "@/components/ui/Primitives";
import { ROLE_META, type AppRole } from "@/lib/permissions";

interface StaffUser {
  id: string;
  fullName: string;
  email: string;
  role: AppRole;
  specialty: string | null;
  phone: string | null;
  isActive: boolean;
}

export default function ParametresPage() {
  const [settings, setSettings] = useState({
    clinicName: "Grace Health",
    partnerName: "Shineway (Shinny)",
    tagline: "Centre de Santé & Bien-être Holistique — Douala",
    city: "Douala, Cameroun",
    address: "",
    phone: "",
    email: "",
    taxId: "",
    defaultCarnetPrice: 2000,
    invoiceFooter: "",
  });
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  // Modale nouvel utilisateur
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "RECEPTION" as AppRole,
    specialty: "",
    phone: "",
  });
  const [userError, setUserError] = useState("");
  const [creatingUser, setCreatingUser] = useState(false);

  const load = useCallback(async () => {
    const [sRes, uRes] = await Promise.all([
      fetch("/api/settings", { cache: "no-store" }),
      fetch("/api/users", { cache: "no-store" }),
    ]);
    if (sRes.ok) {
      const sData = await sRes.json();
      if (sData.settings) setSettings(sData.settings);
    }
    if (uRes.ok) {
      const uData = await uRes.json();
      setUsers(uData.users || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSavedBanner(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSavedBanner(true);
        setTimeout(() => setSavedBanner(false), 4000);
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setUserError("");
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      });
      const data = await res.json();
      if (!res.ok) {
        setUserError(data.error || "Impossible de créer le compte.");
        return;
      }
      setUserModalOpen(false);
      setNewUser({
        fullName: "",
        email: "",
        password: "",
        role: "RECEPTION",
        specialty: "",
        phone: "",
      });
      await load();
    } finally {
      setCreatingUser(false);
    }
  };

  const toggleActive = async (u: StaffUser) => {
    await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    await load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration & Gouvernance"
        title="Paramètres Grace Health & Équipe"
        description="Configurez les informations officielles de la clinique pour vos factures, le tarif du carnet de consultation et les accès du personnel."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Identité Clinique */}
        <Card className="xl:col-span-6 p-6">
          <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-[#e8efec]">
            <Building2 className="w-4 h-4 text-[#0b4f3a]" />
            <h2 className="text-sm font-bold text-[#0b1815]">
              Identité du Centre & Tarification Carnet
            </h2>
          </div>

          {savedBanner && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Paramètres de la clinique mis à jour avec succès.
            </div>
          )}

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Nom du centre</label>
                <input
                  value={settings.clinicName}
                  onChange={(e) =>
                    setSettings({ ...settings, clinicName: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Partenaire Médicaments</label>
                <input
                  value={settings.partnerName}
                  onChange={(e) =>
                    setSettings({ ...settings, partnerName: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Slogan / Sous-titre officiel</label>
              <input
                value={settings.tagline}
                onChange={(e) =>
                  setSettings({ ...settings, tagline: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Adresse (Douala)</label>
                <input
                  value={settings.address}
                  onChange={(e) =>
                    setSettings({ ...settings, address: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Téléphone officiel</label>
                <input
                  value={settings.phone}
                  onChange={(e) =>
                    setSettings({ ...settings, phone: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>E-mail clinique</label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>NIU / Identifiant Fiscal</label>
                <input
                  value={settings.taxId}
                  onChange={(e) =>
                    setSettings({ ...settings, taxId: e.target.value })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Prix par défaut du Carnet de consultation (FCFA)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={settings.defaultCarnetPrice}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    defaultCarnetPrice: Number(e.target.value) || 0,
                  })
                }
                className={`${inputClass} font-mono font-bold`}
              />
            </div>

            <div>
              <label className={labelClass}>
                Mention légale en pied de facture
              </label>
              <textarea
                rows={3}
                value={settings.invoiceFooter}
                onChange={(e) =>
                  setSettings({ ...settings, invoiceFooter: e.target.value })
                }
                className={textareaClass}
              />
            </div>

            <Button type="submit" disabled={savingSettings}>
              <Save className="w-4 h-4" />
              {savingSettings
                ? "Enregistrement..."
                : "Enregistrer la configuration"}
            </Button>
          </form>
        </Card>

        {/* Équipe & Rôles */}
        <Card className="xl:col-span-6 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e8efec] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#0b4f3a]" />
              <div>
                <h2 className="text-sm font-bold text-[#0b1815]">
                  Personnel & Comptes d&apos;Accès
                </h2>
                <p className="text-xs text-[#647a73]">
                  {users.length} utilisateur(s) configuré(s)
                </p>
              </div>
            </div>
            <Button size="sm" onClick={() => setUserModalOpen(true)}>
              <UserPlus className="w-3.5 h-3.5" />
              Ajouter
            </Button>
          </div>

          <div className="divide-y divide-[#eef3f1]">
            {users.map((u) => {
              const meta = ROLE_META[u.role];
              return (
                <div
                  key={u.id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#f9fbfa]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-bold text-[#0b1815]">
                        {u.fullName}
                      </p>
                      <StatusPill
                        label={meta?.shortLabel || u.role}
                        className={meta?.accentClass}
                      />
                    </div>
                    <p className="text-[11px] text-[#647a73] mt-0.5 truncate">
                      {u.email}
                      {u.specialty ? ` · ${u.specialty}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleActive(u)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                      u.isActive
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                        : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700"
                    }`}
                  >
                    {u.isActive ? "Actif" : "Désactivé"}
                  </button>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Créer un compte personnel"
        subtitle="Attribuez un rôle dédié au membre de l'équipe Grace Health."
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          {userError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {userError}
            </div>
          )}
          <div>
            <label className={labelClass}>Nom complet *</label>
            <input
              required
              value={newUser.fullName}
              onChange={(e) =>
                setNewUser({ ...newUser, fullName: e.target.value })
              }
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>E-mail *</label>
              <input
                type="email"
                required
                value={newUser.email}
                onChange={(e) =>
                  setNewUser({ ...newUser, email: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Mot de passe *</label>
              <input
                type="password"
                required
                minLength={6}
                value={newUser.password}
                onChange={(e) =>
                  setNewUser({ ...newUser, password: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Rôle</label>
              <select
                value={newUser.role}
                onChange={(e) =>
                  setNewUser({ ...newUser, role: e.target.value as AppRole })
                }
                className={inputClass}
              >
                <option value="ADMIN">Administrateur 360°</option>
                <option value="RECEPTION">Accueil & Carnets</option>
                <option value="SPECIALIST">Spécialiste Machine</option>
                <option value="CASHIER">Caisse & Facturation</option>
                <option value="STOCK_MANAGER">Gestionnaire Stock</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Téléphone</label>
              <input
                value={newUser.phone}
                onChange={(e) =>
                  setNewUser({ ...newUser, phone: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Spécialité / Fonction</label>
            <input
              value={newUser.specialty}
              onChange={(e) =>
                setNewUser({ ...newUser, specialty: e.target.value })
              }
              className={inputClass}
              placeholder="Ex. Spécialiste analyse corporelle"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setUserModalOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={creatingUser}>
              {creatingUser ? "Création..." : "Créer le compte"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
