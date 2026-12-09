import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

const updatePatientSchema = z.object({
  firstName: z.string().min(2).optional(),
  lastName: z.string().min(2).optional(),
  gender: z.enum(["MALE", "FEMALE"]).optional(),
  dateOfBirth: z.string().optional().nullable(),
  phone: z.string().min(6).optional(),
  quarter: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  bloodGroup: z.string().optional().nullable(),
  allergies: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;

  const patient = await prisma.patient.findUnique({
    where: { id },
    include: {
      visits: {
        orderBy: { checkedInAt: "desc" },
        include: {
          checkedInBy: { select: { fullName: true } },
          consultation: {
            include: {
              specialist: { select: { fullName: true, specialty: true } },
              prescriptions: {
                include: {
                  product: {
                    select: { id: true, sku: true, name: true, unit: true, sellingPrice: true },
                  },
                  invoiceItems: {
                    select: {
                      id: true,
                      quantity: true,
                      totalPrice: true,
                      invoice: {
                        select: { id: true, invoiceNumber: true, status: true, createdAt: true },
                      },
                    },
                  },
                },
              },
            },
          },
          invoice: {
            include: {
              items: true,
              payments: {
                orderBy: { paidAt: "desc" },
                include: { receivedBy: { select: { fullName: true } } },
              },
            },
          },
        },
      },
      invoices: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { createdAt: "desc" },
        include: {
          items: {
            include: {
              product: { select: { sku: true, name: true } },
            },
          },
          payments: {
            orderBy: { paidAt: "desc" },
            include: { receivedBy: { select: { fullName: true } } },
          },
        },
      },
    },
  });

  if (!patient) {
    return NextResponse.json({ error: "Patient introuvable." }, { status: 404 });
  }

  // Construire le comparatif Prescrit vs Acheté pour ce patient
  const prescribedVsPurchased = patient.visits.flatMap((visit) => {
    if (!visit.consultation) return [];
    return visit.consultation.prescriptions.map((p) => {
      const quantityPurchased = p.invoiceItems.reduce((s, ii) => s + ii.quantity, 0);
      const remaining = Math.max(0, p.quantityPrescribed - quantityPurchased);
      return {
        prescriptionId: p.id,
        visitCode: visit.visitCode,
        consultationDate: visit.consultation!.startedAt,
        specialistName: visit.consultation!.specialist.fullName,
        productId: p.product.id,
        productSku: p.product.sku,
        productName: p.product.name,
        dosage: p.dosage,
        durationDays: p.durationDays,
        priority: p.priority,
        quantityPrescribed: p.quantityPrescribed,
        quantityPurchased,
        remaining,
        fulfillmentStatus:
          quantityPurchased === 0
            ? "NON_ACHETE"
            : quantityPurchased < p.quantityPrescribed
              ? "PARTIEL"
              : "COMPLET",
      };
    });
  });

  // Produits achetés directement (hors prescription)
  const directProductsPurchased = patient.invoices.flatMap((inv) =>
    inv.items
      .filter((item) => item.itemType === "PRODUCT" && !item.prescriptionItemId)
      .map((item) => ({
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        date: inv.createdAt,
        label: item.label,
        quantity: item.quantity,
        totalPrice: item.totalPrice,
      }))
  );

  const totalInvoiced = patient.invoices.reduce((s, i) => s + i.totalAmount, 0);
  const totalPaid = patient.invoices.reduce((s, i) => s + i.amountPaid, 0);
  const totalDebt = patient.invoices.reduce((s, i) => s + i.balanceDue, 0);

  return NextResponse.json({
    patient,
    summary: {
      totalInvoiced,
      totalPaid,
      totalDebt,
      visitsCount: patient.visits.length,
      consultationsCount: patient.visits.filter((v) => v.consultation).length,
      prescribedCount: prescribedVsPurchased.length,
      fullyPurchasedCount: prescribedVsPurchased.filter(
        (x) => x.fulfillmentStatus === "COMPLET"
      ).length,
    },
    prescribedVsPurchased,
    directProductsPurchased,
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAuth(["ADMIN", "RECEPTION", "SPECIALIST"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = updatePatientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Données invalides." },
      { status: 400 }
    );
  }

  const updated = await prisma.patient.update({
    where: { id },
    data: {
      ...parsed.data,
      dateOfBirth:
        parsed.data.dateOfBirth === undefined
          ? undefined
          : parsed.data.dateOfBirth
            ? new Date(parsed.data.dateOfBirth)
            : null,
    },
  });

  return NextResponse.json({ patient: updated });
}
