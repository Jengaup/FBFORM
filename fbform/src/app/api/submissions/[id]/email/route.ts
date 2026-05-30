import { NextRequest } from "next/server";
import path from "path";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/submissions/[id]/email">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await ctx.params;
  const { to, subject, body } = await req.json();

  if (!to || !Array.isArray(to) || to.length === 0) {
    return Response.json({ error: "Destinatarios requeridos" }, { status: 400 });
  }

  const submission = await prisma.submission.findUnique({
    where: { id },
    select: { generatedPdfPath: true, template: { select: { name: true } } },
  });

  if (!submission?.generatedPdfPath) {
    return Response.json({ error: "PDF no generado aún" }, { status: 400 });
  }

  const pdfPath = path.join(process.cwd(), "public", submission.generatedPdfPath);
  const filename = path.basename(submission.generatedPdfPath);

  const log = await prisma.emailLog.create({
    data: {
      submissionId: id,
      userId: session.userId,
      toEmails: to,
      subject,
      body,
      status: "PENDING",
    },
  });

  const result = await sendEmail({
    to,
    subject,
    body,
    attachments: [{ filename, path: pdfPath }],
  });

  await prisma.emailLog.update({
    where: { id: log.id },
    data: {
      status: result.success ? "SENT" : "FAILED",
      errorMessage: result.error ?? null,
      sentAt: result.success ? new Date() : null,
    },
  });

  if (result.success) {
    await prisma.submission.update({ where: { id }, data: { status: "SENT" } });
  }

  return Response.json({ success: result.success, error: result.error });
}
