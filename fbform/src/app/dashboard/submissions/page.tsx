import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";

export default async function SubmissionsPage() {
  const submissions = await prisma.submission.findMany({
    include: {
      template: { select: { name: true } },
      student: { select: { fullName: true, grade: true } },
      user: { select: { name: true } },
      _count: { select: { emailLogs: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Documentos de Matrícula</h1>
          <p className="text-slate-500 text-sm mt-1">Historial de formularios completados y enviados</p>
        </div>
        <Link href="/dashboard/submissions/new">
          <Button>+ Nueva Matrícula</Button>
        </Link>
      </div>

      {submissions.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-16 text-center">
          <div className="text-5xl mb-4">📋</div>
          <h3 className="font-semibold text-slate-700 text-lg">No hay documentos</h3>
          <p className="text-slate-400 text-sm mt-2 mb-6">Comienza completando una matrícula</p>
          <Link href="/dashboard/submissions/new">
            <Button>Completar Matrícula</Button>
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-4 py-3 font-medium text-slate-600">Estudiante</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Plantilla</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Estado</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Emails</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Actualizado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{s.student?.fullName ?? "Sin estudiante"}</p>
                    {s.student?.grade && <p className="text-xs text-slate-400">{s.student.grade}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.template.name}</td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                  <td className="px-4 py-3 text-slate-600">{s._count.emailLogs}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(s.updatedAt)}</td>
                  <td className="px-4 py-3 flex gap-1">
                    <Link href={`/dashboard/submissions/${s.id}/fill`}>
                      <Button variant="ghost" size="sm">Editar</Button>
                    </Link>
                    <Link href={`/dashboard/submissions/${s.id}`}>
                      <Button variant="ghost" size="sm">Ver</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
