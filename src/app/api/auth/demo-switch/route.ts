import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";
import { ROLE_META, type AppRole } from "@/lib/permissions";

const switchSchema = z.object({
  role: z.enum(["ADMIN", "RECEPTION", "SPECIALIST", "CASHIER", "STOCK_MANAGER"]),
});

export async function POST(request: Request) {
  if (process.env.ENABLE_DEMO_SWITCH === "false") {
    return NextResponse.json(
      { error: "La bascule rapide de démonstration est désactivée." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = switchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Rôle invalide." }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { role: parsed.data.role, isActive: true },
      orderBy: { createdAt: "asc" },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Aucun compte actif disponible pour ce rôle." },
        { status: 404 }
      );
    }

    const role = user.role as AppRole;
    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role,
        specialty: user.specialty,
      },
      redirectTo: ROLE_META[role]?.defaultPath || "/",
    });

    return attachSessionCookie(response, token);
  } catch (error) {
    console.error("Demo switch error:", error);
    return NextResponse.json(
      { error: "Impossible de changer de profil." },
      { status: 500 }
    );
  }
}
