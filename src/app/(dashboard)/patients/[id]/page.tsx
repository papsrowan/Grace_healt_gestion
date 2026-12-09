"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Activity,
  Pill,
  Receipt,
  Clock,
  ExternalLink,
  Printer,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Card, PageHeader, StatusPill } from "@/components/ui/Primitives";
import {
  formatFCFA,
  formatDate,
  formatDateTime,
  calculateAge,
  VISIT_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
} from "@/lib/format";
import { cn } from "@/lib/cn";

interface PatientProfileResponse {
  patient: {
    id: string;
    carnetNumber: string;
    firstName: string;
    lastName: string;
    gender: string;
    dateOfBirth: string | null;
    phone: string;
    quarter: string | null;
    address: string | null;
    bloodGroup: string | null;
    allergies: string | null;
    notes: string | null;
    createdAt: string;
    visits: Array<{
      id: string;
      visitCode: string;
      visitType: string;
      status: string;
      carnetPurchased: boolean;
      reason: string | null;
      checkedInAt: string;
      consultation?: {
        id: string;
        startedAt: string;
        bloodPressureSys: number | null;
        bloodPressureDia: number | null;
        weightKg: number | null;
        heightCm: number | null;
        bmi: number | null;
        bloodSugar: number | null;
        oxygenSat: number | null;
        bodySystemsAnalysis: Array<{
          system: string;
          status: string;
          score: number;
          findings: string;
        }>;
        machineSummary: string | null;
        diagnosis: string | null;
        recommendations: string | null;
        reportFileUrl: string | null;
        reportFileName: string | null;
        specialist: { fullName: string; specialty: string | null };
      } | null;
    }>;
    invoices: Array<{
      id: string;
      invoiceNumber: string;
      status: string;
      totalAmount: number;
      amountPaid: number;
      balanceDue: number;
      dueDate: string | null;
      createdAt: string;
      items: Array<{
        id: string;
        label: string;
        quantity: number;
        totalPrice: number;
      }>;
    }>;
  };
  summary: {
    totalInvoiced: number;
    totalPaid: number;
    totalDebt: number;
    visitsCount: number;
    consultationsCount: number;
    prescribedCount: number;
    fullyPurchasedCount: number;
  };
  prescribedVsPurchased: Array<{
    prescriptionId: string;
    visitCode: string;
    consultationDate: string;
    specialistName: string;
    productSku: string;
    productName: string;
    dosage: string;
    durationDays: number | null;
    priority: string;
    quantityPrescribed: number;
    quantityPurchased: number;
    remaining: number;
    fulfillmentStatus: "NON_ACHETE" | "PARTIEL" | "COMPLET";
  }>;
  directProductsPurchased: Array<{
    invoiceId: string;
    invoiceNumber: string;
    date: string;
    label: string;
    quantity: number;
    totalPrice: number;
  }>;
}

