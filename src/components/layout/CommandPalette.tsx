"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  User,
  Package,
  FileText,
  ArrowRight,
  X,
} from "lucide-react";
import { formatFCFA } from "@/lib/format";

interface SearchResult {
  patients: Array<{
    id: string;
    carnetNumber: string;
    firstName: string;
    lastName: string;
    phone: string;
    quarter: string | null;
  }>;
  products: Array<{
    id: string;
    sku: string;
    name: string;
    category: string;
    sellingPrice: number;
    stockQuantity: number;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    status: string;
    totalAmount: number;
    balanceDue: number;
    patient: { firstName: string; lastName: string };
  }>;
}

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult>({
    patients: [],
    products: [],
    invoices: [],
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults({ patients: [], products: [], invoices: [] });
      return;
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults({ patients: [], products: [], invoices: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!open) return null;

  const hasResults =
    results.patients.length > 0 ||
    results.products.length > 0 ||
    results.invoices.length > 0;

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[#0b1815]/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-[#d6e0dc] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#e6eeea]">
          <Search className="w-4 h-4 text-[#0f6b4e] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un patient, N° de carnet, facture ou produit Shineway..."
            className="w-full text-sm text-[#0b1815] placeholder:text-[#8ea09a] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#6c807a] hover:bg-[#eff3f1]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {query.trim().length < 2 && (
            <div className="px-3 py-8 text-center text-xs text-[#6c807a]">
              Saisissez au moins 2 caractères : nom du patient, numéro de carnet
              (ex. <span className="font-mono text-[#0b1815]">GH-2026</span>),
              facture (<span className="font-mono text-[#0b1815]">FAC-</span>) ou
              produit Shineway.
            </div>
          )}

          {query.trim().length >= 2 && loading && (
            <div className="px-3 py-6 text-center text-xs text-[#6c807a]">
              Recherche en cours...
            </div>
          )}

          {query.trim().length >= 2 && !loading && !hasResults && (
            <div className="px-3 py-8 text-center text-xs text-[#6c807a]">
              Aucun résultat trouvé pour &laquo; {query} &raquo;.
            </div>
          )}

          {results.patients.length > 0 && (
            <div>
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6c807a]">
                Patients & Carnets
              </p>
              <div className="space-y-1">
                {results.patients.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => navigate(`/patients/${p.id}`)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#f2f7f5] text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#0f6b4e] flex items-center justify-center">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#0b1815]">
                          {p.firstName} {p.lastName}
                        </p>
                        <p className="text-xs text-[#647a73]">
                          <span className="font-mono">{p.carnetNumber}</span> ·{" "}
                          {p.phone}
                          {p.quarter ? ` · ${p.quarter}` : ""}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8ea09a]" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.invoices.length > 0 && (
            <div>
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6c807a]">
                Factures & Reçus
              </p>
              <div className="space-y-1">
                {results.invoices.map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => navigate(`/factures/${inv.id}/print`)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#f2f7f5] text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#0b1815] font-mono">
                          {inv.invoiceNumber}
                        </p>
                        <p className="text-xs text-[#647a73]">
                          {inv.patient.firstName} {inv.patient.lastName} · Total{" "}
                          {formatFCFA(inv.totalAmount)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#0b4f3a]">
                      {inv.balanceDue > 0
                        ? `Reste ${formatFCFA(inv.balanceDue)}`
                        : "Soldée"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.products.length > 0 && (
            <div>
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6c807a]">
                Catalogue Shineway
              </p>
              <div className="space-y-1">
                {results.products.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => navigate("/stocks")}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#f2f7f5] text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                        <Package className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#0b1815]">
                          {prod.name}
                        </p>
                        <p className="text-xs text-[#647a73]">
                          <span className="font-mono">{prod.sku}</span> ·{" "}
                          {prod.category}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-mono font-semibold text-[#0b1815]">
                        {formatFCFA(prod.sellingPrice)}
                      </p>
                      <p className="text-[11px] text-[#647a73]">
                        Stock : {prod.stockQuantity}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
