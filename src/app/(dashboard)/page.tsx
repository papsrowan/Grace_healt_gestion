"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  Banknote,
  Clock,
  Activity,
  Package,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  CheckCircle2,
  Stethoscope,
  Receipt,
  Users,
  ShieldAlert,
} from "lucide-react";
import {
  Card,
  PageHeader,
  StatusPill,
  Button,
} from "@/components/ui/Primitives";
import {
  formatFCFA,
  formatDate,
  formatTime,
  VISIT_STATUS_LABELS,
} from "@/lib/format";

interface DashboardData {
  liveQueue: {
    waitingConsultation: number;
    inConsultation: number;
    waitingPayment: number;
    completedToday: number;
  };
  kpis: {
    totalPatients: number;
    grossRevenue: number;
    totalDiscounts: number;
    netRevenue: number;
    netMargin: number;
    netMarginRate: number;
    totalInvoiced: number;
    totalCollected: number;
    totalReceivables: number;
    overdueAmount: number;
    overdueCount: number;
    todayCollected: number;
    consultationCount: number;
    directPurchaseCount: number;
    prescriptionConversionRate: number;
    stockRetailValue: number;
    stockPurchaseValue: number;
    lowStockCount: number;
    expiringCount: number;
    totalProducts: number;
  };
  revenueSeries: Array<{
    date: string;
    label: string;
    facture: number;
    encaisse: number;
  }>;
  visitBreakdown: Array<{ name: string; value: number }>;
  topPrescribedProducts: Array<{
    name: string;
    sku: string;
    prescribed: number;
    purchased: number;
  }>;
  specialistPerformance: Array<{
    id: string;
    fullName: string;
    specialty: string;
    consultations: number;
    prescriptions: number;
  }>;
  alerts: {
    lowStock: Array<{
      id: string;
      sku: string;
      name: string;
      stockQuantity: number;
      minStockLevel: number;
    }>;
    overdueInvoices: Array<{
      id: string;
      invoiceNumber: string;
      patientId: string;
      patientName: string;
      carnetNumber: string;
      phone: string;
      balanceDue: number;
      dueDate: string | null;
    }>;
  };
  recentActivities: Array<{
    id: string;
    visitCode: string;
    visitType: string;
    status: string;
    checkedInAt: string;
    patientId: string;
    patientName: string;
    carnetNumber: string;
    invoice?: {
      invoiceNumber: string;
      totalAmount: number;
      balanceDue: number;
      status: string;
    } | null;
  }>;
}

const PIE_COLORS = ["#0b4f3a", "#10b981"];

