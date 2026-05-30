import { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/templates/[id]/pages">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await ctx.params;
  const { pageId, pageType, title } = await req.json();

  const page = await prisma.templatePage.update({
    where: { id: pageId, templateId: id },
    data: { pageType, title: title ?? undefined },
  });

  return Response.json(page);
}
