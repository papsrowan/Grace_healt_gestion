import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateReceiptNumber } from "@/lib/generators";

const paymentSchema = z.object({
  amount: z.number().int().min(1, "Le montant doit être supérieur à 0 FCFA."),
  method: z
    .enum(["CASH", "ORANGE_MONEY", "MTN_MOMO", "BANK_TRANSFER"])
    .default("CASH"),
  reference: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "CASHIER"]);
  if (errorResponse || !user) return errorResponse!;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = paymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Montant invalide." },
        { status: 400 }
      );
    }

    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) {
      return NextResponse.json({ error: "Facture introuvable." }, { status: 404 });
    }
    if (invoice.balanceDue <= 0) {
      return NextResponse.json(
        { error: "Cette facture est déjà entièrement soldée." },
        { status: 400 }
      );
    }

    const appliedAmount = Math.min(parsed.data.amount, invoice.balanceDue);
    const newAmountPaid = invoice.amountPaid + appliedAmount;
    const newBalanceDue = Math.max(0, invoice.totalAmount - newAmountPaid);
    const newStatus = newBalanceDue === 0 ? "PAID" : "PARTIAL";
    const receiptNumber = await generateReceiptNumber();

    const updated = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          receiptNumber,
          invoiceId: invoice.id,
          amount: appliedAmount,
          method: parsed.data.method,
          reference: parsed.data.reference?.trim() || null,
          notes:
            parsed.data.notes?.trim() ||
            (newBalanceDue === 0
              ? "Solde définitif de la créance"
              : "Versement partiel sur créance"),
          receivedById: user.id,
        },
      });

      const updatedInvoice = await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          amountPaid: newAmountPaid,
          balanceDue: newBalanceDue,
          status: newStatus,
        },
        include: {
          patient: true,
          payments: { orderBy: { paidAt: "desc" } },
        },
      });

      return { payment, invoice: updatedInvoice };
    });

    return NextResponse.json(updated, { status: 201 });
  } catch (error) {
    console.error("Record payment error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement du versement." },
      { status: 500 }
    );
  }
}
