import { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/submissions/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await ctx.params;
  const submission = await prisma.submission.findUnique({
    where: { id },
    include: {
      template: {
        include: {
          pages: {
            include: { fields: { orderBy: { order: "asc" } } },
            orderBy: { pageNumber: "asc" },
          },
        },
      },
      student: {
        include: { guardians: true, familyInfo: true },
      },
      fieldValues: true,
      signatures: true,
      emailLogs: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!submission) return Response.json({ error: "No encontrado" }, { status: 404 });
  return Response.json(submission);
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/submissions/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await ctx.params;
  const body = await req.json();

  const { fieldValues, signatures, status, notes } = body;

  // Upsert field values
  if (fieldValues) {
    for (const fv of fieldValues) {
      await prisma.submissionFieldValue.upsert({
        where: { submissionId_fieldId: { submissionId: id, fieldId: fv.fieldId } },
        update: { value: fv.value },
        create: { submissionId: id, fieldId: fv.fieldId, value: fv.value },
      });
    }
  }

  // Save signatures
  if (signatures) {
    await prisma.submissionSignature.deleteMany({ where: { submissionId: id } });
    for (const sig of signatures) {
      await prisma.submissionSignature.create({
        data: {
          submissionId: id,
          fieldId: sig.fieldId ?? null,
          dataUrl: sig.dataUrl,
        },
      });
    }
  }

  const updated = await prisma.submission.update({
    where: { id },
    data: {
      status: status ?? undefined,
      notes: notes ?? undefined,
    },
  });

  return Response.json(updated);
}
