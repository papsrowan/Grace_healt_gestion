import { prisma } from "./prisma";

function pad(n: number, len = 4): string {
  return String(n).padStart(len, "0");
}

function currentYear(): number {
  return new Date().getFullYear();
}

export async function generateCarnetNumber(): Promise<string> {
  const year = currentYear();
  const count = await prisma.patient.count();
  let seq = count + 1;
  while (true) {
    const candidate = `GH-${year}-${pad(seq)}`;
    const existing = await prisma.patient.findUnique({
      where: { carnetNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    seq++;
  }
}

export async function generateVisitCode(): Promise<string> {
  const year = currentYear();
  const count = await prisma.visit.count();
  let seq = count + 1;
  while (true) {
    const candidate = `VIS-${year}-${pad(seq)}`;
    const existing = await prisma.visit.findUnique({
      where: { visitCode: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    seq++;
  }
}

export async function generateInvoiceNumber(): Promise<string> {
  const year = currentYear();
  const count = await prisma.invoice.count();
  let seq = count + 1;
  while (true) {
    const candidate = `FAC-${year}-${pad(seq)}`;
    const existing = await prisma.invoice.findUnique({
      where: { invoiceNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    seq++;
  }
}

export async function generateReceiptNumber(): Promise<string> {
  const year = currentYear();
  const count = await prisma.payment.count();
  let seq = count + 1;
  while (true) {
    const candidate = `REC-${year}-${pad(seq)}`;
    const existing = await prisma.payment.findUnique({
      where: { receiptNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    seq++;
  }
}

export async function generateOrderNumber(): Promise<string> {
  const year = currentYear();
  const count = await prisma.supplierOrder.count();
  let seq = count + 1;
  while (true) {
    const candidate = `CMD-SHW-${year}-${pad(seq, 3)}`;
    const existing = await prisma.supplierOrder.findUnique({
      where: { orderNumber: candidate },
      select: { id: true },
    });
    if (!existing) return candidate;
    seq++;
  }
}
