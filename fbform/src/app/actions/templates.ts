"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export async function updatePageType(pageId: string, pageType: string) {
  const session = await getSession();
  if (!session) return { error: "No autorizado" };

  await prisma.templatePage.update({
    where: { id: pageId },
    data: { pageType: pageType as any },
  });

  revalidatePath("/dashboard/templates");
  return { success: true };
}

export async function saveTemplateFields(
  templateId: string,
  pageId: string,
  fields: Array<{
    id?: string;
    label: string;
    fieldType: string;
    dataMapping?: string;
    placeholder?: string;
    required: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    fontSize: number;
    order: number;
  }>
) {
  const session = await getSession();
  if (!session) return { error: "No autorizado" };

  // Delete existing fields for this page
  await prisma.templateField.deleteMany({ where: { templatePageId: pageId } });

  // Create new fields
  await prisma.templateField.createMany({
    data: fields.map((f) => ({
      templatePageId: pageId,
      label: f.label,
      fieldType: f.fieldType as any,
      dataMapping: f.dataMapping ?? null,
      placeholder: f.placeholder ?? null,
      required: f.required,
      x: f.x,
      y: f.y,
      width: f.width,
      height: f.height,
      fontSize: f.fontSize,
      order: f.order,
    })),
  });

  revalidatePath(`/dashboard/templates/${templateId}/editor`);
  return { success: true };
}

export async function deleteTemplate(id: string) {
  const session = await getSession();
  if (!session) redirect("/login");

  await prisma.template.delete({ where: { id } });
  revalidatePath("/dashboard/templates");
  redirect("/dashboard/templates");
}
