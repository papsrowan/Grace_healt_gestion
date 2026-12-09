import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const [invoice, settings] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        patient: true,
        visit: {
          include: {
            consultation: {
              include: {
                specialist: { select: { fullName: true, specialty: true } },
              },
            },
          },
        },
        items: {
          include: {
            product: { select: { sku: true, name: true, unit: true } },
          },
        },
        payments: {
          orderBy: { paidAt: "asc" },
          include: { receivedBy: { select: { fullName: true } } },
        },
      },
    }),
    prisma.clinicSettings.findUnique({ where: { id: "default" } }),
  ]);

  if (!invoice) {
    return NextResponse.json({ error: "Facture introuvable." }, { status: 404 });
  }

  return NextResponse.json({ invoice, settings });
}
