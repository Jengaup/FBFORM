import { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/students/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await ctx.params;
  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      guardians: { include: { pickupPersons: true } },
      familyInfo: true,
    },
  });

  if (!student) return Response.json({ error: "No encontrado" }, { status: 404 });
  return Response.json(student);
}
