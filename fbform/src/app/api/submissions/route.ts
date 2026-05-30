import { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const submissions = await prisma.submission.findMany({
    include: {
      template: { select: { id: true, name: true } },
      student: { select: { id: true, fullName: true, grade: true } },
      user: { select: { id: true, name: true, email: true } },
      _count: { select: { emailLogs: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return Response.json(submissions);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { templateId, studentId } = await req.json();

  const submission = await prisma.submission.create({
    data: {
      templateId,
      studentId: studentId ?? null,
      userId: session.userId,
      status: "DRAFT",
    },
  });

  return Response.json(submission, { status: 201 });
}
