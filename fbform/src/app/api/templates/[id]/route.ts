import { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/templates/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await ctx.params;

  const template = await prisma.template.findUnique({
    where: { id },
    include: {
      pages: {
        include: { fields: { orderBy: { order: "asc" } } },
        orderBy: { pageNumber: "asc" },
      },
    },
  });

  if (!template) return Response.json({ error: "No encontrado" }, { status: 404 });
  return Response.json(template);
}