export default function ExecutiveDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-sm text-[#647a73]">
        Chargement de la vision 360° Grace Health Douala...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-16 text-center text-sm text-rose-700">
        Impossible de charger les indicateurs de la clinique.
      </div>
    );
  }

  const { kpis, liveQueue } = data;
  const collectionRate =
    kpis.totalInvoiced > 0
      ? Math.round((kpis.totalCollected / kpis.totalInvoiced) * 100)
      : 100;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Grace Health Douala · Partenaire Shineway (Shinny)"
        title="Tableau de Bord Administrateur 360°"
        description="Supervision intégrale en temps réel : flux des patients dans le centre, trésorerie encaissée, créances différées, adhérence aux prescriptions et stocks Shineway."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5" />
              Actualiser
            </Button>
            <Link href="/accueil">
              <Button size="sm">Enregistrer un patient</Button>
            </Link>
          </>
        }
      />

      {/* Bandeau Flux Patient Temps Réel (De l'accueil à la sortie) */}
      <div className="rounded-2xl bg-[#072e22] text-white p-5 sm:p-6 shadow-md shadow-emerald-950/15">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-200">
              Flux Clinique en Direct — De l&apos;Arrivée à la Sortie
            </h2>
          </div>
          <span className="text-xs font-mono text-emerald-100/80">
            Encaissé aujourd&apos;hui :{" "}
            <strong className="text-white">
              {formatFCFA(kpis.todayCollected)}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: "Attente Machine",
              value: liveQueue.waitingConsultation,
              sub: "Carnet validé à l'accueil",
              href: "/consultations",
              icon: Clock,
            },
            {
              label: "En Consultation",
              value: liveQueue.inConsultation,
              sub: "Devant le spécialiste",
              href: "/consultations",
              icon: Stethoscope,
            },
            {
              label: "Passage Caisse",
              value: liveQueue.waitingPayment,
              sub: "Ordonnance ou achat direct",
              href: "/caisse",
              icon: Receipt,
            },
            {
              label: "Sortis Aujourd'hui",
              value: liveQueue.completedToday,
              sub: "Facturés & dispensés",
              href: "/accueil",
              icon: CheckCircle2,
            },
          ].map((stage) => {
            const Icon = stage.icon;
            return (
              <Link
                key={stage.label}
                href={stage.href}
                className="group p-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 transition-all flex items-start justify-between"
              >
                <div>
                  <p className="text-[11px] font-medium text-emerald-200/85">
                    {stage.label}
                  </p>
                  <p className="text-3xl font-extrabold font-mono mt-1 tracking-tight">
                    {stage.value}
                  </p>
                  <p className="text-[11px] text-emerald-100/65 mt-1">
                    {stage.sub}
                  </p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-white/10 text-emerald-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Icon className="w-4 h-4" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Grille KPIs Financiers & Opérationnels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <Card className="p-5 border-[#c5dfd2] bg-gradient-to-br from-white to-[#f3faf6]">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#0b4f3a]">
              Chiffre d&apos;Affaires Net
            </p>
            <div className="w-9 h-9 rounded-xl bg-[#0b4f3a] text-white flex items-center justify-center shadow-xs">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold font-mono text-[#0b1815] mt-2 tracking-tight">
            {formatFCFA(kpis.netRevenue)}
          </p>
          <div className="mt-3 pt-3 border-t border-[#dfece6] flex items-center justify-between text-[11px] gap-2">
            <span className="text-[#5d736c] truncate">
              Marge :{" "}
              <span className="font-mono font-semibold text-[#0b4f3a]">
                {formatFCFA(kpis.netMargin)}
              </span>
            </span>
            <span className="font-mono font-bold text-[#0b4f3a] shrink-0">
              {kpis.netMarginRate}%
            </span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#5d736c]">
              Trésorerie Encaissée
            </p>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0b4f3a] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold font-mono text-[#0b1815] mt-2 tracking-tight">
            {formatFCFA(kpis.totalCollected)}
          </p>
          <div className="mt-3 pt-3 border-t border-[#eef3f1] flex items-center justify-between text-[11px]">
            <span className="text-[#647a73]">
              Facturé : <span className="font-mono">{formatFCFA(kpis.totalInvoiced)}</span>
            </span>
            <span className="font-mono font-bold text-emerald-700">
              {collectionRate}%
            </span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#5d736c]">
              Créances Clients (Crédit)
            </p>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold font-mono text-[#0b1815] mt-2 tracking-tight">
            {formatFCFA(kpis.totalReceivables)}
          </p>
          <div className="mt-3 pt-3 border-t border-[#eef3f1] flex items-center justify-between text-[11px]">
            <span className="text-rose-700 font-semibold">
              {kpis.overdueCount} échue(s) ({formatFCFA(kpis.overdueAmount)})
            </span>
            <Link
              href="/creances"
              className="text-[#0b4f3a] font-semibold inline-flex items-center hover:underline"
            >
              Recouvrer
              <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </Link>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#5d736c]">
              Conversion Prescription → Achat
            </p>
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold font-mono text-[#0b1815] mt-2 tracking-tight">
            {kpis.prescriptionConversionRate}%
          </p>
          <div className="mt-3 pt-3 border-t border-[#eef3f1] flex items-center justify-between text-[11px] text-[#647a73]">
            <span>{kpis.consultationCount} consultations</span>
            <span>{kpis.totalPatients} patients actifs</span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <p className="text-xs font-semibold text-[#5d736c]">
              Valorisation Stock Shineway
            </p>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold font-mono text-[#0b1815] mt-2 tracking-tight">
            {formatFCFA(kpis.stockRetailValue)}
          </p>
          <div className="mt-3 pt-3 border-t border-[#eef3f1] flex items-center justify-between text-[11px]">
            <span className="text-amber-700 font-semibold">
              {kpis.lowStockCount} alerte(s) stock bas
            </span>
            <Link
              href="/stocks"
              className="text-[#0b4f3a] font-semibold inline-flex items-center hover:underline"
            >
              Inventaire
              <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Graphiques analytiques */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Revenus Facturés vs Encaissés */}
        <Card className="xl:col-span-8 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="text-sm font-bold text-[#0b1815]">
                Activité Financière — 10 derniers jours
              </h3>
              <p className="text-xs text-[#647a73]">
                Comparaison entre chiffre d&apos;affaires facturé et encaissements
                réels (FCFA)
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-medium text-[#5d736c]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0b4f3a]" />
                Encaissé
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#94d3b8]" />
                Facturé
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data.revenueSeries}
                margin={{ top: 5, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="encaisseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0b4f3a" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0b4f3a" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="factureGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e8efec"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#647a73" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#647a73" }}
                  tickFormatter={(v) =>
                    v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`
                  }
                />
                <Tooltip
                  formatter={(value: number) => formatFCFA(value)}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #d6e0dc",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="facture"
                  name="Facturé"
                  stroke="#6ee7b7"
                  strokeWidth={2}
                  fill="url(#factureGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="encaisse"
                  name="Encaissé"
                  stroke="#0b4f3a"
                  strokeWidth={2.5}
                  fill="url(#encaisseGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Répartition Consultations vs Achats directs */}
        <Card className="xl:col-span-4 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#0b1815]">
              Répartition des Visites (30 j)
            </h3>
            <p className="text-xs text-[#647a73]">
              Consultations sur machine vs Achats directs au comptoir
            </p>
          </div>

          <div className="h-[200px] w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.visitBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {data.visitBreakdown.map((_, i) => (
                    <Cell
                      key={i}
                      fill={PIE_COLORS[i % PIE_COLORS.length]}
                      strokeWidth={0}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#eef3f1] text-xs">
            {data.visitBreakdown.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#435752]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-mono font-bold text-[#0b1815]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Prescrits vs Achetés + Spécialistes + Alertes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-7 p-6">
          <div className="mb-5">
            <h3 className="text-sm font-bold text-[#0b1815]">
              Produits Shineway — Prescrits vs Réellement Achetés
            </h3>
            <p className="text-xs text-[#647a73]">
              Visualisation de l&apos;adhérence thérapeutique par médicament
            </p>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.topPrescribedProducts}
                margin={{ top: 5, right: 12, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e8efec"
                />
                <XAxis
                  dataKey="sku"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#647a73" }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#647a73" }}
                />
                <Tooltip
                  labelFormatter={(label) => {
                    const found = data.topPrescribedProducts.find(
                      (p) => p.sku === label
                    );
                    return found ? `${found.name} (${found.sku})` : label;
                  }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #d6e0dc",
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="prescribed"
                  name="Prescrits"
                  fill="#0b4f3a"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="purchased"
                  name="Achetés"
                  fill="#34d399"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Alertes Prioritaires Direction */}
        <Card className="xl:col-span-5 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0b1815] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              Alertes Prioritaires Clinique
            </h3>
          </div>

          {/* Créances échues */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-rose-700">
              <span>Créances à échéance dépassée</span>
              <Link href="/creances" className="hover:underline">
                Voir tout
              </Link>
            </div>
            {data.alerts.overdueInvoices.length > 0 ? (
              <div className="space-y-2">
                {data.alerts.overdueInvoices.map((inv) => (
                  <Link
                    key={inv.id}
                    href="/creances"
                    className="flex items-center justify-between p-3 rounded-xl bg-rose-50/70 border border-rose-200 hover:bg-rose-50 transition-colors"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0b1815]">
                        {inv.patientName}
                      </p>
                      <p className="text-[11px] text-rose-800">
                        <span className="font-mono">{inv.invoiceNumber}</span> ·
                        Échéance {formatDate(inv.dueDate)}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-extrabold text-rose-700">
                      {formatFCFA(inv.balanceDue)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#647a73] bg-[#f6f9f8] p-3 rounded-xl">
                Aucune créance en retard d&apos;échéance.
              </p>
            )}
          </div>

          {/* Stocks bas Shineway */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-amber-700">
              <span>Alertes Rupture Stock Shineway</span>
              <Link href="/stocks" className="hover:underline">
                Réapprovisionner
              </Link>
            </div>
            {data.alerts.lowStock.length > 0 ? (
              <div className="space-y-2">
                {data.alerts.lowStock.map((p) => (
                  <Link
                    key={p.id}
                    href="/stocks"
                    className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 border border-amber-200 hover:bg-amber-50 transition-colors"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#0b1815]">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-amber-900 font-mono">
                        {p.sku} · Seuil min : {p.minStockLevel}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-amber-200/70 text-amber-950 font-mono text-xs font-bold">
                      Reste {p.stockQuantity}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#647a73] bg-[#f6f9f8] p-3 rounded-xl">
                Tous les stocks Shineway sont au-dessus du seuil d&apos;alerte.
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Activité Récente & Performance Spécialistes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <Card className="xl:col-span-8 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e8efec] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0b1815]">
              Journal des Passages Récents
            </h3>
            <Link
              href="/accueil"
              className="text-xs font-semibold text-[#0b4f3a] hover:underline"
            >
              Ouvrir la file
            </Link>
          </div>
          <div className="divide-y divide-[#eef3f1]">
            {data.recentActivities.map((act) => {
              const st = VISIT_STATUS_LABELS[act.status];
              return (
                <div
                  key={act.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#f9fbfa]"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/patients/${act.patientId}`}
                      className="text-xs font-bold text-[#0b1815] hover:text-[#0b4f3a]"
                    >
                      {act.patientName}
                    </Link>
                    <p className="text-[11px] text-[#647a73]">
                      <span className="font-mono">{act.carnetNumber}</span> ·{" "}
                      {act.visitType === "CONSULTATION"
                        ? "Consultation"
                        : "Achat direct"}{" "}
                      · {formatTime(act.checkedInAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {act.invoice && (
                      <span className="font-mono text-xs font-bold text-[#0b1815]">
                        {formatFCFA(act.invoice.totalAmount)}
                      </span>
                    )}
                    {st && (
                      <StatusPill
                        label={st.label}
                        className={st.badgeClass}
                        dotClass={st.dotClass}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="xl:col-span-4 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-[#0b4f3a]" />
            <h3 className="text-sm font-bold text-[#0b1815]">
              Activité des Spécialistes
            </h3>
          </div>
          <div className="space-y-3">
            {data.specialistPerformance.map((sp) => (
              <div
                key={sp.id}
                className="p-3.5 rounded-xl border border-[#e2e9e6] bg-[#fafcfb]"
              >
                <p className="text-xs font-bold text-[#0b1815]">{sp.fullName}</p>
                <p className="text-[11px] text-[#647a73]">{sp.specialty}</p>
                <div className="mt-2.5 flex items-center gap-4 text-[11px] font-mono">
                  <span className="text-[#0b4f3a] font-bold">
                    {sp.consultations} bilan(s) machine
                  </span>
                  <span className="text-[#5d736c]">
                    {sp.prescriptions} ligne(s) prescrite(s)
                  </span>
                </div>
              </div>
            ))}
            {data.specialistPerformance.length === 0 && (
              <div className="text-xs text-[#647a73] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Aucune consultation enregistrée.
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
