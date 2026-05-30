import { NextRequest } from "next/server";
import path from "path";
import { writeFile, mkdir } from "fs/promises";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { generateFilledPDF, type FieldData } from "@/lib/pdf-generator";
import { generateDocumentName } from "@/lib/utils";

export async function POST(_req: NextRequest, ctx: RouteContext<"/api/submissions/[id]/generate">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await ctx.params;

  const submission = await prisma.submission.findUnique({
    where: { id },
    include: {
      template: {
        include: {
          pages: {
            include: { fields: true },
            orderBy: { pageNumber: "asc" },
          },
        },
      },
      student: true,
      fieldValues: true,
      signatures: true,
    },
  });

  if (!submission) return Response.json({ error: "No encontrado" }, { status: 404 });

  const sourcePath = path.join(process.cwd(), "public", submission.template.pdfPath);
  const valueMap = new Map(submission.fieldValues.map((fv) => [fv.fieldId, fv.value]));

  // Build fields by page (0-indexed)
  const fieldsByPage = new Map<number, FieldData[]>();
  for (const page of submission.template.pages) {
    const pageIndex = page.pageNumber - 1;
    const pageFields: FieldData[] = page.fields.map((f) => ({
      x: f.x,
      y: f.y,
      width: f.width,
      height: f.height,
      value: valueMap.get(f.id) ?? "",
      fieldType: f.fieldType,
      fontSize: f.fontSize,
      pageWidth: 612,
      pageHeight: 792,
    }));
    if (pageFields.length > 0) fieldsByPage.set(pageIndex, pageFields);
  }

  // Build signatures by page
  const signaturesByPage = new Map<number, any[]>();
  for (const sig of submission.signatures) {
    if (!sig.fieldId) continue;
    // Find which page this field belongs to
    for (const page of submission.template.pages) {
      const field = page.fields.find((f) => f.id === sig.fieldId);
      if (field) {
        const pageIndex = page.pageNumber - 1;
        if (!signaturesByPage.has(pageIndex)) signaturesByPage.set(pageIndex, []);
        signaturesByPage.get(pageIndex)!.push({
          x: field.x,
          y: field.y,
          width: field.width,
          height: field.height,
          dataUrl: sig.dataUrl,
          pageWidth: 612,
          pageHeight: 792,
        });
      }
    }
  }

  const pdfBytes = await generateFilledPDF(sourcePath, fieldsByPage, signaturesByPage);

  const generatedDir = path.join(process.cwd(), "public", "generated");
  await mkdir(generatedDir, { recursive: true });

  const studentName = submission.student?.fullName ?? "student";
  const filename = generateDocumentName(studentName, submission.template.name);
  const outPath = path.join(generatedDir, filename);
  await writeFile(outPath, pdfBytes);

  await prisma.submission.update({
    where: { id },
    data: { generatedPdfPath: `/generated/${filename}`, status: "COMPLETED" },
  });

  return Response.json({ path: `/generated/${filename}`, filename });
}
