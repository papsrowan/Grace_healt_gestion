"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  UserPlus,
  ArrowRight,
  Users,
  AlertCircle,
} from "lucide-react";
import {
  Card,
  PageHeader,
  Button,
  Modal,
  StatusPill,
  inputClass,
  labelClass,
} from "@/components/ui/Primitives";
import { formatFCFA, formatDate, calculateAge } from "@/lib/format";

interface PatientRow {
  id: string;
  carnetNumber: string;
  firstName: string;
  lastName: string;
  gender: string;
  dateOfBirth: string | null;
  phone: string;
  quarter: string | null;
  visitsCount: number;
  consultationsCount: number;
  totalSpent: number;
  totalDebt: number;
  lastVisit?: { checkedInAt: string } | null;
}

export default function PatientsListPage() {
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [query, setQuery] = useState("");
  const [debtOnly, setDebtOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    gender: "FEMALE" as "MALE" | "FEMALE",
    dateOfBirth: "",
    phone: "",
    quarter: "Bonapriso",
    bloodGroup: "",
    allergies: "",
    notes: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/patients?q=${encodeURIComponent(query)}&debtOnly=${debtOnly}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setPatients(data.patients || []);
      }
    } finally {
      setLoading(false);
    }
  }, [query, debtOnly]);

  useEffect(() => {
    const t = setTimeout(load, 150);
    return () => clearTimeout(t);
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          dateOfBirth: form.dateOfBirth || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible de créer le dossier.");
        return;
      }
      setModalOpen(false);
      setForm({
        firstName: "",
        lastName: "",
        gender: "FEMALE",
        dateOfBirth: "",
        phone: "",
        quarter: "Bonapriso",
        bloodGroup: "",
        allergies: "",
        notes: "",
      });
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Base Patients & Carnets"
        title="Dossiers Patients 360°"
        description="Consultez l'historique complet de chaque patient : informations du carnet, bilans machine, médicaments prescrits vs achetés et situation financière."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <UserPlus className="w-4 h-4" />
            Nouveau patient
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-[#e8efec] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#7e938c] absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher par nom, N° carnet, téléphone ou quartier..."
              className={`${inputClass} pl-10`}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#435752] cursor-pointer">
            <input
              type="checkbox"
              checked={debtOnly}
              onChange={(e) => setDebtOnly(e.target.checked)}
              className="w-4 h-4 accent-[#0b4f3a]"
            />
            Uniquement patients avec créance active
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f8faf9] border-b border-[#e8efec] text-[10px] font-bold uppercase tracking-wider text-[#647a73]">
                <th className="py-3 px-6">Patient & Carnet</th>
                <th className="py-3 px-4">Contact & Quartier</th>
                <th className="py-3 px-4 text-center">Visites / Machine</th>
                <th className="py-3 px-4 text-right">Total Réglé</th>
                <th className="py-3 px-4 text-right">Créance</th>
                <th className="py-3 px-6 text-right">Dossier 360°</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eef3f1]">
              {patients.map((pt) => {
                const age = calculateAge(pt.dateOfBirth);
                return (
                  <tr key={pt.id} className="hover:bg-[#f9fbfa]">
                    <td className="py-3.5 px-6">
                      <p className="font-bold text-[#0b1815]">
                        {pt.firstName} {pt.lastName}
                      </p>
                      <p className="text-[11px] text-[#647a73]">
                        <span className="font-mono font-semibold text-[#0b4f3a]">
                          {pt.carnetNumber}
                        </span>
                        {age !== null ? ` · ${age} ans` : ""} ·{" "}
                        {pt.gender === "FEMALE" ? "F" : "M"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-mono text-[#334842]">{pt.phone}</p>
                      <p className="text-[11px] text-[#647a73]">
                        {pt.quarter || "Douala"}
                        {pt.lastVisit
                          ? ` · Dernier passage ${formatDate(pt.lastVisit.checkedInAt)}`
                          : ""}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      <span className="font-bold text-[#0b1815]">
                        {pt.visitsCount}
                      </span>{" "}
                      /{" "}
                      <span className="text-[#0f6b4e]">
                        {pt.consultationsCount}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#0b1815]">
                      {formatFCFA(pt.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {pt.totalDebt > 0 ? (
                        <StatusPill
                          label={formatFCFA(pt.totalDebt)}
                          className="bg-rose-50 text-rose-700 border-rose-200 font-mono font-bold"
                        />
                      ) : (
                        <StatusPill
                          label="À jour"
                          className="bg-emerald-50 text-emerald-700 border-emerald-200"
                        />
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <Link
                        href={`/patients/${pt.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#eff4f2] hover:bg-[#0b4f3a] hover:text-white text-xs font-semibold text-[#0b4f3a] transition-colors"
                      >
                        Ouvrir
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!loading && patients.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-xs text-[#647a73]"
                  >
                    <Users className="w-6 h-6 mx-auto mb-2 text-[#9fb0aa]" />
                    Aucun patient ne correspond à votre recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Créer un nouveau dossier patient"
        subtitle="Un numéro de carnet unique Grace Health sera généré automatiquement."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Prénom *</label>
              <input
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Nom *</label>
              <input
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Téléphone *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
                placeholder="+237 6XX XX XX XX"
              />
            </div>
            <div>
              <label className={labelClass}>Sexe</label>
              <select
                value={form.gender}
                onChange={(e) =>
                  setForm({
                    ...form,
                    gender: e.target.value as "MALE" | "FEMALE",
                  })
                }
                className={inputClass}
              >
                <option value="FEMALE">Féminin</option>
                <option value="MALE">Masculin</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Date de naissance</label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) =>
                  setForm({ ...form, dateOfBirth: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Quartier (Douala)</label>
              <input
                value={form.quarter}
                onChange={(e) => setForm({ ...form, quarter: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Groupe sanguin</label>
              <input
                value={form.bloodGroup}
                onChange={(e) =>
                  setForm({ ...form, bloodGroup: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Allergies</label>
              <input
                value={form.allergies}
                onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Création..." : "Créer le dossier"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
