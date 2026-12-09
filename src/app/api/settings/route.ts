import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

const updateSettingsSchema = z.object({
  clinicName: z.string().min(2),
  partnerName: z.string().min(2),
  tagline: z.string().min(2),
  city: z.string().min(2),
  address: z.string().min(2),
  phone: z.string().min(5),
  email: z.string().email(),
  taxId: z.string().min(2),
  defaultCarnetPrice: z.number().int().min(0),
  invoiceFooter: z.string().min(2),
});

export async function GET() {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const settings = await prisma.clinicSettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const { errorResponse } = await requireApiAuth(["ADMIN"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Paramètres invalides." },
      { status: 400 }
    );
  }

  const settings = await prisma.clinicSettings.upsert({
    where: { id: "default" },
    update: parsed.data,
    create: { id: "default", ...parsed.data },
  });

  return NextResponse.json({ settings });
}
