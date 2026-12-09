"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Printer,
  RefreshCw,
} from "lucide-react";
import {
  Card,
  PageHeader,
  StatusPill,
  Button,
  Modal,
  EmptyState,
  inputClass,
  labelClass,
} from "@/components/ui/Primitives";
import {
  formatFCFA,
  formatDate,
  INVOICE_STATUS_LABELS,
} from "@/lib/format";
import { cn } from "@/lib/cn";

interface CreditInvoice {
  id: string;
  invoiceNumber: string;
  status: string;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  isDeferred: boolean;
  dueDate: string | null;
  creditNotes: string | null;
  createdAt: string;
  patient: {
    id: string;
    carnetNumber: string;
    firstName: string;
    lastName: string;
    phone: string;
    quarter: string | null;
  };
  payments: Array<{
    id: string;
    receiptNumber: string;
    amount: number;
    method: string;
    paidAt: string;
  }>;
}

export default function CreancesPage() {
  const [invoices, setInvoices] = useState<CreditInvoice[]>([]);
  const [filter, setFilter] = useState<"OPEN" | "OVERDUE" | "ALL">("OPEN");
  const [loading, setLoading] = useState(true);

  // Modale encaissement
  const [target, setTarget] = useState<CreditInvoice | null>(null);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState<
    "CASH" | "ORANGE_MONEY" | "MTN_MOMO" | "BANK_TRANSFER"
  >("CASH");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState<{
    receiptNumber: string;
    invoiceId: string;
    amount: number;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/invoices", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setInvoices(data.invoices || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const now = new Date();
  const deferredInvoices = invoices.filter(
    (inv) => inv.isDeferred || inv.balanceDue > 0
  );
  const openCredits = deferredInvoices.filter((inv) => inv.balanceDue > 0);
  const overdueCredits = openCredits.filter(
    (inv) => inv.dueDate && new Date(inv.dueDate) < now
  );

  const totalReceivables = openCredits.reduce((s, i) => s + i.balanceDue, 0);
  const totalOverdue = overdueCredits.reduce((s, i) => s + i.balanceDue, 0);
  const totalRecovered = deferredInvoices.reduce((s, i) => s + i.amountPaid, 0);

  const displayed =
    filter === "OPEN"
      ? openCredits
      : filter === "OVERDUE"
        ? overdueCredits
        : deferredInvoices;

  const openPaymentModal = (inv: CreditInvoice) => {
    setTarget(inv);
    setAmount(inv.balanceDue);
    setMethod("CASH");
    setReference("");
    setNotes("");
    setError("");
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/invoices/${target.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          method,
          reference: reference || null,
          notes: notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors du versement.");
        return;
      }
      setSuccessInfo({
        receiptNumber: data.payment.receiptNumber,
        invoiceId: target.id,
        amount: data.payment.amount,
      });
      setTarget(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finances & Recouvrement"
        title="Paiements Différés & Créances Clients"
        description="Suivez les patients ayant emporté leurs médicaments Shineway à crédit, relancez les échéances dépassées et encaissez les versements partiels ou totaux."
        actions={
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="w-3.5 h-3.5" />
            Actualiser
          </Button>
        }
      />

      {successInfo && (
        <Card className="p-4 bg-emerald-50 border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>
              Versement de {formatFCFA(successInfo.amount)} enregistré — Reçu{" "}
              <span className="font-mono font-bold">
                {successInfo.receiptNumber}
              </span>
            </span>
          </div>
          <Link
            href={`/factures/${successInfo.invoiceId}/print`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b4f3a] text-white text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimer le reçu / facture
          </Link>
        </Card>
      )}

      {/* KPIs Créances */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-semibold text-[#5d736c]">
            Encours Créances Actives
          </p>
          <p className="text-2xl font-extrabold font-mono text-[#0b1815] mt-1.5">
            {formatFCFA(totalReceivables)}
          </p>
          <p className="text-[11px] text-[#647a73] mt-1">
            {openCredits.length} dossier(s) en attente de solde
          </p>
        </Card>
        <Card className="p-5 border-rose-200 bg-rose-50/30">
          <p className="text-xs font-semibold text-rose-800">
            Montant en Retard d&apos;Échéance
          </p>
          <p className="text-2xl font-extrabold font-mono text-rose-700 mt-1.5">
            {formatFCFA(totalOverdue)}
          </p>
          <p className="text-[11px] text-rose-700/80 mt-1">
            {overdueCredits.length} patient(s) à relancer en priorité
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-[#5d736c]">
            Déjà Recouvré sur Crédits
          </p>
          <p className="text-2xl font-extrabold font-mono text-emerald-800 mt-1.5">
            {formatFCFA(totalRecovered)}
          </p>
          <p className="text-[11px] text-[#647a73] mt-1">
            Cumul des acomptes et versements
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[#e8efec] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#0b1815]">
            Dossiers de paiement différé
          </h2>
          <div className="flex gap-1.5">
            {[
              { key: "OPEN", label: `En cours (${openCredits.length})` },
              { key: "OVERDUE", label: `En retard (${overdueCredits.length})` },
              { key: "ALL", label: `Historique complet (${deferredInvoices.length})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() =>
                  setFilter(tab.key as "OPEN" | "OVERDUE" | "ALL")
                }
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                  filter === tab.key
                    ? "bg-[#0b4f3a] text-white"
                    : "bg-[#eff3f1] text-[#4c635c] hover:bg-[#e3ebe7]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-[#647a73]">
            Chargement des créances...
          </div>
        ) : displayed.length === 0 ? (
          <EmptyState
            icon={<Clock className="w-5 h-5" />}
            title="Aucune créance dans cette vue"
            description="Tous les dossiers correspondants sont actuellement soldés."
          />
        ) : (
          <div className="divide-y divide-[#eef3f1]">
            {displayed.map((inv) => {
              const isOverdue =
                inv.balanceDue > 0 &&
                inv.dueDate &&
                new Date(inv.dueDate) < now;
              const progress =
                inv.totalAmount > 0
                  ? Math.round((inv.amountPaid / inv.totalAmount) * 100)
                  : 0;
              const st = INVOICE_STATUS_LABELS[inv.status];

              return (
                <div
                  key={inv.id}
                  className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#f9fbfa]"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/patients/${inv.patient.id}`}
                        className="text-sm font-bold text-[#0b1815] hover:text-[#0b4f3a]"
                      >
                        {inv.patient.firstName} {inv.patient.lastName}
                      </Link>
                      <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[#eff4f2] text-[#0b4f3a]">
                        {inv.invoiceNumber}
                      </span>
                      {st && (
                        <StatusPill label={st.label} className={st.badgeClass} />
                      )}
                      {isOverdue && (
                        <StatusPill
                          label="Échéance dépassée"
                          className="bg-rose-100 text-rose-800 border-rose-300"
                        />
                      )}
                    </div>
                    <p className="text-xs text-[#647a73]">
                      Carnet{" "}
                      <span className="font-mono">
                        {inv.patient.carnetNumber}
                      </span>{" "}
                      · Tél : {inv.patient.phone}
                      {inv.dueDate
                        ? ` · Échéance : ${formatDate(inv.dueDate)}`
                        : ""}
                    </p>
                    {inv.creditNotes && (
                      <p className="text-xs text-[#435752] italic">
                        Note : {inv.creditNotes}
                      </p>
                    )}

                    {/* Barre de remboursement */}
                    <div className="pt-1.5 max-w-md">
                      <div className="flex justify-between text-[11px] font-mono mb-1">
                        <span className="text-emerald-700 font-semibold">
                          Payé : {formatFCFA(inv.amountPaid)} ({progress}%)
                        </span>
                        <span className="text-[#5d736c]">
                          Total : {formatFCFA(inv.totalAmount)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#e6eeea] overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            progress === 100
                              ? "bg-emerald-600"
                              : isOverdue
                                ? "bg-rose-500"
                                : "bg-amber-500"
                          )}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#647a73]">
                        Reste à payer
                      </p>
                      <p
                        className={cn(
                          "text-lg font-extrabold font-mono",
                          inv.balanceDue > 0
                            ? "text-rose-700"
                            : "text-emerald-700"
                        )}
                      >
                        {formatFCFA(inv.balanceDue)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/factures/${inv.id}/print`}
                        className="p-2.5 rounded-xl border border-[#d6e0dc] text-[#435752] hover:bg-[#eff3f1]"
                        title="Imprimer facture / reçu"
                      >
                        <Printer className="w-4 h-4" />
                      </Link>
                      {inv.balanceDue > 0 && (
                        <Button
                          size="sm"
                          onClick={() => openPaymentModal(inv)}
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Encaisser
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Modale versement */}
      <Modal
        open={target !== null}
        onClose={() => setTarget(null)}
        title="Enregistrer un versement sur créance"
        subtitle={
          target
            ? `${target.patient.firstName} ${target.patient.lastName} · ${target.invoiceNumber} · Reste dû : ${formatFCFA(target.balanceDue)}`
            : ""
        }
      >
        {target && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label className={labelClass}>Montant versé (FCFA)</label>
              <input
                type="number"
                required
                min={1}
                max={target.balanceDue}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                className={`${inputClass} font-mono font-bold text-base`}
              />
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setAmount(target.balanceDue)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#eff4f2] text-[#0b4f3a] cursor-pointer"
                >
                  Solder totalement ({formatFCFA(target.balanceDue)})
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(Math.round(target.balanceDue / 2))}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#eff4f2] text-[#435752] cursor-pointer"
                >
                  Moitié ({formatFCFA(Math.round(target.balanceDue / 2))})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Moyen de règlement</label>
                <select
                  value={method}
                  onChange={(e) =>
                    setMethod(
                      e.target.value as
                        | "CASH"
                        | "ORANGE_MONEY"
                        | "MTN_MOMO"
                        | "BANK_TRANSFER"
                    )
                  }
                  className={inputClass}
                >
                  <option value="CASH">Espèces (FCFA)</option>
                  <option value="ORANGE_MONEY">Orange Money</option>
                  <option value="MTN_MOMO">MTN Mobile Money</option>
                  <option value="BANK_TRANSFER">Virement / Carte</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Référence (optionnel)</label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className={inputClass}
                  placeholder="ID transaction..."
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Observation</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputClass}
                placeholder="Ex. Paiement reçu au comptoir..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTarget(null)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Enregistrement..." : "Valider le versement"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
