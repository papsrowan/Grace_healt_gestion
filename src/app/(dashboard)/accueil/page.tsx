"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  UserPlus,
  Search,
  Stethoscope,
  ShoppingBag,
  BookOpen,
  Clock,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import {
  Card,
  PageHeader,
  StatusPill,
  Button,
  inputClass,
  labelClass,
} from "@/components/ui/Primitives";
import {
  formatFCFA,
  formatTime,
  VISIT_STATUS_LABELS,
} from "@/lib/format";
import { cn } from "@/lib/cn";

interface PatientOption {
  id: string;
  carnetNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  quarter: string | null;
  totalDebt: number;
}

interface VisitItem {
  id: string;
  visitCode: string;
  visitType: "CONSULTATION" | "DIRECT_PURCHASE";
  status: string;
  carnetPurchased: boolean;
  carnetFee: number;
  reason: string | null;
  checkedInAt: string;
  patient: {
    id: string;
    carnetNumber: string;
    firstName: string;
    lastName: string;
    phone: string;
    quarter: string | null;
  };
  invoice?: {
    id: string;
    invoiceNumber: string;
    status: string;
    balanceDue: number;
  } | null;
}

const DOUALA_QUARTERS = [
  "Bonapriso",
  "Akwa",
  "Bonamoussadi",
  "Makepe",
  "Logpom",
  "Bali",
  "Deido",
  "Ndogbong",
  "Kotto",
  "Bonabéri",
  "New-Bell",
  "Bépanda",
];

