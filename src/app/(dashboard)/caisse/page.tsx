"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Receipt,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  Clock,
  CreditCard,
  AlertTriangle,
  RefreshCw,
  ShoppingCart,
} from "lucide-react";
import {
  Card,
  PageHeader,
  Button,
  StatusPill,
  inputClass,
  labelClass,
} from "@/components/ui/Primitives";
import { formatFCFA, formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

interface ProductOption {
  id: string;
  sku: string;
  name: string;
  sellingPrice: number;
  stockQuantity: number;
  unit: string;
}

interface PatientOption {
  id: string;
  carnetNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
}

interface PendingVisit {
  id: string;
  visitCode: string;
  visitType: "CONSULTATION" | "DIRECT_PURCHASE";
  status: string;
  carnetPurchased: boolean;
  carnetFee: number;
  reason: string | null;
  checkedInAt: string;
  patient: PatientOption;
  consultation?: {
    id: string;
    diagnosis: string | null;
    specialist: { fullName: string };
    prescriptions: Array<{
      id: string;
      quantityPrescribed: number;
      dosage: string;
      priority: string;
      product: ProductOption;
    }>;
  } | null;
}

interface CartLine {
  key: string;
  itemType: "CARNET" | "PRODUCT";
  productId?: string;
  prescriptionItemId?: string;
  prescribedQty?: number;
  label: string;
  quantity: number;
  unitPrice: number;
  maxStock?: number;
}

function CaisseContent() {
  const searchParams = useSearchParams();
  const initialVisitId = searchParams.get("visitId");

  const [pendingVisits, setPendingVisits] = useState<PendingVisit[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [selectedVisit, setSelectedVisit] = useState<PendingVisit | null>(null);
  const [directPatientId, setDirectPatientId] = useState("");

  const [cart, setCart] = useState<CartLine[]>([]);
  const [addProductId, setAddProductId] = useState("");
  const [discount, setDiscount] = useState(0);

  // Paiement ou Crédit différé
  const [paymentMode, setPaymentMode] = useState<"FULL" | "DEFERRED">("FULL");
  const [amountPaidNow, setAmountPaidNow] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "ORANGE_MONEY" | "MTN_MOMO" | "BANK_TRANSFER"
  >("CASH");
  const [paymentReference, setPaymentReference] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [creditNotes, setCreditNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdInvoice, setCreatedInvoice] = useState<{
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    amountPaid: number;
    balanceDue: number;
  } | null>(null);

  const loadWorkspace = useCallback(async () => {
    const [vRes, pRes, ptRes] = await Promise.all([
      fetch("/api/visits?status=WAITING_PAYMENT", { cache: "no-store" }),
      fetch("/api/products", { cache: "no-store" }),
      fetch("/api/patients", { cache: "no-store" }),
    ]);

    if (pRes.ok) {
      const pData = await pRes.json();
      setProducts(pData.products || []);
      if (pData.products?.length > 0) {
        setAddProductId((curr) => curr || pData.products[0].id);
      }
    }
    if (ptRes.ok) {
      const ptData = await ptRes.json();
      setPatients(ptData.patients || []);
    }
    if (vRes.ok) {
      const vData = await vRes.json();
      const list: PendingVisit[] = vData.visits || [];
      setPendingVisits(list);
      if (initialVisitId) {
        const found = list.find((v) => v.id === initialVisitId);
        if (found) selectVisit(found);
      }
    }
  }, [initialVisitId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const selectVisit = (visit: PendingVisit) => {
    setSelectedVisit(visit);
    setDirectPatientId(visit.patient.id);
    setCreatedInvoice(null);
    setError("");
    setDiscount(0);
    setPaymentMode("FULL");

    const lines: CartLine[] = [];
    if (visit.carnetPurchased && visit.carnetFee > 0) {
      lines.push({
        key: `carnet-${visit.id}`,
        itemType: "CARNET",
        label: "Carnet de consultation Grace Health",
        quantity: 1,
        unitPrice: visit.carnetFee,
      });
    }

    if (visit.consultation?.prescriptions?.length) {
      for (const presc of visit.consultation.prescriptions) {
        const qty = Math.min(
          presc.quantityPrescribed,
          Math.max(1, presc.product.stockQuantity)
        );
        lines.push({
          key: `presc-${presc.id}`,
          itemType: "PRODUCT",
          productId: presc.product.id,
          prescriptionItemId: presc.id,
          prescribedQty: presc.quantityPrescribed,
          label: presc.product.name,
          quantity: presc.product.stockQuantity > 0 ? qty : 0,
          unitPrice: presc.product.sellingPrice,
          maxStock: presc.product.stockQuantity,
        });
      }
    }

    setCart(lines);
  };

  const startCounterSale = () => {
    setSelectedVisit(null);
    setCart([]);
    setDiscount(0);
    setPaymentMode("FULL");
    setCreatedInvoice(null);
    setError("");
    if (patients.length > 0 && !directPatientId) {
      setDirectPatientId(patients[0].id);
    }
  };

  const addProductToCart = () => {
    const product = products.find((p) => p.id === addProductId);
    if (!product) return;
    if (product.stockQuantity <= 0) {
      setError(`Stock épuisé pour ${product.name}.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find(
        (l) => l.productId === product.id && !l.prescriptionItemId
      );
      if (existing) {
        return prev.map((l) =>
          l.key === existing.key
            ? {
                ...l,
                quantity: Math.min(product.stockQuantity, l.quantity + 1),
              }
            : l
        );
      }
      return [
        ...prev,
        {
          key: `direct-${product.id}-${Date.now()}`,
          itemType: "PRODUCT",
          productId: product.id,
          label: product.name,
          quantity: 1,
          unitPrice: product.sellingPrice,
          maxStock: product.stockQuantity,
        },
      ];
    });
  };

  const activeCartLines = cart.filter((l) => l.quantity > 0);
  const subtotal = activeCartLines.reduce(
    (s, l) => s + l.quantity * l.unitPrice,
    0
  );
  const totalAmount = Math.max(0, subtotal - discount);
  const effectivePaidNow =
    paymentMode === "FULL"
      ? totalAmount
      : Math.min(totalAmount, Math.max(0, amountPaidNow));
  const balanceDue = Math.max(0, totalAmount - effectivePaidNow);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const patientId = selectedVisit?.patient.id || directPatientId;
    if (!patientId) {
      setError("Veuillez sélectionner un dossier ou un patient.");
      return;
    }
    if (activeCartLines.length === 0) {
      setError("Ajoutez au moins un article avec une quantité supérieure à 0.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          visitId: selectedVisit?.id || null,
          items: activeCartLines.map((l) => ({
            itemType: l.itemType,
            productId: l.productId || null,
            prescriptionItemId: l.prescriptionItemId || null,
            label: l.label,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
          })),
          discount,
          amountPaidNow: effectivePaidNow,
          paymentMethod,
          paymentReference: paymentReference || null,
          isDeferred: balanceDue > 0,
          dueDate: balanceDue > 0 ? dueDate : null,
          creditNotes: balanceDue > 0 ? creditNotes : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur lors de la validation en caisse.");
        return;
      }

      setCreatedInvoice(data.invoice);
      setSelectedVisit(null);
      setCart([]);
      setDiscount(0);
      setAmountPaidNow(0);
      setPaymentReference("");
      setCreditNotes("");
      await loadWorkspace();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Étape 03 · Caisse, Dispensation & Facturation"
        title="Encaissement & Remise des Médicaments"
        description="Encaissez les carnets et produits Shineway prescrits ou achetés directement, avec gestion intégrée des paiements différés (crédit) et impression double format."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={startCounterSale}>
              <ShoppingCart className="w-3.5 h-3.5" />
              Vente comptoir rapide
            </Button>
            <Button variant="outline" size="sm" onClick={loadWorkspace}>
              <RefreshCw className="w-3.5 h-3.5" />
              Actualiser
            </Button>
          </>
        }
      />

      {createdInvoice && (
        <Card className="p-5 bg-[#eff8f3] border-[#b8dfc9] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#0b4f3a] shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-[#0b4f3a]">
                Facture {createdInvoice.invoiceNumber} validée et stock Shineway
                mis à jour
              </p>
              <p className="text-xs text-[#2d5a48] mt-0.5">
                Total :{" "}
                <span className="font-mono font-bold">
                  {formatFCFA(createdInvoice.totalAmount)}
                </span>{" "}
                · Encaissé :{" "}
                <span className="font-mono font-bold">
                  {formatFCFA(createdInvoice.amountPaid)}
                </span>
                {createdInvoice.balanceDue > 0 && (
                  <>
                    {" "}
                    · Reste à payer (Crédit) :{" "}
                    <span className="font-mono font-bold text-amber-800">
                      {formatFCFA(createdInvoice.balanceDue)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/factures/${createdInvoice.id}/print?format=ticket`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#b8dfc9] text-xs font-semibold text-[#0b4f3a] hover:bg-[#e5f4ec]"
            >
              <Printer className="w-3.5 h-3.5" />
              Reçu 80 mm
            </Link>
            <Link
              href={`/factures/${createdInvoice.id}/print?format=a4`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b4f3a] text-white text-xs font-semibold hover:bg-[#093e2e]"
            >
              <Printer className="w-3.5 h-3.5" />
              Facture A4
            </Link>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* File en attente de règlement */}
        <Card className="xl:col-span-4 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e8efec] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0b1815]">
                Dossiers en attente caisse
              </h2>
              <p className="text-xs text-[#647a73]">
                {pendingVisits.length} patient(s) prêt(s) à régler
              </p>
            </div>
          </div>
          <div className="divide-y divide-[#eef3f1]">
            {pendingVisits.map((v) => {
              const isSelected = selectedVisit?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => selectVisit(v)}
                  className={cn(
                    "w-full px-5 py-4 text-left transition-colors cursor-pointer",
                    isSelected
                      ? "bg-[#eef7f2] border-l-4 border-l-[#0b4f3a]"
                      : "hover:bg-[#f9fbfa]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#0b1815]">
                      {v.patient.firstName} {v.patient.lastName}
                    </p>
                    <span className="font-mono text-[11px] text-[#647a73]">
                      {formatTime(v.checkedInAt)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5d736c] mt-0.5">
                    <span className="font-mono font-semibold text-[#0b4f3a]">
                      {v.patient.carnetNumber}
                    </span>{" "}
                    ·{" "}
                    {v.visitType === "CONSULTATION"
                      ? `Ordonnance (${v.consultation?.prescriptions.length ?? 0} prod.)`
                      : "Achat direct"}
                  </p>
                  {v.carnetPurchased && (
                    <p className="text-[11px] text-amber-700 font-medium mt-1">
                      + Carnet à facturer ({formatFCFA(v.carnetFee)})
                    </p>
                  )}
                </button>
              );
            })}

            {pendingVisits.length === 0 && (
              <div className="p-8 text-center text-xs text-[#647a73]">
                Aucun patient en attente depuis l&apos;accueil ou la consultation.
                Utilisez &laquo; Vente comptoir rapide &raquo; si besoin.
              </div>
            )}
          </div>
        </Card>

        {/* Panier & Facturation */}
        <Card className="xl:col-span-8 p-6">
          <form onSubmit={handleCheckout} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e8efec]">
              <div>
                <h2 className="text-base font-bold text-[#0b1815]">
                  {selectedVisit
                    ? `Facturation — ${selectedVisit.patient.firstName} ${selectedVisit.patient.lastName}`
                    : "Vente Comptoir Shineway"}
                </h2>
                <p className="text-xs text-[#647a73]">
                  {selectedVisit
                    ? `Visite ${selectedVisit.visitCode} · Carnet ${selectedVisit.patient.carnetNumber}`
                    : "Sélectionnez le patient et les produits Shineway à dispenser"}
                </p>
              </div>
              {selectedVisit?.consultation && (
                <StatusPill
                  label={`Prescrit par ${selectedVisit.consultation.specialist.fullName}`}
                  className="bg-teal-50 text-teal-800 border-teal-200"
                />
              )}
            </div>

            {error && (
              <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {!selectedVisit && (
              <div>
                <label className={labelClass}>Patient / Client</label>
                <select
                  value={directPatientId}
                  onChange={(e) => setDirectPatientId(e.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="">Sélectionner un patient...</option>
                  {patients.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.firstName} {pt.lastName} ({pt.carnetNumber}) — {pt.phone}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Ajout produit Shineway */}
            <div>
              <label className={labelClass}>
                Ajouter un produit Shineway (hors ordonnance ou achat direct)
              </label>
              <div className="flex gap-2">
                <select
                  value={addProductId}
                  onChange={(e) => setAddProductId(e.target.value)}
                  className={inputClass}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {formatFCFA(p.sellingPrice)} (Stock :{" "}
                      {p.stockQuantity})
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={addProductToCart}
                  className="shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter
                </Button>
              </div>
            </div>

            {/* Tableau des lignes */}
            <div className="rounded-xl border border-[#e2e9e6] overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f8faf9] border-b border-[#e8efec] text-[10px] font-bold uppercase tracking-wider text-[#647a73]">
                    <th className="py-2.5 px-4">Désignation</th>
                    <th className="py-2.5 px-3 text-right">P.U.</th>
                    <th className="py-2.5 px-3 text-center">Qté prise</th>
                    <th className="py-2.5 px-4 text-right">Sous-total</th>
                    <th className="py-2.5 px-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eef3f1]">
                  {cart.map((line, idx) => (
                    <tr
                      key={line.key}
                      className={cn(line.quantity === 0 && "opacity-50 bg-slate-50")}
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0b1815]">
                          {line.label}
                        </p>
                        {line.prescribedQty !== undefined && (
                          <p className="text-[11px] text-[#0f6b4e]">
                            Ordonnance : {line.prescribedQty} prescrit(s) · Mettre 0
                            si non acheté aujourd&apos;hui
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[#435752]">
                        {formatFCFA(line.unitPrice)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {line.itemType === "CARNET" ? (
                          <span className="font-mono font-bold">1</span>
                        ) : (
                          <input
                            type="number"
                            min={0}
                            max={line.maxStock ?? 99}
                            value={line.quantity}
                            onChange={(e) => {
                              const val = Math.max(
                                0,
                                Math.min(
                                  line.maxStock ?? 99,
                                  Number(e.target.value) || 0
                                )
                              );
                              setCart((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, quantity: val } : item
                                )
                              );
                            }}
                            className="w-16 h-8 px-2 rounded-lg border border-[#d6e0dc] text-center font-mono font-bold"
                          />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#0b1815]">
                        {formatFCFA(line.quantity * line.unitPrice)}
                      </td>
                      <td className="py-3 px-2 text-right">
                        {line.itemType === "PRODUCT" && !line.prescriptionItemId && (
                          <button
                            type="button"
                            onClick={() =>
                              setCart((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-1 rounded text-[#7c9089] hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {cart.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-xs text-[#647a73]"
                      >
                        Sélectionnez un patient en attente à gauche ou ajoutez des
                        produits Shineway ci-dessus.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Règlement & Crédit */}
            <div className="grid md:grid-cols-2 gap-5 pt-2">
              <div className="space-y-3.5">
                <label className={labelClass}>Modalité de règlement</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMode("FULL")}
                    className={cn(
                      "p-3 rounded-xl border text-left transition-all cursor-pointer",
                      paymentMode === "FULL"
                        ? "border-[#0b4f3a] bg-[#f1f9f5] ring-1 ring-[#0b4f3a]"
                        : "border-[#dce5e1]"
                    )}
                  >
                    <CreditCard className="w-4 h-4 text-[#0b4f3a] mb-1.5" />
                    <p className="text-xs font-bold text-[#0b1815]">
                      Paiement intégral
                    </p>
                    <p className="text-[11px] text-[#647a73]">Facture soldée</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMode("DEFERRED");
                      setAmountPaidNow(0);
                    }}
                    className={cn(
                      "p-3 rounded-xl border text-left transition-all cursor-pointer",
                      paymentMode === "DEFERRED"
                        ? "border-amber-600 bg-amber-50/70 ring-1 ring-amber-600"
                        : "border-[#dce5e1]"
                    )}
                  >
                    <Clock className="w-4 h-4 text-amber-700 mb-1.5" />
                    <p className="text-xs font-bold text-[#0b1815]">
                      Paiement différé
                    </p>
                    <p className="text-[11px] text-[#647a73]">
                      Prendre & payer plus tard
                    </p>
                  </button>
                </div>

                {paymentMode === "DEFERRED" && (
                  <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className={labelClass}>
                          Acompte versé (FCFA)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={totalAmount}
                          value={amountPaidNow}
                          onChange={(e) =>
                            setAmountPaidNow(Number(e.target.value) || 0)
                          }
                          className={`${inputClass} font-mono font-bold`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Date d&apos;échéance</label>
                        <input
                          type="date"
                          value={dueDate}
                          onChange={(e) => setDueDate(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div>
                      <label className={labelClass}>
                        Note / Accord de crédit
                      </label>
                      <input
                        type="text"
                        value={creditNotes}
                        onChange={(e) => setCreditNotes(e.target.value)}
                        placeholder="Ex. Solde prévu fin de mois par Orange Money"
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelClass}>Moyen de paiement</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(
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
                    <label className={labelClass}>Référence transaction</label>
                    <input
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="Optionnel (ex. ID MoMo)"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              {/* Récapitulatif financier */}
              <div className="p-5 rounded-2xl bg-[#f7faf9] border border-[#dce5e1] flex flex-col justify-between space-y-4">
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-[#5d736c]">
                    <span>Sous-total articles</span>
                    <span className="font-mono font-semibold text-[#0b1815]">
                      {formatFCFA(subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#5d736c]">
                    <span>Remise commerciale (FCFA)</span>
                    <input
                      type="number"
                      min={0}
                      max={subtotal}
                      value={discount}
                      onChange={(e) =>
                        setDiscount(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-28 h-8 px-2 rounded-lg border border-[#d6e0dc] bg-white text-right font-mono font-bold text-[#0b1815]"
                    />
                  </div>
                  <div className="pt-3 border-t border-[#dde7e3] flex items-center justify-between">
                    <span className="text-sm font-bold text-[#0b1815]">
                      Net à payer
                    </span>
                    <span className="text-xl font-extrabold font-mono text-[#0b4f3a]">
                      {formatFCFA(totalAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#334842]">
                    <span>Encaissé aujourd&apos;hui</span>
                    <span className="font-mono font-bold text-emerald-700">
                      {formatFCFA(effectivePaidNow)}
                    </span>
                  </div>
                  {balanceDue > 0 && (
                    <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-amber-100/70 text-amber-900 font-bold">
                      <span>Reste à payer (Créance)</span>
                      <span className="font-mono">
                        {formatFCFA(balanceDue)}
                      </span>
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting || activeCartLines.length === 0}
                  className="w-full"
                >
                  <Receipt className="w-4 h-4" />
                  {submitting
                    ? "Validation en cours..."
                    : balanceDue > 0
                      ? "Valider la remise à crédit"
                      : "Encaisser et générer la facture"}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function CaissePage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-xs text-[#647a73]">
          Chargement de l&apos;espace caisse...
        </div>
      }
    >
      <CaisseContent />
    </Suspense>
  );
}
