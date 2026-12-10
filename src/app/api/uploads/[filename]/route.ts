import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { requireApiAuth } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { errorResponse } = await requireApiAuth();
  if (errorResponse) return errorResponse;

  const { filename } = await context.params;
  const safeName = path.basename(filename);
  const baseUploadDir =
    process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
  const fullPath = path.join(baseUploadDir, "reports", safeName);

  try {
    const buffer = await readFile(fullPath);
    const ext = path.extname(safeName).toLowerCase();
    const contentType =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
          ? "image/png"
          : ext === ".webp"
            ? "image/webp"
            : "image/jpeg";

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${safeName}"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });
  }
}
