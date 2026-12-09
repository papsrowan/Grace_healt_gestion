"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Package,
  Plus,
  Truck,
  History,
  AlertTriangle,
  SlidersHorizontal,
  Search,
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
import {
  formatFCFA,
  formatDate,
  formatDateTime,
  STOCK_MOVEMENT_LABELS,
} from "@/lib/format";
import { cn } from "@/lib/cn";

interface ProductRow {
  id: string;
  sku: string;
  name: string;
  category: string;
  supplier: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  batchNumber: string | null;
  expiryDate: string | null;
}

interface StockMovementRow {
  id: string;
  type: string;
  quantityDelta: number;
  stockAfter: number;
  reference: string | null;
  notes: string | null;
  createdAt: string;
  product: { sku: string; name: string };
  performedBy?: { fullName: string } | null;
}

interface SupplierOrderRow {
  id: string;
  orderNumber: string;
  supplierName: string;
  totalCost: number;
  notes: string | null;
  receivedAt: string;
  receivedBy?: { fullName: string } | null;
  items: Array<{
    id: string;
    quantity: number;
    unitCost: number;
    product: { sku: string; name: string };
  }>;
}

export default function StocksPage() {
  const [tab, setTab] = useState<"inventory" | "orders" | "movements">(
    "inventory"
  );
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [movements, setMovements] = useState<StockMovementRow[]>([]);
  const [orders, setOrders] = useState<SupplierOrderRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Modales
  const [newProductOpen, setNewProductOpen] = useState(false);
  const [restockOpen, setRestockOpen] = useState(false);
  const [adjustProduct, setAdjustProduct] = useState<ProductRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Form Nouveau Produit
  const [productForm, setProductForm] = useState({
    sku: "",
    name: "",
    category: "Immunité & Vitalité",
    unit: "Flacon (60 gélules)",
    purchasePrice: 10000,
    sellingPrice: 16000,
    stockQuantity: 10,
    minStockLevel: 8,
    batchNumber: "",
    expiryDate: "",
  });

  // Form Livraison Shineway
  const [restockNotes, setRestockNotes] = useState("");
  const [restockLines, setRestockLines] = useState<
    Array<{
      productId: string;
      quantity: number;
      unitCost: number;
      batchNumber: string;
    }>
  >([]);

  // Form Ajustement
  const [adjustForm, setAdjustForm] = useState({
    type: "ADJUSTMENT" as "ADJUSTMENT" | "RETURN" | "EXPIRED",
    quantityDelta: -1,
    notes: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/stock", { cache: "no-store" }),
      ]);
      if (pRes.ok) {
        const pData = await pRes.json();
        setProducts(pData.products || []);
      }
      if (sRes.ok) {
        const sData = await sRes.json();
        setMovements(sData.movements || []);
        setOrders(sData.orders || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openRestockModal = () => {
    setError("");
    if (products.length > 0) {
      setRestockLines([
        {
          productId: products[0].id,
          quantity: 20,
          unitCost: products[0].purchasePrice,
          batchNumber: "",
        },
      ]);
    }
    setRestockOpen(true);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...productForm,
          expiryDate: productForm.expiryDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur création produit.");
        return;
      }
      setNewProductOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "RESTOCK_SHINEWAY",
          supplierName: "Shineway (Shinny) — Dépôt Douala",
          notes: restockNotes,
          items: restockLines,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur enregistrement réception.");
        return;
      }
      setRestockOpen(false);
      setRestockNotes("");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustProduct) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADJUSTMENT",
          productId: adjustProduct.id,
          type: adjustForm.type,
          quantityDelta: adjustForm.quantityDelta,
          notes: adjustForm.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur ajustement stock.");
        return;
      }
      setAdjustProduct(null);
      setAdjustForm({ type: "ADJUSTMENT", quantityDelta: -1, notes: "" });
      await load();
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase())
  );

  const lowStockCount = products.filter(
    (p) => p.stockQuantity <= p.minStockLevel
  ).length;
  const totalRetailValue = products.reduce(
    (s, p) => s + p.stockQuantity * p.sellingPrice,
    0
  );
  const totalUnits = products.reduce((s, p) => s + p.stockQuantity, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Logistique & Partenariat Fournisseur"
        title="Stocks & Approvisionnements Shineway (Shinny)"
        description="Pilotez votre inventaire en temps réel, réceptionnez les livraisons Shineway et contrôlez chaque entrée ou sortie de médicament."
        actions={
          <>
            <Button variant="outline" onClick={() => setNewProductOpen(true)}>
              <Plus className="w-4 h-4" />
              Nouveau produit
            </Button>
            <Button onClick={openRestockModal}>
              <Truck className="w-4 h-4" />
              Réception Shineway
            </Button>
          </>
        }
      />

      {/* KPIs Stock */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs font-semibold text-[#5d736c]">
            Références & Unités en Stock
          </p>
          <p className="text-2xl font-extrabold font-mono text-[#0b1815] mt-1">
            {totalUnits}{" "}
            <span className="text-xs font-sans font-medium text-[#647a73]">
              unités ({products.length} réf.)
            </span>
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-[#5d736c]">
            Valeur Marchande (Vente)
          </p>
          <p className="text-2xl font-extrabold font-mono text-[#0b4f3a] mt-1">
            {formatFCFA(totalRetailValue)}
          </p>
        </Card>
        <Card
          className={cn(
            "p-5",
            lowStockCount > 0 && "border-amber-200 bg-amber-50/40"
          )}
        >
          <p className="text-xs font-semibold text-amber-900">
            Alertes Stock Critique
          </p>
          <p className="text-2xl font-extrabold font-mono text-amber-800 mt-1">
            {lowStockCount}
          </p>
        </Card>
      </div>

      {/* Onglets */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "inventory", label: "Inventaire Shineway", icon: Package },
          { key: "orders", label: `Réceptions (${orders.length})`, icon: Truck },
          {
            key: "movements",
            label: `Journal des mouvements (${movements.length})`,
            icon: History,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() =>
                setTab(item.key as "inventory" | "orders" | "movements")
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

      {/* Tab 1 : Inventaire */}
      {tab === "inventory" && (
        <Card className="overflow-hidden">
          <div className="p-4 sm:px-6 border-b border-[#e8efec]">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#7e938c] absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer par nom Shineway, SKU ou catégorie..."
                className={`${inputClass} pl-10`}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f8faf9] border-b border-[#e8efec] text-[10px] font-bold uppercase tracking-wider text-[#647a73]">
                  <th className="py-3 px-6">Produit Shineway</th>
                  <th className="py-3 px-4">Catégorie & Lot</th>
                  <th className="py-3 px-4 text-right">Achat / Vente</th>
                  <th className="py-3 px-4 text-center">Stock Actuel</th>
                  <th className="py-3 px-4">Péremption</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f1]">
                {filteredProducts.map((p) => {
                  const isLow = p.stockQuantity <= p.minStockLevel;
                  return (
                    <tr key={p.id} className="hover:bg-[#f9fbfa]">
                      <td className="py-3.5 px-6">
                        <p className="font-bold text-[#0b1815]">{p.name}</p>
                        <p className="font-mono text-[11px] text-[#647a73]">
                          {p.sku} · {p.unit}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[#334842]">{p.category}</p>
                        <p className="font-mono text-[11px] text-[#647a73]">
                          Lot : {p.batchNumber || "—"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono">
                        <p className="font-bold text-[#0b1815]">
                          {formatFCFA(p.sellingPrice)}
                        </p>
                        <p className="text-[11px] text-[#647a73]">
                          Achat : {formatFCFA(p.purchasePrice)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <StatusPill
                          label={`${p.stockQuantity} (min ${p.minStockLevel})`}
                          className={cn(
                            "font-mono font-bold",
                            p.stockQuantity === 0
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : isLow
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-emerald-50 text-emerald-800 border-emerald-200"
                          )}
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#5d736c]">
                        {formatDate(p.expiryDate)}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustProduct(p);
                            setError("");
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#d6e0dc] text-xs font-semibold text-[#334842] hover:bg-[#eff3f1] cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          Ajuster
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {!loading && filteredProducts.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-[#647a73]"
                    >
                      Aucun produit trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Tab 2 : Réceptions Shineway */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orders.map((ord) => (
            <Card key={ord.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e8efec]">
                <div>
                  <span className="font-mono text-sm font-bold text-[#0b4f3a]">
                    {ord.orderNumber}
                  </span>
                  <p className="text-xs text-[#647a73]">
                    {ord.supplierName} · Reçu le {formatDateTime(ord.receivedAt)}
                    {ord.receivedBy ? ` par ${ord.receivedBy.fullName}` : ""}
                  </p>
                </div>
                <span className="font-mono text-sm font-extrabold text-[#0b1815]">
                  {formatFCFA(ord.totalCost)}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {ord.items.map((item) => (
                  <span
                    key={item.id}
                    className="px-2.5 py-1 rounded-lg bg-[#f4f8f6] border border-[#dce6e1] text-xs text-[#334842]"
                  >
                    <strong className="font-mono text-[#0b4f3a]">
                      +{item.quantity}
                    </strong>{" "}
                    {item.product.name}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tab 3 : Mouvements */}
      {tab === "movements" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f8faf9] border-b border-[#e8efec] text-[10px] font-bold uppercase tracking-wider text-[#647a73]">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4">Produit</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-center">Variation</th>
                  <th className="py-3 px-4 text-center">Stock Après</th>
                  <th className="py-3 px-6">Référence & Motif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef3f1]">
                {movements.map((m) => {
                  const st = STOCK_MOVEMENT_LABELS[m.type];
                  return (
                    <tr key={m.id} className="hover:bg-[#f9fbfa]">
                      <td className="py-3 px-6 font-mono text-[#5d736c]">
                        {formatDateTime(m.createdAt)}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#0b1815]">
                          {m.product.name}
                        </p>
                        <p className="font-mono text-[11px] text-[#647a73]">
                          {m.product.sku}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        {st && (
                          <StatusPill label={st.label} className={st.badgeClass} />
                        )}
                      </td>
                      <td
                        className={cn(
                          "py-3 px-4 text-center font-mono font-bold",
                          m.quantityDelta > 0
                            ? "text-emerald-700"
                            : "text-rose-700"
                        )}
                      >
                        {m.quantityDelta > 0
                          ? `+${m.quantityDelta}`
                          : m.quantityDelta}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-[#0b1815]">
                        {m.stockAfter}
                      </td>
                      <td className="py-3 px-6 text-[#435752]">
                        {m.reference ? (
                          <span className="font-mono font-semibold mr-1.5">
                            {m.reference}
                          </span>
                        ) : null}
                        {m.notes || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modale Nouveau Produit */}
      <Modal
        open={newProductOpen}
        onClose={() => setNewProductOpen(false)}
        title="Ajouter un produit Shineway"
        subtitle="Enregistrez une nouvelle référence au catalogue Grace Health."
      >
        <form onSubmit={handleCreateProduct} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Code SKU *</label>
              <input
                required
                value={productForm.sku}
                onChange={(e) =>
                  setProductForm({ ...productForm, sku: e.target.value })
                }
                placeholder="SHW-013"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Catégorie *</label>
              <input
                required
                value={productForm.category}
                onChange={(e) =>
                  setProductForm({ ...productForm, category: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Nom commercial Shineway *</label>
            <input
              required
              value={productForm.name}
              onChange={(e) =>
                setProductForm({ ...productForm, name: e.target.value })
              }
              placeholder="Ex. Shineway Vita-Cell"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Prix d&apos;achat (FCFA)</label>
              <input
                type="number"
                min={0}
                value={productForm.purchasePrice}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    purchasePrice: Number(e.target.value) || 0,
                  })
                }
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Prix de vente (FCFA)</label>
              <input
                type="number"
                min={0}
                value={productForm.sellingPrice}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    sellingPrice: Number(e.target.value) || 0,
                  })
                }
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Stock initial</label>
              <input
                type="number"
                min={0}
                value={productForm.stockQuantity}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    stockQuantity: Number(e.target.value) || 0,
                  })
                }
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Seuil alerte</label>
              <input
                type="number"
                min={0}
                value={productForm.minStockLevel}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    minStockLevel: Number(e.target.value) || 0,
                  })
                }
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Péremption</label>
              <input
                type="date"
                value={productForm.expiryDate}
                onChange={(e) =>
                  setProductForm({ ...productForm, expiryDate: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setNewProductOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement..." : "Ajouter au catalogue"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modale Réception Shineway */}
      <Modal
        open={restockOpen}
        onClose={() => setRestockOpen(false)}
        title="Enregistrer une réception Shineway (Shinny)"
        subtitle="Les quantités saisies seront ajoutées automatiquement au stock disponible."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleRestockSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div className="space-y-3">
            {restockLines.map((line, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2 items-end p-3 rounded-xl bg-[#f7faf9] border border-[#e2e9e6]"
              >
                <div className="col-span-5">
                  <label className={labelClass}>Produit</label>
                  <select
                    value={line.productId}
                    onChange={(e) => {
                      const prod = products.find((p) => p.id === e.target.value);
                      setRestockLines((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? {
                                ...r,
                                productId: e.target.value,
                                unitCost: prod?.purchasePrice ?? r.unitCost,
                              }
                            : r
                        )
                      );
                    }}
                    className={inputClass}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className={labelClass}>Qté</label>
                  <input
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) =>
                      setRestockLines((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, quantity: Number(e.target.value) || 1 }
                            : r
                        )
                      )
                    }
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="col-span-3">
                  <label className={labelClass}>Coût unit.</label>
                  <input
                    type="number"
                    min={0}
                    value={line.unitCost}
                    onChange={(e) =>
                      setRestockLines((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, unitCost: Number(e.target.value) || 0 }
                            : r
                        )
                      )
                    }
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div className="col-span-2">
                  <label className={labelClass}>Lot</label>
                  <input
                    value={line.batchNumber}
                    onChange={(e) =>
                      setRestockLines((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, batchNumber: e.target.value } : r
                        )
                      )
                    }
                    placeholder="SH-26"
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              if (products.length > 0) {
                setRestockLines((prev) => [
                  ...prev,
                  {
                    productId: products[0].id,
                    quantity: 10,
                    unitCost: products[0].purchasePrice,
                    batchNumber: "",
                  },
                ]);
              }
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            Ajouter une ligne
          </Button>

          <div>
            <label className={labelClass}>Note de livraison</label>
            <input
              value={restockNotes}
              onChange={(e) => setRestockNotes(e.target.value)}
              placeholder="Ex. Bordereau de livraison Shineway Douala..."
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRestockOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Validation..." : "Valider la réception"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modale Ajustement Stock */}
      <Modal
        open={adjustProduct !== null}
        onClose={() => setAdjustProduct(null)}
        title={`Ajustement de stock — ${adjustProduct?.name || ""}`}
        subtitle={`Stock actuel : ${adjustProduct?.stockQuantity ?? 0}`}
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Type de mouvement</label>
              <select
                value={adjustForm.type}
                onChange={(e) =>
                  setAdjustForm({
                    ...adjustForm,
                    type: e.target.value as
                      | "ADJUSTMENT"
                      | "RETURN"
                      | "EXPIRED",
                  })
                }
                className={inputClass}
              >
                <option value="ADJUSTMENT">Ajustement inventaire</option>
                <option value="RETURN">Retour patient (+)</option>
                <option value="EXPIRED">Produit périmé / Retrait (-)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Variation (+/-)</label>
              <input
                type="number"
                required
                value={adjustForm.quantityDelta}
                onChange={(e) =>
                  setAdjustForm({
                    ...adjustForm,
                    quantityDelta: Number(e.target.value) || 0,
                  })
                }
                className={`${inputClass} font-mono font-bold`}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Justification obligatoire *</label>
            <input
              required
              value={adjustForm.notes}
              onChange={(e) =>
                setAdjustForm({ ...adjustForm, notes: e.target.value })
              }
              placeholder="Ex. Inventaire physique mensuel ou boîte endommagée"
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdjustProduct(null)}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Application..." : "Appliquer l'ajustement"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
