import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const sixtyDaysFromNow = new Date(now);
  sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);

  const [
    visits,
    invoices,
    payments,
    products,
    prescriptions,
    consultations,
    totalPatients,
    recentActivities,
  ] = await Promise.all([
    prisma.visit.findMany({
      where: { checkedInAt: { gte: thirtyDaysAgo } },
      include: {
        patient: {
          select: { id: true, firstName: true, lastName: true, carnetNumber: true },
        },
      },
      orderBy: { checkedInAt: "desc" },
    }),
    prisma.invoice.findMany({
      where: { status: { not: "CANCELLED" } },
      include: {
        patient: {
          select: { id: true, firstName: true, lastName: true, carnetNumber: true, phone: true },
        },
        items: {
          include: {
            product: { select: { purchasePrice: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { paidAt: { gte: thirtyDaysAgo } },
      orderBy: { paidAt: "asc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: { stockQuantity: "asc" },
    }),
    prisma.prescriptionItem.findMany({
      include: {
        product: { select: { id: true, name: true, sku: true } },
        invoiceItems: { select: { quantity: true } },
      },
    }),
    prisma.consultation.findMany({
      include: {
        specialist: { select: { id: true, fullName: true, specialty: true } },
        prescriptions: { select: { id: true } },
      },
    }),
    prisma.patient.count(),
    prisma.visit.findMany({
      take: 8,
      orderBy: { updatedAt: "desc" },
      include: {
        patient: {
          select: { id: true, firstName: true, lastName: true, carnetNumber: true },
        },
        invoice: {
          select: { invoiceNumber: true, totalAmount: true, balanceDue: true, status: true },
        },
      },
    }),
  ]);

  // Flux en temps réel
  const liveQueue = {
    waitingConsultation: visits.filter((v) => v.status === "WAITING_CONSULTATION").length,
    inConsultation: visits.filter((v) => v.status === "IN_CONSULTATION").length,
    waitingPayment: visits.filter((v) => v.status === "WAITING_PAYMENT").length,
    completedToday: visits.filter(
      (v) => v.status === "COMPLETED" && new Date(v.checkedInAt) >= startOfToday
    ).length,
  };

  // Finances globales
  const grossRevenue = invoices.reduce((sum, i) => sum + i.subtotal, 0);
  const totalDiscounts = invoices.reduce((sum, i) => sum + i.discount, 0);
  const totalInvoiced = invoices.reduce((sum, i) => sum + i.totalAmount, 0);
  const netRevenue = totalInvoiced;
  const totalCostOfGoodsSold = invoices.reduce(
    (sum, inv) =>
      sum +
      inv.items.reduce(
        (itemSum, item) =>
          itemSum +
          (item.itemType === "PRODUCT"
            ? item.quantity * (item.product?.purchasePrice ?? 0)
            : 0),
        0
      ),
    0
  );
  const netMargin = Math.max(0, netRevenue - totalCostOfGoodsSold);
  const netMarginRate =
    netRevenue > 0 ? Math.round((netMargin / netRevenue) * 100) : 0;
  const totalCollected = invoices.reduce((sum, i) => sum + i.amountPaid, 0);
  const totalReceivables = invoices.reduce((sum, i) => sum + i.balanceDue, 0);
  const overdueInvoices = invoices.filter(
    (i) => i.balanceDue > 0 && i.dueDate && new Date(i.dueDate) < now
  );
  const overdueAmount = overdueInvoices.reduce((sum, i) => sum + i.balanceDue, 0);

  const todayCollected = payments
    .filter((p) => new Date(p.paidAt) >= startOfToday)
    .reduce((sum, p) => sum + p.amount, 0);

  // Taux de conversion Prescription -> Achat
  let totalPrescribedQty = 0;
  let totalPurchasedFromPrescQty = 0;
  const productPrescMap = new Map<
    string,
    { name: string; sku: string; prescribed: number; purchased: number }
  >();

  for (const item of prescriptions) {
    const purchasedQty = item.invoiceItems.reduce((s, ii) => s + ii.quantity, 0);
    totalPrescribedQty += item.quantityPrescribed;
    totalPurchasedFromPrescQty += Math.min(purchasedQty, item.quantityPrescribed);

    const existing = productPrescMap.get(item.productId) || {
      name: item.product.name,
      sku: item.product.sku,
      prescribed: 0,
      purchased: 0,
    };
    existing.prescribed += item.quantityPrescribed;
    existing.purchased += purchasedQty;
    productPrescMap.set(item.productId, existing);
  }

  const prescriptionConversionRate =
    totalPrescribedQty > 0
      ? Math.round((totalPurchasedFromPrescQty / totalPrescribedQty) * 100)
      : 0;

  // Stock Shineway
  const lowStockProducts = products.filter(
    (p) => p.stockQuantity <= p.minStockLevel
  );
  const expiringProducts = products.filter(
    (p) => p.expiryDate && new Date(p.expiryDate) <= sixtyDaysFromNow
  );
  const stockRetailValue = products.reduce(
    (sum, p) => sum + p.stockQuantity * p.sellingPrice,
    0
  );
  const stockPurchaseValue = products.reduce(
    (sum, p) => sum + p.stockQuantity * p.purchasePrice,
    0
  );

  // Série financière sur les 10 derniers jours
  const revenueSeries: Array<{
    date: string;
    label: string;
    facture: number;
    encaisse: number;
  }> = [];

  for (let i = 9; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "short",
    }).format(d);

    const dayInvoiced = invoices
      .filter((inv) => inv.createdAt.toISOString().slice(0, 10) === key)
      .reduce((s, inv) => s + inv.totalAmount, 0);

    const dayPaid = payments
      .filter((p) => p.paidAt.toISOString().slice(0, 10) === key)
      .reduce((s, p) => s + p.amount, 0);

    revenueSeries.push({
      date: key,
      label,
      facture: dayInvoiced,
      encaisse: dayPaid,
    });
  }

  // Répartition Consultations vs Achats directs
  const consultationCount = visits.filter(
    (v) => v.visitType === "CONSULTATION"
  ).length;
  const directPurchaseCount = visits.filter(
    (v) => v.visitType === "DIRECT_PURCHASE"
  ).length;

  // Performance spécialistes
  const specialistMap = new Map<
    string,
    { id: string; fullName: string; specialty: string; consultations: number; prescriptions: number }
  >();
  for (const c of consultations) {
    const existing = specialistMap.get(c.specialistId) || {
      id: c.specialist.id,
      fullName: c.specialist.fullName,
      specialty: c.specialist.specialty || "Spécialiste",
      consultations: 0,
      prescriptions: 0,
    };
    existing.consultations += 1;
    existing.prescriptions += c.prescriptions.length;
    specialistMap.set(c.specialistId, existing);
  }

  // Badges de navigation globaux
  const sidebarCounts = {
    queue: liveQueue.waitingConsultation + liveQueue.inConsultation,
    cashier: liveQueue.waitingPayment,
    overdueCredits: overdueInvoices.length,
    lowStock: lowStockProducts.length,
  };

  return NextResponse.json({
    liveQueue,
    sidebarCounts,
    kpis: {
      totalPatients,
      grossRevenue,
      totalDiscounts,
      netRevenue,
      netMargin,
      netMarginRate,
      totalInvoiced,
      totalCollected,
      totalReceivables,
      overdueAmount,
      overdueCount: overdueInvoices.length,
      todayCollected,
      consultationCount,
      directPurchaseCount,
      prescriptionConversionRate,
      stockRetailValue,
      stockPurchaseValue,
      lowStockCount: lowStockProducts.length,
      expiringCount: expiringProducts.length,
      totalProducts: products.length,
    },
    revenueSeries,
    visitBreakdown: [
      { name: "Consultations (Machine)", value: consultationCount },
      { name: "Achats directs", value: directPurchaseCount },
    ],
    topPrescribedProducts: Array.from(productPrescMap.values())
      .sort((a, b) => b.prescribed - a.prescribed)
      .slice(0, 6),
    specialistPerformance: Array.from(specialistMap.values()),
    alerts: {
      lowStock: lowStockProducts.slice(0, 5).map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        stockQuantity: p.stockQuantity,
        minStockLevel: p.minStockLevel,
      })),
      overdueInvoices: overdueInvoices.slice(0, 5).map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        patientId: inv.patient.id,
        patientName: `${inv.patient.firstName} ${inv.patient.lastName}`,
        carnetNumber: inv.patient.carnetNumber,
        phone: inv.patient.phone,
        balanceDue: inv.balanceDue,
        dueDate: inv.dueDate,
      })),
    },
    recentActivities: recentActivities.map((v) => ({
      id: v.id,
      visitCode: v.visitCode,
      visitType: v.visitType,
      status: v.status,
      checkedInAt: v.checkedInAt,
      patientId: v.patient.id,
      patientName: `${v.patient.firstName} ${v.patient.lastName}`,
      carnetNumber: v.patient.carnetNumber,
      invoice: v.invoice,
    })),
  });
}
