import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const students = await prisma.student.findMany({
    include: {
      guardians: { where: { isPrimary: true } },
      _count: { select: { submissions: true } },
    },
    orderBy: { fullName: "asc" },
  });

  return Response.json(students);
}
