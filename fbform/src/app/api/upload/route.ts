import { NextRequest } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file") as File;
  const name = String(formData.get("name") || file?.name || "Template");
  const description = String(formData.get("description") || "");
  const schoolYear = String(formData.get("schoolYear") || "");

  if (!file || !file.name.endsWith(".pdf")) {
    return Response.json({ error: "Solo se aceptan archivos PDF" }, { status: 400 });
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });

  const filename = `${uuidv4()}.pdf`;
  const filepath = path.join(uploadsDir, filename);
  const bytes = await file.arrayBuffer();
  await writeFile(filepath, Buffer.from(bytes));

  // Get page count using pdf-lib
  const { PDFDocument } = await import("pdf-lib");
  const pdfDoc = await PDFDocument.load(bytes);
  const pageCount = pdfDoc.getPageCount();

  // Create template
  const template = await prisma.template.create({
    data: {
      name,
      description: description || null,
      schoolYear: schoolYear || null,
      pdfPath: `/uploads/${filename}`,
      pdfOriginalName: file.name,
    },
  });

  // Create template pages
  await prisma.templatePage.createMany({
    data: Array.from({ length: pageCount }, (_, i) => ({
      templateId: template.id,
      pageNumber: i + 1,
      pageType: "INFORMATIVE",
    })),
  });

  return Response.json({ template, pageCount });
}
