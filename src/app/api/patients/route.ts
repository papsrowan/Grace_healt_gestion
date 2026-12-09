import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateCarnetNumber } from "@/lib/generators";

const createPatientSchema = z.object({
  firstName: z.string().min(2, "Prénom requis"),
  lastName: z.string().min(2, "Nom requis"),
  gender: z.enum(["MALE", "FEMALE"]),
  dateOfBirth: z.string().optional().nullable(),
  phone: z.string().min(6, "Téléphone requis"),
  quarter: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  bloodGroup: z.string().optional().nullable(),
  allergies: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const debtOnly = searchParams.get("debtOnly") === "true";

  const patients = await prisma.patient.findMany({
    where: q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
            { carnetNumber: { contains: q, mode: "insensitive" } },
            { phone: { contains: q, mode: "insensitive" } },
            { quarter: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      visits: {
        orderBy: { checkedInAt: "desc" },
        take: 1,
        select: { checkedInAt: true, visitType: true, status: true },
      },
      invoices: {
        where: { status: { not: "CANCELLED" } },
        select: { totalAmount: true, amountPaid: true, balanceDue: true },
      },
      _count: {
        select: { visits: true, consultations: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched = patients
    .map((p) => {
      const totalSpent = p.invoices.reduce((s, i) => s + i.amountPaid, 0);
      const totalDebt = p.invoices.reduce((s, i) => s + i.balanceDue, 0);
      return {
        id: p.id,
        carnetNumber: p.carnetNumber,
        firstName: p.firstName,
        lastName: p.lastName,
        gender: p.gender,
        dateOfBirth: p.dateOfBirth,
        phone: p.phone,
        quarter: p.quarter,
        address: p.address,
        bloodGroup: p.bloodGroup,
        allergies: p.allergies,
        createdAt: p.createdAt,
        visitsCount: p._count.visits,
        consultationsCount: p._count.consultations,
        lastVisit: p.visits[0] || null,
        totalSpent,
        totalDebt,
      };
    })
    .filter((p) => (debtOnly ? p.totalDebt > 0 : true));

  return NextResponse.json({ patients: enriched });
}

export async function POST(request: Request) {
  const { errorResponse } = await requireApiAuth(["ADMIN", "RECEPTION", "CASHIER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createPatientSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données invalides." },
        { status: 400 }
      );
    }

    const carnetNumber = await generateCarnetNumber();
    const patient = await prisma.patient.create({
      data: {
        carnetNumber,
        firstName: parsed.data.firstName.trim(),
        lastName: parsed.data.lastName.trim(),
        gender: parsed.data.gender,
        dateOfBirth: parsed.data.dateOfBirth
          ? new Date(parsed.data.dateOfBirth)
          : null,
        phone: parsed.data.phone.trim(),
        quarter: parsed.data.quarter?.trim() || null,
        address: parsed.data.address?.trim() || null,
        bloodGroup: parsed.data.bloodGroup?.trim() || null,
        allergies: parsed.data.allergies?.trim() || null,
        notes: parsed.data.notes?.trim() || null,
      },
    });

    return NextResponse.json({ patient }, { status: 201 });
  } catch (error) {
    console.error("Create patient error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du patient." },
      { status: 500 }
    );
  }
}
