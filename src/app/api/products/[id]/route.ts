import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

const updateProductSchema = z.object({
  name: z.string().min(2).optional(),
  category: z.string().min(2).optional(),
  description: z.string().optional().nullable(),
  unit: z.string().optional(),
  purchasePrice: z.number().int().min(0).optional(),
  sellingPrice: z.number().int().min(0).optional(),
  minStockLevel: z.number().int().min(0).optional(),
  batchNumber: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireApiAuth(["ADMIN", "STOCK_MANAGER"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = updateProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Données invalides." }, { status: 400 });
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...parsed.data,
      expiryDate:
        parsed.data.expiryDate === undefined
          ? undefined
          : parsed.data.expiryDate
            ? new Date(parsed.data.expiryDate)
            : null,
    },
  });

  return NextResponse.json({ product });
}
