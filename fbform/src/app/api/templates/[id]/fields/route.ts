import { NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/templates/[id]/fields">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "No autorizado" }, { status: 401 });

  const { id } = await ctx.params;
  const { pageId, fields } = await req.json();

  // Verify page belongs to template
  const page = await prisma.templatePage.findFirst({ where: { id: pageId, templateId: id } });
  if (!page) return Response.json({ error: "Página no encontrada" }, { status: 404 });

  await prisma.templateField.deleteMany({ where: { templatePageId: pageId } });

  const created = await prisma.templateField.createMany({
    data: fields.map((f: any, i: number) => ({
      templatePageId: pageId,
      label: f.label,
      fieldType: f.fieldType,
      dataMapping: f.dataMapping ?? null,
      placeholder: f.placeholder ?? null,
      required: f.required ?? false,
      x: f.x,
      y: f.y,
      width: f.width,
      height: f.height,
      fontSize: f.fontSize ?? 11,
      order: i,
    })),
  });

  return Response.json({ count: created.count });
}