export default function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<PatientProfileResponse | null>(null);
  const [tab, setTab] = useState<
    "prescriptions" | "bilans" | "factures" | "visites"
  >("prescriptions");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/patients/${id}`, { cache: "no-store" });
        if (res.ok) setData(await res.json());
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-[#647a73]">
        Chargement du dossier patient 360°...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-12 text-center text-sm">
        Patient introuvable.{" "}
        <Link href="/patients" className="text-[#0b4f3a] underline">
          Retour aux dossiers
        </Link>
      </div>
    );
  }

  const { patient, summary, prescribedVsPurchased, directProductsPurchased } =
    data;
  const age = calculateAge(patient.dateOfBirth);
  const consultations = patient.visits
    .filter((v) => v.consultation)
    .map((v) => ({ visitCode: v.visitCode, ...v.consultation! }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#647a73]">
        <Link
          href="/patients"
          className="inline-flex items-center gap-1 hover:text-[#0b4f3a] font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Annuaire Patients
        </Link>
        <span>/</span>
        <span className="font-mono text-[#0b1815]">{patient.carnetNumber}</span>
      </div>

      <PageHeader
        eyebrow={`Carnet de Santé ${patient.carnetNumber}`}
        title={`${patient.firstName} ${patient.lastName}`}
        description={`${patient.gender === "FEMALE" ? "Femme" : "Homme"}${age !== null ? ` · ${age} ans` : ""} · ${patient.phone} · ${patient.quarter || "Douala"}${patient.bloodGroup ? ` · Groupe ${patient.bloodGroup}` : ""}${patient.allergies ? ` · Allergies : ${patient.allergies}` : ""}`}
      />

      {/* Cartes synthèse */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-[#647a73]">Passages / Bilans Machine</p>
          <p className="text-xl font-extrabold font-mono text-[#0b1815] mt-1">
            {summary.visitsCount} / {summary.consultationsCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#647a73]">Adhérence Prescriptions</p>
          <p className="text-xl font-extrabold font-mono text-[#0b4f3a] mt-1">
            {summary.fullyPurchasedCount} / {summary.prescribedCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#647a73]">Total Réglé</p>
          <p className="text-xl font-extrabold font-mono text-[#0b1815] mt-1">
            {formatFCFA(summary.totalPaid)}
          </p>
        </Card>
        <Card
          className={cn(
            "p-4",
            summary.totalDebt > 0 && "border-rose-200 bg-rose-50/40"
          )}
        >
          <p className="text-xs text-[#647a73]">Solde Restant Dû</p>
          <p
            className={cn(
              "text-xl font-extrabold font-mono mt-1",
              summary.totalDebt > 0 ? "text-rose-700" : "text-emerald-700"
            )}
          >
            {formatFCFA(summary.totalDebt)}
          </p>
        </Card>
      </div>

      {/* Onglets */}
      <div className="flex flex-wrap gap-2 border-b border-[#e2e9e6] pb-3">
        {[
          {
            key: "prescriptions",
            label: `Prescrits vs Achetés (${prescribedVsPurchased.length})`,
            icon: Pill,
          },
          {
            key: "bilans",
            label: `Bilans Machine (${consultations.length})`,
            icon: Activity,
          },
          {
            key: "factures",
            label: `Factures & Paiements (${patient.invoices.length})`,
            icon: Receipt,
          },
          {
            key: "visites",
            label: `Chronologie Visites (${patient.visits.length})`,
            icon: Clock,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() =>
                setTab(
                  item.key as
                    | "prescriptions"
                    | "bilans"
                    | "factures"
                    | "visites"
                )
              }
              className={cn(
                "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                tab === item.key
                  ? "bg-[#0b4f3a] text-white"
                  : "bg-white border border-[#dce5e1] text-[#435752] hover:bg-[#eff4f2]"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Onglet 1 : Prescrits vs Achetés */}
      {tab === "prescriptions" && (
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="px-6 py-4 border-b border-[#e8efec]">
              <h2 className="text-sm font-bold text-[#0b1815]">
                Comparatif Médicaments Shineway Prescrits vs Réellement Achetés
              </h2>
              <p className="text-xs text-[#647a73]">
                Permet au spécialiste et à l&apos;administrateur de vérifier quels
                produits prescrits ont été effectivement pris par le patient.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f8faf9] border-b border-[#e8efec] text-[10px] font-bold uppercase tracking-wider text-[#647a73]">
                    <th className="py-3 px-6">Produit Shineway</th>
                    <th className="py-3 px-4">Date & Spécialiste</th>
                    <th className="py-3 px-4">Posologie</th>
                    <th className="py-3 px-3 text-center">Prescrit</th>
                    <th className="py-3 px-3 text-center">Acheté</th>
                    <th className="py-3 px-6 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef3f1]">
                  {prescribedVsPurchased.map((row) => (
                    <tr key={row.prescriptionId} className="hover:bg-[#f9fbfa]">
                      <td className="py-3.5 px-6">
                        <p className="font-bold text-[#0b1815]">
                          {row.productName}
                        </p>
                        <p className="font-mono text-[11px] text-[#647a73]">
                          {row.productSku} ·{" "}
                          {row.priority === "ESSENTIAL"
                            ? "Essentiel"
                            : "Complémentaire"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[#334842]">
                          {formatDate(row.consultationDate)}
                        </p>
                        <p className="text-[11px] text-[#647a73]">
                          {row.specialistName}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-[#435752]">
                        {row.dosage}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-[#0b1815]">
                        {row.quantityPrescribed}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-[#0b4f3a]">
                        {row.quantityPurchased}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        {row.fulfillmentStatus === "COMPLET" ? (
                          <StatusPill
                            label="Acheté intégralement"
                            className="bg-emerald-50 text-emerald-800 border-emerald-200"
                          />
                        ) : row.fulfillmentStatus === "PARTIEL" ? (
                          <StatusPill
                            label={`Partiel (reste ${row.remaining})`}
                            className="bg-amber-50 text-amber-800 border-amber-200"
                          />
                        ) : (
                          <StatusPill
                            label="Non acheté"
                            className="bg-rose-50 text-rose-700 border-rose-200"
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                  {prescribedVsPurchased.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-[#647a73]"
                      >
                        Aucune prescription enregistrée pour ce patient.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {directProductsPurchased.length > 0 && (
            <Card className="p-6">
              <h3 className="text-sm font-bold text-[#0b1815] mb-3">
                Achats Directs Hors Prescription
              </h3>
              <div className="space-y-2">
                {directProductsPurchased.map((item, idx) => (
                  <div
                    key={`${item.invoiceId}-${idx}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-[#f8faf9] border border-[#e6eeea] text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0b1815]">{item.label}</p>
                      <p className="text-[11px] text-[#647a73]">
                        <span className="font-mono">{item.invoiceNumber}</span>{" "}
                        · {formatDate(item.date)} · Qté : {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#0b4f3a]">
                      {formatFCFA(item.totalPrice)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Onglet 2 : Bilans Corporels Machine */}
      {tab === "bilans" && (
        <div className="space-y-4">
          {consultations.map((c) => (
            <Card key={c.id} className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e8efec]">
                <div>
                  <p className="text-xs font-mono text-[#0f6b4e] font-bold">
                    {c.visitCode} · {formatDateTime(c.startedAt)}
                  </p>
                  <h3 className="text-base font-bold text-[#0b1815]">
                    {c.diagnosis || "Bilan corporel machine"}
                  </h3>
                  <p className="text-xs text-[#647a73]">
                    Réalisé par {c.specialist.fullName}
                  </p>
                </div>
                {c.reportFileUrl && (
                  <a
                    href={c.reportFileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#eff4f2] text-xs font-semibold text-[#0b4f3a] hover:bg-[#e1ede7]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Rapport machine ({c.reportFileName})
                  </a>
                )}
              </div>

              {/* Constantes */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#f7faf9] border border-[#e6eeea]">
                  <p className="text-[10px] font-bold uppercase text-[#647a73]">
                    Tension
                  </p>
                  <p className="font-mono font-bold text-[#0b1815] mt-0.5">
                    {c.bloodPressureSys && c.bloodPressureDia
                      ? `${c.bloodPressureSys}/${c.bloodPressureDia} mmHg`
                      : "—"}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#f7faf9] border border-[#e6eeea]">
                  <p className="text-[10px] font-bold uppercase text-[#647a73]">
                    Poids / IMC
                  </p>
                  <p className="font-mono font-bold text-[#0b1815] mt-0.5">
                    {c.weightKg ? `${c.weightKg} kg` : "—"}
                    {c.bmi ? ` (${c.bmi})` : ""}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#f7faf9] border border-[#e6eeea]">
                  <p className="text-[10px] font-bold uppercase text-[#647a73]">
                    Glycémie
                  </p>
                  <p className="font-mono font-bold text-[#0b1815] mt-0.5">
                    {c.bloodSugar ? `${c.bloodSugar} g/L` : "—"}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#f7faf9] border border-[#e6eeea]">
                  <p className="text-[10px] font-bold uppercase text-[#647a73]">
                    SpO2
                  </p>
                  <p className="font-mono font-bold text-[#0b1815] mt-0.5">
                    {c.oxygenSat ? `${c.oxygenSat}%` : "—"}
                  </p>
                </div>
              </div>

              {/* Systèmes machine */}
              {Array.isArray(c.bodySystemsAnalysis) &&
                c.bodySystemsAnalysis.length > 0 && (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {c.bodySystemsAnalysis.map((sys, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl border border-[#e2e9e6] bg-white"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0b1815]">
                            {sys.system}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded text-[10px] font-mono font-bold",
                              sys.status === "NORMAL"
                                ? "bg-emerald-50 text-emerald-700"
                                : sys.status === "VIGILANCE"
                                  ? "bg-amber-50 text-amber-800"
                                  : "bg-rose-50 text-rose-700"
                            )}
                          >
                            {sys.score}/100
                          </span>
                        </div>
                        {sys.findings && (
                          <p className="text-[11px] text-[#5d736c] mt-1">
                            {sys.findings}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

              {(c.machineSummary || c.recommendations) && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2">
                  {c.machineSummary && (
                    <div className="p-3 rounded-xl bg-[#f6f9f8]">
                      <p className="font-bold text-[#0b1815] mb-1">
                        Synthèse Machine
                      </p>
                      <p className="text-[#435752]">{c.machineSummary}</p>
                    </div>
                  )}
                  {c.recommendations && (
                    <div className="p-3 rounded-xl bg-[#f1f9f5]">
                      <p className="font-bold text-[#0b4f3a] mb-1">
                        Recommandations
                      </p>
                      <p className="text-[#2e5848]">{c.recommendations}</p>
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}
          {consultations.length === 0 && (
            <Card className="p-10 text-center text-xs text-[#647a73]">
              Aucun bilan corporel machine enregistré pour ce patient.
            </Card>
          )}
        </div>
      )}

      {/* Onglet 3 : Factures & Paiements */}
      {tab === "factures" && (
        <Card className="overflow-hidden">
          <div className="divide-y divide-[#eef3f1]">
            {patient.invoices.map((inv) => {
              const st = INVOICE_STATUS_LABELS[inv.status];
              return (
                <div
                  key={inv.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#f9fbfa]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0b1815]">
                        {inv.invoiceNumber}
                      </span>
                      {st && (
                        <StatusPill label={st.label} className={st.badgeClass} />
                      )}
                    </div>
                    <p className="text-xs text-[#647a73] mt-0.5">
                      {formatDateTime(inv.createdAt)} · {inv.items.length}{" "}
                      article(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right text-xs font-mono">
                      <p className="font-bold text-[#0b1815]">
                        Total : {formatFCFA(inv.totalAmount)}
                      </p>
                      <p
                        className={
                          inv.balanceDue > 0
                            ? "text-rose-700 font-bold"
                            : "text-emerald-700"
                        }
                      >
                        {inv.balanceDue > 0
                          ? `Reste : ${formatFCFA(inv.balanceDue)}`
                          : "Intégralement réglée"}
                      </p>
                    </div>
                    <Link
                      href={`/factures/${inv.id}/print`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#d6e0dc] text-xs font-semibold text-[#334842] hover:bg-[#eff3f1]"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Imprimer
                    </Link>
                  </div>
                </div>
              );
            })}
            {patient.invoices.length === 0 && (
              <div className="p-10 text-center text-xs text-[#647a73]">
                Aucune facture émise pour ce patient.
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Onglet 4 : Chronologie */}
      {tab === "visites" && (
        <Card className="p-6">
          <div className="space-y-4">
            {patient.visits.map((v) => {
              const st = VISIT_STATUS_LABELS[v.status];
              return (
                <div
                  key={v.id}
                  className="flex items-start justify-between gap-4 pb-4 border-b border-[#eef3f1] last:border-0 last:pb-0"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 text-[#0b4f3a]">
                      {v.status === "COMPLETED" ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0b1815]">
                        {v.visitType === "CONSULTATION"
                          ? "Consultation Machine"
                          : "Achat Direct Produits"}{" "}
                        <span className="font-mono text-[#647a73]">
                          ({v.visitCode})
                        </span>
                      </p>
                      <p className="text-xs text-[#5d736c] mt-0.5">
                        {formatDateTime(v.checkedInAt)}
                        {v.reason ? ` · ${v.reason}` : ""}
                      </p>
                    </div>
                  </div>
                  {st && (
                    <StatusPill
                      label={st.label}
                      className={st.badgeClass}
                      dotClass={st.dotClass}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
