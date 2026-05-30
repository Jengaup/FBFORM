import type { Student, Guardian, FamilyInfo } from "@prisma/client";

type StudentWithRelations = Student & {
  guardians: Guardian[];
  familyInfo: FamilyInfo | null;
};

export function buildAutoFillData(student: StudentWithRelations): Record<string, string> {
  const primary = student.guardians.find((g) => g.isPrimary) ?? student.guardians[0];
  const family = student.familyInfo;

  const genderLabel = student.gender === "MALE" ? "Niño/Boy" : student.gender === "FEMALE" ? "Niña/Girl" : "";

  const data: Record<string, string> = {
    "student.fullName": student.fullName ?? "",
    "student.firstName": student.firstName ?? "",
    "student.lastName": student.lastName ?? "",
    "student.dateOfBirth": student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString("en-US") : "",
    "student.age": String(student.age ?? ""),
    "student.gender": genderLabel,
    "student.grade": student.grade ?? "",
    "student.socialSecurity": student.socialSecurity ?? "",
    "student.email": student.email ?? "",
    "student.lastSchool": student.lastSchool ?? "",
  };

  if (primary) {
    data["guardian.fullName"] = primary.fullName ?? "";
    data["guardian.email"] = primary.email ?? "";
    data["guardian.cellPhone"] = primary.cellPhone ?? "";
    data["guardian.homePhone"] = primary.homePhone ?? "";
    data["guardian.workPhone"] = primary.workPhone ?? "";
    data["guardian.workplace"] = primary.workplace ?? "";
    data["guardian.socialSecurity"] = primary.socialSecurity ?? "";
  }

  if (family) {
    data["family.homeAddress"] = family.homeAddress ?? "";
    data["family.postalAddress"] = family.postalAddress ?? "";
    data["family.householdSize"] = String(family.householdSize ?? "");
    data["family.totalAnnualIncome"] = family.totalAnnualIncome ? `$${family.totalAnnualIncome.toLocaleString()}` : "";
    data["family.academicProgram"] = family.academicProgram ?? "";
  }

  return data;
}