export default function AccueilPage() {
  const [mode, setMode] = useState<"existing" | "new">("existing");
  const [visitType, setVisitType] = useState<"CONSULTATION" | "DIRECT_PURCHASE">(
    "CONSULTATION"
  );
  const [carnetPurchased, setCarnetPurchased] = useState(true);
  const [carnetFee, setCarnetFee] = useState(2000);
  const [reason, setReason] = useState("");

  // Recherche patient existant
  const [searchQuery, setSearchQuery] = useState("");
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientOption | null>(
    null
  );

  // Formulaire nouveau patient
  const [newPatient, setNewPatient] = useState({
    firstName: "",
    lastName: "",
    gender: "FEMALE" as "MALE" | "FEMALE",
    dateOfBirth: "",
    phone: "",
    quarter: "Bonapriso",
    address: "",
    bloodGroup: "",
    allergies: "",
  });

  // File d'attente
  const [visits, setVisits] = useState<VisitItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ACTIVE");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    const [visitsRes, settingsRes, patientsRes] = await Promise.all([
      fetch("/api/visits", { cache: "no-store" }),
      fetch("/api/settings", { cache: "no-store" }),
      fetch(`/api/patients?q=${encodeURIComponent(searchQuery)}`, {
        cache: "no-store",
      }),
    ]);

    if (visitsRes.ok) {
      const data = await visitsRes.json();
      setVisits(data.visits || []);
    }
    if (settingsRes.ok) {
      const data = await settingsRes.json();
      if (data.settings?.defaultCarnetPrice !== undefined) {
        setCarnetFee(data.settings.defaultCarnetPrice);
      }
    }
    if (patientsRes.ok) {
      const data = await patientsRes.json();
      setPatients(data.patients || []);
    }
  }, [searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (mode === "existing" && !selectedPatient) {
      setFeedback({
        type: "error",
        text: "Veuillez sélectionner un patient dans la liste ou créer un nouveau dossier.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        mode === "existing"
          ? {
              patientId: selectedPatient!.id,
              visitType,
              carnetPurchased: visitType === "CONSULTATION" ? carnetPurchased : false,
              carnetFee: visitType === "CONSULTATION" && carnetPurchased ? carnetFee : 0,
              reason,
            }
          : {
              newPatient: {
                ...newPatient,
                dateOfBirth: newPatient.dateOfBirth || null,
              },
              visitType,
              carnetPurchased: visitType === "CONSULTATION" ? carnetPurchased : false,
              carnetFee: visitType === "CONSULTATION" && carnetPurchased ? carnetFee : 0,
              reason,
            };

      const res = await fetch("/api/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Impossible d'enregistrer l'arrivée.",
        });
        return;
      }

      const pt = data.visit.patient;
      setFeedback({
        type: "success",
        text: `Arrivée enregistrée (${data.visit.visitCode}) pour ${pt.firstName} ${pt.lastName} — Carnet ${pt.carnetNumber}.`,
      });

      // Reset
      setSelectedPatient(null);
      setReason("");
      setNewPatient({
        firstName: "",
        lastName: "",
        gender: "FEMALE",
        dateOfBirth: "",
        phone: "",
        quarter: "Bonapriso",
        address: "",
        bloodGroup: "",
        allergies: "",
      });
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const filteredVisits = visits.filter((v) => {
    if (statusFilter === "ACTIVE") {
      return ["WAITING_CONSULTATION", "IN_CONSULTATION", "WAITING_PAYMENT"].includes(
        v.status
      );
    }
    if (statusFilter === "ALL") return true;
    return v.status === statusFilter;
  });

  const queueCounts = {
    waiting: visits.filter((v) => v.status === "WAITING_CONSULTATION").length,
    consulting: visits.filter((v) => v.status === "IN_CONSULTATION").length,
    cashier: visits.filter((v) => v.status === "WAITING_PAYMENT").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Étape 01 · Réception & Orientation"
        title="Accueil, Carnets & File d'Attente"
        description="Enregistrez l'arrivée de chaque client, délivrez son carnet de consultation ou orientez-le directement vers la caisse Shineway."
        actions={
          <Button variant="outline" size="sm" onClick={() => loadData()}>
            <RefreshCw className="w-3.5 h-3.5" />
            Actualiser la file
          </Button>
        }
      />

      {/* Indicateurs de flux immédiat */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#647a73]">En attente machine</p>
            <p className="text-2xl font-bold font-mono text-[#0b1815] mt-1">
              {queueCounts.waiting}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 border border-sky-100 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#647a73]">Devant le spécialiste</p>
            <p className="text-2xl font-bold font-mono text-[#0b1815] mt-1">
              {queueCounts.consulting}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center">
            <Stethoscope className="w-5 h-5" />
          </div>
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[#647a73]">En attente de caisse</p>
            <p className="text-2xl font-bold font-mono text-[#0b1815] mt-1">
              {queueCounts.cashier}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Formulaire d'accueil */}
        <Card className="xl:col-span-5 p-6">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#e8efec]">
            <div>
              <h2 className="text-base font-bold text-[#0b1815]">
                Enregistrer une arrivée
              </h2>
              <p className="text-xs text-[#647a73]">
                Identification du patient et motif de passage
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-[#eff3f1] border border-[#dfe7e4]">
              <button
                type="button"
                onClick={() => setMode("existing")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                  mode === "existing"
                    ? "bg-white text-[#0b1815] shadow-xs"
                    : "text-[#5d736c]"
                )}
              >
                Patient connu
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("new");
                  setCarnetPurchased(true);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                  mode === "new"
                    ? "bg-white text-[#0b1815] shadow-xs"
                    : "text-[#5d736c]"
                )}
              >
                Nouveau patient
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={cn(
                "mb-5 px-4 py-3 rounded-xl border text-xs font-medium flex items-start gap-2.5",
                feedback.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              )}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Choix du motif */}
            <div>
              <label className={labelClass}>Motif de la visite</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setVisitType("CONSULTATION")}
                  className={cn(
                    "p-3.5 rounded-xl border text-left transition-all cursor-pointer",
                    visitType === "CONSULTATION"
                      ? "border-[#0b4f3a] bg-[#f1f9f5] ring-1 ring-[#0b4f3a]"
                      : "border-[#dce5e1] hover:border-[#b9cbc3]"
                  )}
                >
                  <Stethoscope
                    className={cn(
                      "w-4 h-4 mb-2",
                      visitType === "CONSULTATION"
                        ? "text-[#0b4f3a]"
                        : "text-[#647a73]"
                    )}
                  />
                  <p className="text-xs font-bold text-[#0b1815]">
                    Consultation Machine
                  </p>
                  <p className="text-[11px] text-[#647a73] mt-0.5">
                    Carnet + Spécialiste + Ordonnance
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setVisitType("DIRECT_PURCHASE")}
                  className={cn(
                    "p-3.5 rounded-xl border text-left transition-all cursor-pointer",
                    visitType === "DIRECT_PURCHASE"
                      ? "border-[#0b4f3a] bg-[#f1f9f5] ring-1 ring-[#0b4f3a]"
                      : "border-[#dce5e1] hover:border-[#b9cbc3]"
                  )}
                >
                  <ShoppingBag
                    className={cn(
                      "w-4 h-4 mb-2",
                      visitType === "DIRECT_PURCHASE"
                        ? "text-[#0b4f3a]"
                        : "text-[#647a73]"
                    )}
                  />
                  <p className="text-xs font-bold text-[#0b1815]">
                    Achat de produits
                  </p>
                  <p className="text-[11px] text-[#647a73] mt-0.5">
                    Comptoir direct Shineway
                  </p>
                </button>
              </div>
            </div>

            {/* Identification Patient */}
            {mode === "existing" ? (
              <div className="space-y-2.5">
                <label className={labelClass}>
                  Rechercher le patient (Nom, Téléphone ou N° Carnet)
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#7e938c] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ex. Moukouri, 699..., GH-2026..."
                    className={`${inputClass} pl-10`}
                  />
                </div>

                {selectedPatient ? (
                  <div className="p-3.5 rounded-xl bg-[#f1f9f5] border border-[#0b4f3a]/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#0b4f3a] text-white flex items-center justify-center">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#0b1815]">
                          {selectedPatient.firstName} {selectedPatient.lastName}
                        </p>
                        <p className="text-xs text-[#4b635c]">
                          <span className="font-mono font-semibold">
                            {selectedPatient.carnetNumber}
                          </span>{" "}
                          · {selectedPatient.phone}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPatient(null)}
                      className="text-xs font-semibold text-[#0b4f3a] hover:underline cursor-pointer"
                    >
                      Changer
                    </button>
                  </div>
                ) : (
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-[#e2e9e6] divide-y divide-[#eef3f1]">
                    {patients.slice(0, 6).map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => {
                          setSelectedPatient(pt);
                          setCarnetPurchased(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#f5faf7] flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <div>
                          <p className="text-xs font-bold text-[#0b1815]">
                            {pt.firstName} {pt.lastName}
                          </p>
                          <p className="text-[11px] text-[#647a73]">
                            <span className="font-mono">{pt.carnetNumber}</span> ·{" "}
                            {pt.phone}
                            {pt.quarter ? ` · ${pt.quarter}` : ""}
                          </p>
                        </div>
                        {pt.totalDebt > 0 && (
                          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                            Dette {formatFCFA(pt.totalDebt)}
                          </span>
                        )}
                      </button>
                    ))}
                    {patients.length === 0 && (
                      <div className="p-4 text-center text-xs text-[#647a73]">
                        Aucun patient trouvé. Cliquez sur &laquo; Nouveau patient
                        &raquo;.
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 p-4 rounded-xl bg-[#f8faf9] border border-[#e2e9e6]">
                <p className="text-xs font-bold text-[#0b4f3a] flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" />
                  Informations du carnet patient
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Prénom *</label>
                    <input
                      required
                      value={newPatient.firstName}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, firstName: e.target.value })
                      }
                      className={inputClass}
                      placeholder="Ex. Mireille"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nom *</label>
                    <input
                      required
                      value={newPatient.lastName}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, lastName: e.target.value })
                      }
                      className={inputClass}
                      placeholder="Ex. Ndjock"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Téléphone *</label>
                    <input
                      required
                      value={newPatient.phone}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, phone: e.target.value })
                      }
                      className={inputClass}
                      placeholder="+237 6XX XX XX XX"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Sexe</label>
                    <select
                      value={newPatient.gender}
                      onChange={(e) =>
                        setNewPatient({
                          ...newPatient,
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
                      value={newPatient.dateOfBirth}
                      onChange={(e) =>
                        setNewPatient({
                          ...newPatient,
                          dateOfBirth: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Quartier (Douala)</label>
                    <select
                      value={newPatient.quarter}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, quarter: e.target.value })
                      }
                      className={inputClass}
                    >
                      {DOUALA_QUARTERS.map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Groupe sanguin</label>
                    <input
                      value={newPatient.bloodGroup}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, bloodGroup: e.target.value })
                      }
                      className={inputClass}
                      placeholder="Ex. O+"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Allergies connues</label>
                    <input
                      value={newPatient.allergies}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, allergies: e.target.value })
                      }
                      className={inputClass}
                      placeholder="Aucune"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Option Carnet pour Consultation */}
            {visitType === "CONSULTATION" && (
              <div className="p-4 rounded-xl bg-[#f4f8f6] border border-[#d6e4de] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4 text-[#0b4f3a]" />
                    <div>
                      <p className="text-xs font-bold text-[#0b1815]">
                        Achat d&apos;un carnet de santé
                      </p>
                      <p className="text-[11px] text-[#5d736c]">
                        Facturé à la caisse avec les produits prescrits
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={carnetPurchased}
                    onChange={(e) => setCarnetPurchased(e.target.checked)}
                    className="w-4 h-4 accent-[#0b4f3a] cursor-pointer"
                  />
                </div>
                {carnetPurchased && (
                  <div className="flex items-center justify-between pt-2 border-t border-[#dde8e3]">
                    <span className="text-xs text-[#435752]">
                      Tarif du carnet (FCFA)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={carnetFee}
                      onChange={(e) => setCarnetFee(Number(e.target.value) || 0)}
                      className="w-32 h-8 px-2.5 rounded-lg border border-[#ccd9d3] bg-white text-right font-mono text-xs font-bold text-[#0b1815]"
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className={labelClass}>Motif / Observation d&apos;accueil</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={inputClass}
                placeholder={
                  visitType === "CONSULTATION"
                    ? "Ex. Bilan corporel complet, tension, fatigue..."
                    : "Ex. Renouvellement cure Cordyceps Shineway..."
                }
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full" size="lg">
              {submitting
                ? "Enregistrement en cours..."
                : visitType === "CONSULTATION"
                  ? "Enregistrer et envoyer à la machine"
                  : "Enregistrer et orienter vers la caisse"}
              <ArrowRight className="w-4 h-4" />
            </Button>
          </form>
        </Card>

        {/* File d'attente temps réel */}
        <Card className="xl:col-span-7 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e8efec] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0b1815]">
                Parcours & File d&apos;Attente en Direct
              </h2>
              <p className="text-xs text-[#647a73]">
                Suivi de chaque patient de son arrivée jusqu&apos;à sa sortie
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "ACTIVE", label: "En cours" },
                { key: "WAITING_CONSULTATION", label: "Attente machine" },
                { key: "WAITING_PAYMENT", label: "Caisse" },
                { key: "COMPLETED", label: "Terminés" },
                { key: "ALL", label: "Tous" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                    statusFilter === tab.key
                      ? "bg-[#0b4f3a] text-white"
                      : "bg-[#f1f5f3] text-[#4c635c] hover:bg-[#e5ede9]"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#eef3f1]">
            {filteredVisits.map((visit) => {
              const st = VISIT_STATUS_LABELS[visit.status] || {
                label: visit.status,
                badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
                dotClass: "bg-slate-400",
              };

              return (
                <div
                  key={visit.id}
                  className="px-6 py-4 hover:bg-[#f9fbfa] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/patients/${visit.patient.id}`}
                        className="text-sm font-bold text-[#0b1815] hover:text-[#0b4f3a] transition-colors"
                      >
                        {visit.patient.firstName} {visit.patient.lastName}
                      </Link>
                      <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#eff4f2] text-[#0b4f3a]">
                        {visit.patient.carnetNumber}
                      </span>
                      <span className="text-[11px] font-medium text-[#647a73]">
                        {visit.visitType === "CONSULTATION"
                          ? "Consultation"
                          : "Achat direct"}
                      </span>
                    </div>
                    <p className="text-xs text-[#647a73] mt-1">
                      <span className="font-mono">{visit.visitCode}</span> · Arrivé à{" "}
                      <span className="font-mono">{formatTime(visit.checkedInAt)}</span>
                      {visit.reason ? ` · ${visit.reason}` : ""}
                    </p>
                    {visit.carnetPurchased && (
                      <p className="text-[11px] text-[#0f6b4e] font-medium mt-1">
                        Nouveau carnet inclus ({formatFCFA(visit.carnetFee)})
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <StatusPill
                      label={st.label}
                      className={st.badgeClass}
                      dotClass={st.dotClass}
                      pulse={
                        visit.status === "WAITING_CONSULTATION" ||
                        visit.status === "IN_CONSULTATION"
                      }
                    />
                    {(visit.status === "WAITING_CONSULTATION" ||
                      visit.status === "IN_CONSULTATION") && (
                      <Link
                        href={`/consultations/${visit.id}`}
                        className="px-3 py-1.5 rounded-lg bg-[#eff4f2] hover:bg-[#0b4f3a] hover:text-white text-xs font-semibold text-[#0b4f3a] transition-colors"
                      >
                        Machine
                      </Link>
                    )}
                    {visit.status === "WAITING_PAYMENT" && (
                      <Link
                        href={`/caisse?visitId=${visit.id}`}
                        className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-600 hover:text-white text-xs font-semibold text-amber-800 border border-amber-200 transition-colors"
                      >
                        Encaisser
                      </Link>
                    )}
                    {visit.invoice && (
                      <Link
                        href={`/factures/${visit.invoice.id}/print`}
                        className="px-3 py-1.5 rounded-lg border border-[#d6e0dc] hover:bg-[#f2f6f4] text-xs font-semibold text-[#334842] transition-colors"
                      >
                        Facture
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredVisits.length === 0 && (
              <div className="p-10 text-center text-xs text-[#647a73]">
                Aucun patient dans cette catégorie pour le moment.
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
