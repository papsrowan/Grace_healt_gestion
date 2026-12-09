import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { calculateBMI } from "@/lib/format";

const bodySystemItemSchema = z.object({
  system: z.string().min(1),
  status: z.enum(["NORMAL", "VIGILANCE", "ANOMALIE"]),
  score: z.number().min(0).max(100),
  findings: z.string().default(""),
});

const prescriptionSchema = z.object({
  productId: z.string().min(1),
  quantityPrescribed: z.number().int().min(1),
  dosage: z.string().min(2),
  durationDays: z.number().int().min(1).optional().nullable(),
  priority: z.enum(["ESSENTIAL", "COMPLEMENTARY"]).default("ESSENTIAL"),
  instructions: z.string().optional().nullable(),
});

const consultationSchema = z.object({
  visitId: z.string().min(1),
  bloodPressureSys: z.number().int().optional().nullable(),
  bloodPressureDia: z.number().int().optional().nullable(),
  weightKg: z.number().optional().nullable(),
  heightCm: z.number().optional().nullable(),
  temperatureC: z.number().optional().nullable(),
  heartRateBpm: z.number().int().optional().nullable(),
  bloodSugar: z.number().optional().nullable(),
  oxygenSat: z.number().int().optional().nullable(),
  bodySystemsAnalysis: z.array(bodySystemItemSchema).default([]),
  machineSummary: z.string().optional().nullable(),
  diagnosis: z.string().optional().nullable(),
  clinicalNotes: z.string().optional().nullable(),
  recommendations: z.string().optional().nullable(),
  reportFileUrl: z.string().optional().nullable(),
  reportFileName: z.string().optional().nullable(),
  reportFileType: z.string().optional().nullable(),
  prescriptions: z.array(prescriptionSchema).default([]),
  sendToCashier: z.boolean().default(true),
});

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "SPECIALIST"]);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = consultationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données de consultation invalides." },
        { status: 400 }
      );
    }

    const visit = await prisma.visit.findUnique({
      where: { id: parsed.data.visitId },
      include: { consultation: true },
    });

    if (!visit) {
      return NextResponse.json({ error: "Visite introuvable." }, { status: 404 });
    }

    const bmi = calculateBMI(parsed.data.weightKg, parsed.data.heightCm);

    const consultation = await prisma.$transaction(async (tx) => {
      let savedConsultation;
      if (visit.consultation) {
        await tx.prescriptionItem.deleteMany({
          where: { consultationId: visit.consultation.id },
        });
        savedConsultation = await tx.consultation.update({
          where: { id: visit.consultation.id },
          data: {
            bloodPressureSys: parsed.data.bloodPressureSys ?? null,
            bloodPressureDia: parsed.data.bloodPressureDia ?? null,
            weightKg: parsed.data.weightKg ?? null,
            heightCm: parsed.data.heightCm ?? null,
            bmi,
            temperatureC: parsed.data.temperatureC ?? null,
            heartRateBpm: parsed.data.heartRateBpm ?? null,
            bloodSugar: parsed.data.bloodSugar ?? null,
            oxygenSat: parsed.data.oxygenSat ?? null,
            bodySystemsAnalysis: parsed.data.bodySystemsAnalysis,
            machineSummary: parsed.data.machineSummary || null,
            diagnosis: parsed.data.diagnosis || null,
            clinicalNotes: parsed.data.clinicalNotes || null,
            recommendations: parsed.data.recommendations || null,
            reportFileUrl: parsed.data.reportFileUrl || null,
            reportFileName: parsed.data.reportFileName || null,
            reportFileType: parsed.data.reportFileType || null,
            completedAt: parsed.data.sendToCashier ? new Date() : null,
            prescriptions: {
              create: parsed.data.prescriptions.map((p) => ({
                productId: p.productId,
                quantityPrescribed: p.quantityPrescribed,
                dosage: p.dosage,
                durationDays: p.durationDays ?? null,
                priority: p.priority,
                instructions: p.instructions || null,
              })),
            },
          },
          include: {
            prescriptions: { include: { product: true } },
          },
        });
      } else {
        savedConsultation = await tx.consultation.create({
          data: {
            visitId: visit.id,
            patientId: visit.patientId,
            specialistId: user.id,
            bloodPressureSys: parsed.data.bloodPressureSys ?? null,
            bloodPressureDia: parsed.data.bloodPressureDia ?? null,
            weightKg: parsed.data.weightKg ?? null,
            heightCm: parsed.data.heightCm ?? null,
            bmi,
            temperatureC: parsed.data.temperatureC ?? null,
            heartRateBpm: parsed.data.heartRateBpm ?? null,
            bloodSugar: parsed.data.bloodSugar ?? null,
            oxygenSat: parsed.data.oxygenSat ?? null,
            bodySystemsAnalysis: parsed.data.bodySystemsAnalysis,
            machineSummary: parsed.data.machineSummary || null,
            diagnosis: parsed.data.diagnosis || null,
            clinicalNotes: parsed.data.clinicalNotes || null,
            recommendations: parsed.data.recommendations || null,
            reportFileUrl: parsed.data.reportFileUrl || null,
            reportFileName: parsed.data.reportFileName || null,
            reportFileType: parsed.data.reportFileType || null,
            completedAt: parsed.data.sendToCashier ? new Date() : null,
            prescriptions: {
              create: parsed.data.prescriptions.map((p) => ({
                productId: p.productId,
                quantityPrescribed: p.quantityPrescribed,
                dosage: p.dosage,
                durationDays: p.durationDays ?? null,
                priority: p.priority,
                instructions: p.instructions || null,
              })),
            },
          },
          include: {
            prescriptions: { include: { product: true } },
          },
        });
      }

      await tx.visit.update({
        where: { id: visit.id },
        data: {
          status: parsed.data.sendToCashier
            ? "WAITING_PAYMENT"
            : "IN_CONSULTATION",
        },
      });

      return savedConsultation;
    });

    return NextResponse.json({ consultation }, { status: 201 });
  } catch (error) {
    console.error("Save consultation error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement de la consultation." },
      { status: 500 }
    );
  }
}
