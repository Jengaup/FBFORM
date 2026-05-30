"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function createStudent(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  const fullName = String(formData.get("fullName") || "").trim();
  if (!fullName) return { error: "Nombre requerido" };

  const student = await prisma.student.create({
    data: {
      fullName,
      firstName: String(formData.get("firstName") || ""),
      lastName: String(formData.get("lastName") || ""),
      grade: String(formData.get("grade") || ""),
      gender: (formData.get("gender") as "MALE" | "FEMALE" | null) ?? undefined,
      age: formData.get("age") ? Number(formData.get("age")) : undefined,
      dateOfBirth: formData.get("dateOfBirth") ? new Date(String(formData.get("dateOfBirth"))) : undefined,
      email: String(formData.get("email") || "") || undefined,
      lastSchool: String(formData.get("lastSchool") || "") || undefined,
      studiedAtFroebel: formData.get("studiedAtFroebel") === "true",
      lastAcademicYear: String(formData.get("lastAcademicYear") || "") || undefined,
      siblingsAtSchool: formData.get("siblingsAtSchool") ? Number(formData.get("siblingsAtSchool")) : 0,
    },
  });

  // Create guardian if provided
  const guardianName = String(formData.get("guardianName") || "").trim();
  if (guardianName) {
    await prisma.guardian.create({
      data: {
        studentId: student.id,
        fullName: guardianName,
        relationship: String(formData.get("guardianRelationship") || "Parent"),
        email: String(formData.get("guardianEmail") || "") || undefined,
        cellPhone: String(formData.get("guardianCellPhone") || "") || undefined,
        homePhone: String(formData.get("guardianHomePhone") || "") || undefined,
        workplace: String(formData.get("guardianWorkplace") || "") || undefined,
        isPrimary: true,
      },
    });
  }

  // Create family info if provided
  const homeAddress = String(formData.get("homeAddress") || "").trim();
  if (homeAddress) {
    await prisma.familyInfo.create({
      data: {
        studentId: student.id,
        homeAddress,
        postalAddress: String(formData.get("postalAddress") || "") || undefined,
        householdSize: formData.get("householdSize") ? Number(formData.get("householdSize")) : undefined,
        totalAnnualIncome: formData.get("totalAnnualIncome") ? Number(formData.get("totalAnnualIncome")) : undefined,
        academicProgram: String(formData.get("academicProgram") || "") || undefined,
      },
    });
  }

  revalidatePath("/dashboard/students");
  redirect(`/dashboard/students/${student.id}`);
}

export async function updateStudent(id: string, formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");

  await prisma.student.update({
    where: { id },
    data: {
      fullName: String(formData.get("fullName") || "").trim(),
      firstName: String(formData.get("firstName") || ""),
      lastName: String(formData.get("lastName") || ""),
      grade: String(formData.get("grade") || ""),
      gender: (formData.get("gender") as "MALE" | "FEMALE" | null) ?? undefined,
      age: formData.get("age") ? Number(formData.get("age")) : undefined,
      dateOfBirth: formData.get("dateOfBirth") ? new Date(String(formData.get("dateOfBirth"))) : undefined,
      email: String(formData.get("email") || "") || undefined,
      lastSchool: String(formData.get("lastSchool") || "") || undefined,
    },
  });

  revalidatePath(`/dashboard/students/${id}`);
  redirect(`/dashboard/students/${id}`);
}

export async function deleteStudent(id: string) {
  const session = await getSession();
  if (!session) redirect("/login");

  await prisma.student.delete({ where: { id } });
  revalidatePath("/dashboard/students");
  redirect("/dashboard/students");
}
