import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";

export default async function StudentsPage() {
  const students = await prisma.student.findMany({
    include: {
      guardians: { where: { isPrimary: true } },
      _count: { select: { submissions: true } },
    },
    orderBy: { fullName: "asc" },
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Estudiantes</h1>
          <p className="text-slate-500 text-sm mt-1">Perfiles reutilizables para autollenado</p>
        </div>
        <Link href="/dashboard/students/new">
          <Button>+ Nuevo Estudiante</Button>
        </Link>
      </div>

      {students.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-16 text-center">
          <div className="text-5xl mb-4">👤</div>
          <h3 className="font-semibold text-slate-700 text-lg">No hay estudiantes</h3>
          <p className="text-slate-400 text-sm mt-2 mb-6">Crea perfiles para autollenar documentos</p>
          <Link href="/dashboard/students/new">
            <Button>Crear Perfil</Button>
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-4 py-3 font-medium text-slate-600">Estudiante</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Grado</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Encargado</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Documentos</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Creado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/students/${s.id}`} className="font-medium text-slate-900 hover:text-blue-600">
                      {s.fullName}
                    </Link>
                    {s.email && <p className="text-xs text-slate-400">{s.email}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.grade ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{s.guardians[0]?.fullName ?? "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{s._count.submissions}</td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(s.createdAt)}</td>
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/students/${s.id}`}>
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
