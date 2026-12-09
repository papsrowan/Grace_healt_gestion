import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

const createProductSchema = z.object({
  sku: z.string().min(2),
  name: z.string().min(2),
  category: z.string().min(2),
  supplier: z.string().default("Shineway (Shinny)"),
  description: z.string().optional().nullable(),
  unit: z.string().default("Boîte"),
  purchasePrice: z.number().int().min(0),
  sellingPrice: z.number().int().min(0),
  stockQuantity: z.number().int().min(0).default(0),
  minStockLevel: z.number().int().min(0).default(8),
  batchNumber: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const category = searchParams.get("category");

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(category && category !== "ALL" ? { category } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { category: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ name: "asc" }],
  });

  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "STOCK_MANAGER"]);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Données produit invalides." },
        { status: 400 }
      );
    }

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          sku: parsed.data.sku.trim().toUpperCase(),
          name: parsed.data.name.trim(),
          category: parsed.data.category.trim(),
          supplier: parsed.data.supplier.trim(),
          description: parsed.data.description?.trim() || null,
          unit: parsed.data.unit.trim(),
          purchasePrice: parsed.data.purchasePrice,
          sellingPrice: parsed.data.sellingPrice,
          stockQuantity: parsed.data.stockQuantity,
          minStockLevel: parsed.data.minStockLevel,
          batchNumber: parsed.data.batchNumber?.trim() || null,
          expiryDate: parsed.data.expiryDate
            ? new Date(parsed.data.expiryDate)
            : null,
        },
      });

      if (parsed.data.stockQuantity > 0) {
        await tx.stockMovement.create({
          data: {
            productId: created.id,
            type: "RESTOCK_SHINEWAY",
            quantityDelta: parsed.data.stockQuantity,
            stockAfter: parsed.data.stockQuantity,
            reference: created.batchNumber || "STOCK-INIT",
            notes: "Stock initial à la création du produit Shineway",
            performedById: user.id,
          },
        });
      }

      return created;
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json(
      { error: "Impossible de créer le produit (SKU déjà existant ?)." },
      { status: 400 }
    );
  }
}
