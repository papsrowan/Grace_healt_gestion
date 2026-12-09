import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateCarnetNumber, generateVisitCode } from "@/lib/generators";

const createVisitSchema = z.object({
  patientId: z.string().optional(),
  newPatient: z
    .object({
      firstName: z.string().min(2),
      lastName: z.string().min(2),
      gender: z.enum(["MALE", "FEMALE"]),
      dateOfBirth: z.string().optional().nullable(),
      phone: z.string().min(6),
      quarter: z.string().optional().nullable(),
      address: z.string().optional().nullable(),
      bloodGroup: z.string().optional().nullable(),
      allergies: z.string().optional().nullable(),
    })
    .optional(),
  visitType: z.enum(["CONSULTATION", "DIRECT_PURCHASE"]),
  carnetPurchased: z.boolean().default(false),
  carnetFee: z.number().int().min(0).optional(),
  reason: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const scope = searchParams.get("scope") || "all";

  const where: Record<string, unknown> = {};
  if (statusParam) {
    const statuses = statusParam.split(",").filter(Boolean);
    where.status = statuses.length === 1 ? statuses[0] : { in: statuses };
  }
  if (scope === "today") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    where.checkedInAt = { gte: start };
  }

  const visits = await prisma.visit.findMany({
    where,
    include: {
      patient: {
        select: {
          id: true,
          carnetNumber: true,
          firstName: true,
          lastName: true,
          gender: true,
          phone: true,
          quarter: true,
          dateOfBirth: true,
        },
      },
      checkedInBy: { select: { fullName: true } },
      consultation: {
        include: {
          specialist: { select: { fullName: true } },
          prescriptions: {
            include: {
              product: {
                select: {
                  id: true,
                  sku: true,
                  name: true,
                  sellingPrice: true,
                  stockQuantity: true,
                  unit: true,
                },
              },
            },
          },
        },
      },
      invoice: {
        select: {
          id: true,
          invoiceNumber: true,
          status: true,
          totalAmount: true,
          amountPaid: true,
          balanceDue: true,
        },
      },
    },
    orderBy: { checkedInAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ visits });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiAuth([
    "ADMIN",
    "RECEPTION",
    "CASHIER",
  ]);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = createVisitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const settings = await prisma.clinicSettings.findUnique({
      where: { id: "default" },
    });
    const defaultCarnetPrice = settings?.defaultCarnetPrice ?? 2000;

    let patientId = parsed.data.patientId;
    if (!patientId && parsed.data.newPatient) {
      const carnetNumber = await generateCarnetNumber();
      const createdPatient = await prisma.patient.create({
        data: {
          carnetNumber,
          firstName: parsed.data.newPatient.firstName.trim(),
          lastName: parsed.data.newPatient.lastName.trim(),
          gender: parsed.data.newPatient.gender,
          dateOfBirth: parsed.data.newPatient.dateOfBirth
            ? new Date(parsed.data.newPatient.dateOfBirth)
            : null,
          phone: parsed.data.newPatient.phone.trim(),
          quarter: parsed.data.newPatient.quarter?.trim() || null,
          address: parsed.data.newPatient.address?.trim() || null,
          bloodGroup: parsed.data.newPatient.bloodGroup?.trim() || null,
          allergies: parsed.data.newPatient.allergies?.trim() || null,
        },
      });
      patientId = createdPatient.id;
    }

    if (!patientId) {
      return NextResponse.json(
        { error: "Veuillez sélectionner ou créer un patient." },
        { status: 400 }
      );
    }

    const visitCode = await generateVisitCode();
    const isConsultation = parsed.data.visitType === "CONSULTATION";
    const carnetPurchased = isConsultation ? parsed.data.carnetPurchased : false;
    const carnetFee = carnetPurchased
      ? (parsed.data.carnetFee ?? defaultCarnetPrice)
      : 0;

    const visit = await prisma.visit.create({
      data: {
        visitCode,
        patientId,
        visitType: parsed.data.visitType,
        status: isConsultation ? "WAITING_CONSULTATION" : "WAITING_PAYMENT",
        carnetPurchased,
        carnetFee,
        reason: parsed.data.reason?.trim() || null,
        checkedInById: user.id,
      },
      include: {
        patient: true,
      },
    });

    return NextResponse.json({ visit }, { status: 201 });
  } catch (error) {
    console.error("Create visit error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement de l'arrivée." },
      { status: 500 }
    );
  }
}
