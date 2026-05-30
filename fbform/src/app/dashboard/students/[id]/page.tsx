import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const student = await prisma.student.findUnique({
    where: { id },
    include: {
      guardians: { include: { pickupPersons: true } },
      familyInfo: true,
      submissions: {
        include: { template: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  if (!student) notFound();

  const primary = student.guardians.find((g) => g.isPrimary) ?? student.guardians[0];

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-start justify-between mb-8">
        <div>
          <Link href="/dashboard/students" className="text-sm text-blue-600 hover:text-blue-700">← Estudiantes</Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">{student.fullName}</h1>
          {student.grade && <p className="text-slate-500">Grado: {student.grade}</p>}
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/submissions/new?studentId=${student.id}`}>
            <Button size="sm">Nueva Matrícula</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <InfoCard title="👤 Datos del Estudiante">
          <Row label="Nombre completo" value={student.fullName} />
          <Row label="Fecha de nacimiento" value={formatDate(student.dateOfBirth)} />
          <Row label="Edad" value={student.age?.toString()} />
          <Row label="Género" value={student.gender === "MALE" ? "Niño/Boy" : student.gender === "FEMALE" ? "Niña/Girl" : undefined} />
          <Row label="Grado" value={student.grade} />
          <Row label="Email" value={student.email} />
          <Row label="Última escuela" value={student.lastSchool} />
          <Row label="Seguro social" value={student.socialSecurity ? "***-**-" + student.socialSecurity.slice(-4) : undefined} />
        </InfoCard>

        {primary && (
          <InfoCard title="👨‍👩‍👧 Encargado Principal">
            <Row label="Nombre" value={primary.fullName} />
            <Row label="Relación" value={primary.relationship} />
            <Row label="Email" value={primary.email} />
            <Row label="Celular" value={primary.cellPhone} />
            <Row label="Teléfono hogar" value={primary.homePhone} />
            <Row label="Trabajo" value={primary.workPhone} />
            <Row label="Empresa" value={primary.workplace} />
          </InfoCard>
        )}

        {student.familyInfo && (
          <InfoCard title="🏠 Información Familiar">
            <Row label="Dirección física" value={student.familyInfo.homeAddress} />
            <Row label="Dirección postal" value={student.familyInfo.postalAddress} />
            <Row label="Personas en el hogar" value={student.familyInfo.householdSize?.toString()} />
            <Row label="Ingreso anual" value={student.familyInfo.totalAnnualIncome ? `$${student.familyInfo.totalAnnualIncome.toLocaleString()}` : undefined} />
            <Row label="Programa" value={student.familyInfo.academicProgram} />
          </InfoCard>
        )}

        {primary?.pickupPersons && primary.pickupPersons.length > 0 && (
          <InfoCard title="🚗 Personas Autorizadas para Recogido">
            {primary.pickupPersons.map((p, i) => (
              <div key={p.id} className="py-1">
                <span className="text-sm font-medium text-slate-800">{p.name}</span>
                {p.relationship && <span className="text-xs text-slate-500 ml-2">({p.relationship})</span>}
              </div>
            ))}
          </InfoCard>
        )}
      </div>

      {student.submissions.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Documentos de Matrícula</h2>
          <div className="space-y-2">
            {student.submissions.map((s) => (
              <Link
                key={s.id}
                href={`/dashboard/submissions/${s.id}`}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors border border-slate-100"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{s.template.name}</p>
                  <p className="text-xs text-slate-500">{formatDate(s.createdAt)}</p>
                </div>
                <StatusBadge status={s.status} />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="font-semibold text-slate-800 mb-3 text-sm">{title}</h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-2 text-sm">
      <span className="text-slate-500 min-w-[120px] shrink-0">{label}:</span>
      <span className="text-slate-900">{value}</span>
    </div>
  );
}
