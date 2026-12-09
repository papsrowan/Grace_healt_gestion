import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { generateOrderNumber } from "@/lib/generators";

const restockSchema = z.object({
  action: z.literal("RESTOCK_SHINEWAY"),
  supplierName: z.string().default("Shineway (Shinny) — Dépôt Douala"),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1),
        unitCost: z.number().int().min(0),
        batchNumber: z.string().optional().nullable(),
        expiryDate: z.string().optional().nullable(),
      })
    )
    .min(1),
});

const adjustmentSchema = z.object({
  action: z.literal("ADJUSTMENT"),
  productId: z.string().min(1),
  type: z.enum(["ADJUSTMENT", "RETURN", "EXPIRED"]),
  quantityDelta: z.number().int().refine((v) => v !== 0, "Variation non nulle requise."),
  notes: z.string().min(3, "Veuillez justifier ce mouvement de stock."),
});

export async function GET() {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const [movements, orders] = await Promise.all([
    prisma.stockMovement.findMany({
      take: 80,
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { sku: true, name: true, unit: true } },
        performedBy: { select: { fullName: true } },
      },
    }),
    prisma.supplierOrder.findMany({
      take: 30,
      orderBy: { receivedAt: "desc" },
      include: {
        receivedBy: { select: { fullName: true } },
        items: {
          include: {
            product: { select: { sku: true, name: true } },
          },
        },
      },
    }),
  ]);

  return NextResponse.json({ movements, orders });
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiAuth(["ADMIN", "STOCK_MANAGER"]);
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();

    if (body?.action === "RESTOCK_SHINEWAY") {
      const parsed = restockSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Livraison invalide." },
          { status: 400 }
        );
      }

      const orderNumber = await generateOrderNumber();
      const totalCost = parsed.data.items.reduce(
        (s, i) => s + i.quantity * i.unitCost,
        0
      );

      const order = await prisma.$transaction(async (tx) => {
        const createdOrder = await tx.supplierOrder.create({
          data: {
            orderNumber,
            supplierName: parsed.data.supplierName,
            status: "RECEIVED",
            totalCost,
            notes: parsed.data.notes?.trim() || null,
            receivedById: user.id,
            items: {
              create: parsed.data.items.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitCost: item.unitCost,
                batchNumber: item.batchNumber?.trim() || null,
                expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
              })),
            },
          },
          include: { items: true },
        });

        for (const item of parsed.data.items) {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
          });
          if (!product) throw new Error("Produit introuvable.");
          const newStock = product.stockQuantity + item.quantity;
          await tx.product.update({
            where: { id: product.id },
            data: {
              stockQuantity: newStock,
              purchasePrice: item.unitCost,
              batchNumber: item.batchNumber?.trim() || product.batchNumber,
              expiryDate: item.expiryDate
                ? new Date(item.expiryDate)
                : product.expiryDate,
            },
          });

          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: "RESTOCK_SHINEWAY",
              quantityDelta: item.quantity,
              stockAfter: newStock,
              reference: orderNumber,
              notes:
                parsed.data.notes?.trim() ||
                `Approvisionnement Shineway (${orderNumber})`,
              performedById: user.id,
            },
          });
        }

        return createdOrder;
      });

      return NextResponse.json({ order }, { status: 201 });
    }

    const parsedAdj = adjustmentSchema.safeParse(body);
    if (!parsedAdj.success) {
      return NextResponse.json(
        { error: parsedAdj.error.issues[0]?.message || "Ajustement invalide." },
        { status: 400 }
      );
    }

    const movement = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: parsedAdj.data.productId },
      });
      if (!product) throw new Error("Produit introuvable.");
      const newStock = Math.max(
        0,
        product.stockQuantity + parsedAdj.data.quantityDelta
      );
      await tx.product.update({
        where: { id: product.id },
        data: { stockQuantity: newStock },
      });
      return tx.stockMovement.create({
        data: {
          productId: product.id,
          type: parsedAdj.data.type,
          quantityDelta: parsedAdj.data.quantityDelta,
          stockAfter: newStock,
          notes: parsedAdj.data.notes.trim(),
          performedById: user.id,
        },
      });
    });

    return NextResponse.json({ movement }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur lors de l'opération de stock.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
