"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Printer, FileText, Receipt } from "lucide-react";
import { BrandMark, Button } from "@/components/ui/Primitives";
import {
  formatFCFA,
  formatDate,
  formatDateTime,
  PAYMENT_METHOD_LABELS,
  INVOICE_STATUS_LABELS,
} from "@/lib/format";
import { cn } from "@/lib/cn";

interface InvoiceDetail {
  id: string;
  invoiceNumber: string;
  status: string;
  subtotal: number;
  discount: number;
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
  visit?: {
    visitCode: string;
    consultation?: {
      specialist: { fullName: string; specialty: string | null };
    } | null;
  } | null;
  items: Array<{
    id: string;
    itemType: string;
    label: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    product?: { sku: string; unit: string } | null;
  }>;
  payments: Array<{
    id: string;
    receiptNumber: string;
    amount: number;
    method: string;
    reference: string | null;
    paidAt: string;
    receivedBy?: { fullName: string } | null;
  }>;
}

interface ClinicSettings {
  clinicName: string;
  partnerName: string;
  tagline: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  taxId: string;
  invoiceFooter: string;
}

function PrintDocumentContent({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const [format, setFormat] = useState<"a4" | "ticket">(
    searchParams.get("format") === "ticket" ? "ticket" : "a4"
  );
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/invoices/${id}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setInvoice(data.invoice);
          setSettings(data.settings);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="p-12 text-center text-xs text-[#647a73]">
        Préparation du document imprimable...
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="p-12 text-center text-sm">
        Facture introuvable.{" "}
        <Link href="/caisse" className="text-[#0b4f3a] underline">
          Retour à la caisse
        </Link>
      </div>
    );
  }

  const clinic = settings || {
    clinicName: "Grace Health",
    partnerName: "Shineway (Shinny)",
    tagline: "Centre de Santé & Bien-être Holistique",
    city: "Douala, Cameroun",
    address: "Rue Koloko, Bonapriso — Douala",
    phone: "+237 699 42 18 05",
    email: "contact@gracehealth-douala.cm",
    taxId: "NIU M042618920411K",
    invoiceFooter: "Merci de votre confiance.",
  };

  const statusMeta = INVOICE_STATUS_LABELS[invoice.status];

  return (
    <div className="space-y-6">
      {/* Barre de contrôle (masquée à l'impression) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#e2e9e6]">
        <div className="flex items-center gap-3">
          <Link
            href="/caisse"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#435752] hover:text-[#0b4f3a]"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour Caisse
          </Link>
          <span className="text-[#cbd6d2]">|</span>
          <span className="font-mono text-xs font-bold text-[#0b1815]">
            {invoice.invoiceNumber}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-[#eff3f1] border border-[#dce5e1]">
            <button
              type="button"
              onClick={() => setFormat("a4")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                format === "a4"
                  ? "bg-white text-[#0b1815] shadow-xs"
                  : "text-[#5d736c]"
              )}
            >
              <FileText className="w-3.5 h-3.5" />
              Facture A4
            </button>
            <button
              type="button"
              onClick={() => setFormat("ticket")}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                format === "ticket"
                  ? "bg-white text-[#0b1815] shadow-xs"
                  : "text-[#5d736c]"
              )}
            >
              <Receipt className="w-3.5 h-3.5" />
              Ticket / Reçu 80 mm
            </button>
          </div>

          <Button onClick={() => window.print()}>
            <Printer className="w-4 h-4" />
            Imprimer / PDF
          </Button>
        </div>
      </div>

      {/* Format A4 Professionnel */}
      {format === "a4" ? (
        <div className="print-a4 max-w-[820px] mx-auto bg-white rounded-2xl border border-[#dce5e1] shadow-lg p-8 sm:p-11 text-[#0b1815]">
          {/* En-tête */}
          <div className="flex items-start justify-between gap-6 pb-6 border-b-2 border-[#0b4f3a]">
            <div className="flex items-start gap-3.5">
              <BrandMark size={44} />
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#0b4f3a]">
                  {clinic.clinicName}
                </h1>
                <p className="text-xs font-semibold text-[#334842]">
                  {clinic.tagline} · Partenaire {clinic.partnerName}
                </p>
                <p className="text-[11px] text-[#647a73] mt-1">
                  {clinic.address} · {clinic.city}
                </p>
                <p className="text-[11px] text-[#647a73]">
                  Tél : {clinic.phone} · {clinic.email} · {clinic.taxId}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#647a73]">
                {invoice.balanceDue > 0
                  ? "Facture — Paiement Différé"
                  : "Facture Acquittée"}
              </p>
              <p className="text-lg font-extrabold font-mono text-[#0b1815] mt-0.5">
                {invoice.invoiceNumber}
              </p>
              <p className="text-xs text-[#647a73] mt-1">
                Émise le {formatDateTime(invoice.createdAt)}
              </p>
              {statusMeta && (
                <span
                  className={cn(
                    "inline-block mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                    statusMeta.badgeClass
                  )}
                >
                  {statusMeta.label}
                </span>
              )}
            </div>
          </div>

          {/* Bloc Patient & Visite */}
          <div className="grid grid-cols-2 gap-6 py-6 border-b border-[#e8efec] text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#647a73] mb-1.5">
                Facturé à
              </p>
              <p className="text-sm font-bold text-[#0b1815]">
                {invoice.patient.firstName} {invoice.patient.lastName}
              </p>
              <p className="text-[#435752] mt-0.5">
                Carnet N° :{" "}
                <span className="font-mono font-bold text-[#0b4f3a]">
                  {invoice.patient.carnetNumber}
                </span>
              </p>
              <p className="text-[#435752]">Tél : {invoice.patient.phone}</p>
              {invoice.patient.quarter && (
                <p className="text-[#647a73]">
                  Quartier : {invoice.patient.quarter}, Douala
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#647a73] mb-1.5">
                Références cliniques
              </p>
              {invoice.visit && (
                <p className="text-[#435752]">
                  Visite :{" "}
                  <span className="font-mono font-semibold">
                    {invoice.visit.visitCode}
                  </span>
                </p>
              )}
              {invoice.visit?.consultation?.specialist && (
                <p className="text-[#435752]">
                  Spécialiste : {invoice.visit.consultation.specialist.fullName}
                </p>
              )}
              {invoice.dueDate && invoice.balanceDue > 0 && (
                <p className="text-amber-800 font-bold mt-1">
                  Échéance convenue : {formatDate(invoice.dueDate)}
                </p>
              )}
            </div>
          </div>

          {/* Tableau des prestations & produits Shineway */}
          <div className="py-6">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-[#0b1815] text-[10px] font-bold uppercase tracking-wider text-[#435752]">
                  <th className="py-2.5">Désignation</th>
                  <th className="py-2.5 text-center">Quantité</th>
                  <th className="py-2.5 text-right">Prix Unitaire</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f1]">
                {invoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3">
                      <p className="font-semibold text-[#0b1815]">{item.label}</p>
                      <p className="text-[11px] text-[#647a73]">
                        {item.itemType === "CARNET"
                          ? "Frais de dossier / carnet clinique"
                          : `Produit Shineway${item.product?.sku ? ` · ${item.product.sku}` : ""}`}
                      </p>
                    </td>
                    <td className="py-3 text-center font-mono font-semibold">
                      {item.quantity}
                    </td>
                    <td className="py-3 text-right font-mono text-[#435752]">
                      {formatFCFA(item.unitPrice)}
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-[#0b1815]">
                      {formatFCFA(item.totalPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totaux & Versements */}
          <div className="grid sm:grid-cols-12 gap-6 pt-4 border-t border-[#e2e9e6]">
            <div className="sm:col-span-7 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#647a73] mb-2">
                Historique des versements reçus
              </p>
              {invoice.payments.length > 0 ? (
                <div className="space-y-1.5">
                  {invoice.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#f6f9f8] border border-[#e6eeea]"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#0b4f3a]">
                          {p.receiptNumber}
                        </span>
                        <span className="text-[#647a73]">
                          {" "}
                          · {formatDate(p.paidAt)} ·{" "}
                          {PAYMENT_METHOD_LABELS[p.method] || p.method}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-[#0b1815]">
                        {formatFCFA(p.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#647a73] italic">
                  Aucun versement enregistré — produits remis en paiement
                  différé.
                </p>
              )}
              {invoice.creditNotes && (
                <p className="mt-3 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2 rounded-lg">
                  Accord de crédit : {invoice.creditNotes}
                </p>
              )}
            </div>

            <div className="sm:col-span-5 space-y-2 text-xs">
              <div className="flex justify-between text-[#5d736c]">
                <span>Sous-total</span>
                <span className="font-mono">{formatFCFA(invoice.subtotal)}</span>
              </div>
              {invoice.discount > 0 && (
                <div className="flex justify-between text-[#5d736c]">
                  <span>Remise</span>
                  <span className="font-mono">
                    - {formatFCFA(invoice.discount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#d6e0dc] text-sm font-bold text-[#0b1815]">
                <span>Total Facture</span>
                <span className="font-mono">
                  {formatFCFA(invoice.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-800 font-semibold">
                <span>Total Encaissé</span>
                <span className="font-mono">
                  {formatFCFA(invoice.amountPaid)}
                </span>
              </div>
              <div
                className={cn(
                  "flex justify-between p-3 rounded-xl font-bold text-sm mt-2",
                  invoice.balanceDue > 0
                    ? "bg-amber-100 text-amber-950 border border-amber-300"
                    : "bg-[#e9f5ef] text-[#0b4f3a] border border-[#c3e2d2]"
                )}
              >
                <span>Reste à payer</span>
                <span className="font-mono">
                  {formatFCFA(invoice.balanceDue)}
                </span>
              </div>
            </div>
          </div>

          {/* Pied de page & Signatures */}
          <div className="mt-10 pt-6 border-t border-[#e8efec] flex items-end justify-between text-[11px] text-[#647a73]">
            <p className="max-w-md leading-relaxed">{clinic.invoiceFooter}</p>
            <div className="text-center min-w-[160px]">
              <p className="font-semibold text-[#0b1815] mb-10">
                La Caisse / Direction
              </p>
              <div className="border-t border-[#9fb0aa] pt-1">
                Cachet & Signature
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Format Ticket / Reçu 80mm */
        <div className="print-ticket max-w-[340px] mx-auto bg-white rounded-2xl border border-[#dce5e1] shadow-md p-6 font-mono text-[11px] text-[#0b1815]">
          <div className="text-center pb-3 border-b border-dashed border-[#9fb0aa]">
            <p className="text-sm font-extrabold uppercase tracking-wide">
              {clinic.clinicName}
            </p>
            <p className="text-[10px] text-[#435752]">
              Partenaire {clinic.partnerName}
            </p>
            <p className="text-[10px] text-[#647a73]">{clinic.address}</p>
            <p className="text-[10px] text-[#647a73]">Tél : {clinic.phone}</p>
          </div>

          <div className="py-3 border-b border-dashed border-[#9fb0aa] space-y-1">
            <div className="flex justify-between">
              <span>N° Facture :</span>
              <span className="font-bold">{invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Date :</span>
              <span>{formatDateTime(invoice.createdAt)}</span>
            </div>
            <div className="flex justify-between">
              <span>Patient :</span>
              <span className="font-bold">
                {invoice.patient.firstName} {invoice.patient.lastName}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Carnet :</span>
              <span>{invoice.patient.carnetNumber}</span>
            </div>
          </div>

          <div className="py-3 border-b border-dashed border-[#9fb0aa] space-y-2">
            {invoice.items.map((item) => (
              <div key={item.id}>
                <p className="font-bold">{item.label}</p>
                <div className="flex justify-between text-[#435752]">
                  <span>
                    {item.quantity} x {formatFCFA(item.unitPrice)}
                  </span>
                  <span className="font-bold text-[#0b1815]">
                    {formatFCFA(item.totalPrice)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="py-3 border-b border-dashed border-[#9fb0aa] space-y-1">
            {invoice.discount > 0 && (
              <div className="flex justify-between">
                <span>Remise :</span>
                <span>-{formatFCFA(invoice.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs font-extrabold">
              <span>TOTAL :</span>
              <span>{formatFCFA(invoice.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span>Payé :</span>
              <span>{formatFCFA(invoice.amountPaid)}</span>
            </div>
            <div className="flex justify-between font-extrabold">
              <span>RESTE À PAYER :</span>
              <span>{formatFCFA(invoice.balanceDue)}</span>
            </div>
            {invoice.dueDate && invoice.balanceDue > 0 && (
              <div className="flex justify-between text-[10px]">
                <span>Échéance :</span>
                <span>{formatDate(invoice.dueDate)}</span>
              </div>
            )}
          </div>

          <div className="pt-3 text-center text-[10px] text-[#5d736c] space-y-1">
            <p>
              Statut : {statusMeta?.label || invoice.status}
            </p>
            <p>Merci de votre visite chez {clinic.clinicName}.</p>
            <p>Prompt rétablissement.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InvoicePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-xs text-[#647a73]">
          Chargement du document...
        </div>
      }
    >
      <PrintDocumentContent id={id} />
    </Suspense>
  );
}
