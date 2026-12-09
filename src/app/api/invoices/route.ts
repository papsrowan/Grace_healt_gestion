import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateInvoiceNumber, generateReceiptNumber } from "@/lib/generators";

const invoiceLineSchema = z.object({
  itemType: z.enum(["CARNET", "PRODUCT"]),
  productId: z.string().optional().nullable(),
  prescriptionItemId: z.string().optional().nullable(),
  label: z.string().min(1),
  quantity: z.number().int().min(1),
  unitPrice: z.number().int().min(0),
});

const createInvoiceSchema = z.object({
  patientId: z.string().min(1),
  visitId: z.string().optional().nullable(),
  items: z.array(invoiceLineSchema).min(1, "Ajoutez au moins une ligne à facturer."),
  discount: z.number().int().min(0).default(0),
  amountPaidNow: z.number().int().min(0).default(0),
  paymentMethod: z
    .enum(["CASH", "ORANGE_MONEY", "MTN_MOMO", "BANK_TRANSFER"])
    .default("CASH"),
  paymentReference: z.string().optional().nullable(),
  isDeferred: z.boolean().default(false),
  dueDate: z.string().optional().nullable(),
  creditNotes: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const onlyDebts = searchParams.get("onlyDebts") === "true";
  const status = searchParams.get("status");

  const where: Record<string, unknown> = {};
  if (onlyDebts) {
    where.balanceDue = { gt: 0 };
    where.status = { in: ["UNPAID", "PARTIAL"] };
  } else if (status) {
    where.status = status;
  }

  const invoices = await prisma.invoice.findMany({
    where,
    include: {
      patient: {
        select: {
          id: true,
          carnetNumber: true,
          firstName: true,
          lastName: true,
          phone: true,
          quarter: true,
        },
      },
      visit: {
        select: { id: true, visitCode: true, visitType: true },
      },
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
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return NextResponse.json({ invoices });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "CASHIER"]);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = createInvoiceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données de facturation invalides." },
        { status: 400 }
      );
    }

    const subtotal = parsed.data.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    );
    const discount = Math.min(parsed.data.discount, subtotal);
    const totalAmount = Math.max(0, subtotal - discount);
    const amountPaidNow = Math.min(parsed.data.amountPaidNow, totalAmount);
    const balanceDue = Math.max(0, totalAmount - amountPaidNow);
    const isDeferred = balanceDue > 0 ? true : parsed.data.isDeferred;

    const status =
      balanceDue === 0
        ? "PAID"
        : amountPaidNow > 0
          ? "PARTIAL"
          : "UNPAID";

    const invoiceNumber = await generateInvoiceNumber();
    const receiptNumber =
      amountPaidNow > 0 ? await generateReceiptNumber() : null;

    const invoice = await prisma.$transaction(async (tx) => {
      // Vérification et déduction des stocks Shineway
      for (const item of parsed.data.items) {
        if (item.itemType === "PRODUCT" && item.productId) {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
          });
          if (!product) {
            throw new Error(`Produit introuvable : ${item.label}`);
          }
          if (product.stockQuantity < item.quantity) {
            throw new Error(
              `Stock insuffisant pour ${product.name} (disponible : ${product.stockQuantity}).`
            );
          }
          const newStock = product.stockQuantity - item.quantity;
          await tx.product.update({
            where: { id: product.id },
            data: { stockQuantity: newStock },
          });
          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: "SALE_OUT",
              quantityDelta: -item.quantity,
              stockAfter: newStock,
              reference: invoiceNumber,
              notes: `Dispensation facture ${invoiceNumber}`,
              performedById: user.id,
            },
          });
        }
      }

      const createdInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          patientId: parsed.data.patientId,
          visitId: parsed.data.visitId || null,
          status,
          subtotal,
          discount,
          totalAmount,
          amountPaid: amountPaidNow,
          balanceDue,
          isDeferred,
          dueDate:
            balanceDue > 0 && parsed.data.dueDate
              ? new Date(parsed.data.dueDate)
              : null,
          creditNotes: parsed.data.creditNotes?.trim() || null,
          items: {
            create: parsed.data.items.map((item) => ({
              itemType: item.itemType,
              productId: item.productId || null,
              prescriptionItemId: item.prescriptionItemId || null,
              label: item.label,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.quantity * item.unitPrice,
            })),
          },
          payments:
            amountPaidNow > 0 && receiptNumber
              ? {
                  create: [
                    {
                      receiptNumber,
                      amount: amountPaidNow,
                      method: parsed.data.paymentMethod,
                      reference: parsed.data.paymentReference?.trim() || null,
                      notes:
                        balanceDue > 0
                          ? "Acompte initial (paiement différé)"
                          : "Règlement intégral",
                      receivedById: user.id,
                    },
                  ],
                }
              : undefined,
        },
        include: {
          patient: true,
          items: true,
          payments: true,
        },
      });

      if (parsed.data.visitId) {
        await tx.visit.update({
          where: { id: parsed.data.visitId },
          data: {
            status: "COMPLETED",
            completedAt: new Date(),
          },
        });
      }

      return createdInvoice;
    });

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erreur lors de la validation de la facture.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
