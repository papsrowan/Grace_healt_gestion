import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

const updateVisitSchema = z.object({
  status: z.enum([
    "WAITING_CONSULTATION",
    "IN_CONSULTATION",
    "WAITING_PAYMENT",
    "COMPLETED",
    "CANCELLED",
  ]),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const visit = await prisma.visit.findUnique({
    where: { id },
    include: {
      patient: {
        include: {
          consultations: {
            orderBy: { startedAt: "desc" },
            take: 5,
            include: {
              specialist: { select: { fullName: true } },
              prescriptions: {
                include: { product: { select: { name: true, sku: true } } },
              },
            },
          },
        },
      },
      consultation: {
        include: {
          specialist: { select: { fullName: true, specialty: true } },
          prescriptions: {
            include: {
              product: true,
            },
          },
        },
      },
      invoice: {
        include: {
          items: true,
          payments: true,
        },
      },
    },
  });

  if (!visit) {
    return NextResponse.json({ error: "Visite introuvable." }, { status: 404 });
  }

  return NextResponse.json({ visit });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAuth([
    "ADMIN",
    "RECEPTION",
    "SPECIALIST",
    "CASHIER",
  ]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = updateVisitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
  }

  const visit = await prisma.visit.update({
    where: { id },
    data: {
      status: parsed.data.status,
      completedAt: parsed.data.status === "COMPLETED" ? new Date() : undefined,
    },
  });

  return NextResponse.json({ visit });
}
