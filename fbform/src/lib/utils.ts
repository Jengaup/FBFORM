import { type ClassValue, clsx } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function generateDocumentName(
  studentName: string,
  templateName: string,
  date: Date = new Date()
): string {
  const safe = (s: string) => s.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
  const d = date.toISOString().split("T")[0];
  return `${safe(studentName)}_${safe(templateName)}_${d}.pdf`;
}

export const PAGE_TYPE_LABELS: Record<string, string> = {
  INFORMATIVE: "Informativa",
  FORM: "Formulario",
  AUTHORIZATION: "Autorización",
  SIGNATURE: "Firma",
  MEDICAL: "Médica",
  ECONOMIC: "Económica",
  CHECKLIST: "Checklist",
  ANNEX: "Anexo",
};

export const PAGE_TYPE_COLORS: Record<string, string> = {
  INFORMATIVE: "bg-gray-100 text-gray-600",
  FORM: "bg-blue-100 text-blue-700",
  AUTHORIZATION: "bg-orange-100 text-orange-700",
  SIGNATURE: "bg-purple-100 text-purple-700",
  MEDICAL: "bg-green-100 text-green-700",
  ECONOMIC: "bg-yellow-100 text-yellow-700",
  CHECKLIST: "bg-cyan-100 text-cyan-700",
  ANNEX: "bg-pink-100 text-pink-700",
};

export const FIELD_TYPE_LABELS: Record<string, string> = {
  TEXT: "Texto corto",
  TEXTAREA: "Texto largo",
  DATE: "Fecha",
  NUMBER: "Número",
  PHONE: "Teléfono",
  EMAIL_FIELD: "Email",
  ADDRESS: "Dirección",
  CHECKBOX: "Checkbox",
  RADIO: "Radio",
  DROPDOWN: "Lista",
  SIGNATURE: "Firma",
  INITIALS: "Iniciales",
  IMAGE: "Imagen/Foto",
  OBSERVATIONS: "Observaciones",
};

export const DATA_MAPPINGS = [
  { value: "student.fullName", label: "Nombre del Estudiante" },
  { value: "student.firstName", label: "Primer Nombre" },
  { value: "student.lastName", label: "Apellido" },
  { value: "student.dateOfBirth", label: "Fecha de Nacimiento" },
  { value: "student.age", label: "Edad" },
  { value: "student.gender", label: "Género" },
  { value: "student.grade", label: "Grado" },
  { value: "student.socialSecurity", label: "Seguro Social (Estudiante)" },
  { value: "student.email", label: "Email del Estudiante" },
  { value: "student.lastSchool", label: "Escuela Anterior" },
  { value: "guardian.fullName", label: "Nombre del Encargado" },
  { value: "guardian.email", label: "Email del Encargado" },
  { value: "guardian.cellPhone", label: "Celular del Encargado" },
  { value: "guardian.homePhone", label: "Teléfono del Hogar" },
  { value: "guardian.workPhone", label: "Teléfono del Trabajo" },
  { value: "guardian.workplace", label: "Lugar de Trabajo" },
  { value: "guardian.socialSecurity", label: "Seguro Social (Encargado)" },
  { value: "family.homeAddress", label: "Dirección Física" },
  { value: "family.postalAddress", label: "Dirección Postal" },
  { value: "family.householdSize", label: "Personas en el Hogar" },
  { value: "family.totalAnnualIncome", label: "Ingreso Anual Total" },
  { value: "family.academicProgram", label: "Programa Académico" },
];
