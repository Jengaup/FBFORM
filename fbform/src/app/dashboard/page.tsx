import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";

export default async function DashboardPage() {
  const session = await getSession();

  const [templateCount, studentCount, submissionCount, recentSubmissions] = await Promise.all([
    prisma.template.count(),
    prisma.student.count(),
    prisma.submission.count(),
    prisma.submission.findMany({
      take: 5,
      orderBy: { updatedAt: "desc" },
      include: {
        template: { select: { name: true } },
        student: { select: { fullName: true } },
      },
    }),
  ]);

  const stats = [
    { label: "Plantillas PDF", value: templateCount, icon: "📄", href: "/dashboard/templates", color: "bg-blue-50 text-blue-700" },
    { label: "Estudiantes", value: studentCount, icon: "👤", href: "/dashboard/students", color: "bg-green-50 text-green-700" },
    { label: "Documentos", value: submissionCount, icon: "📋", href: "/dashboard/submissions", color: "bg-purple-50 text-purple-700" },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Bienvenido, {session?.name ?? "Usuario"}
        </h1>
        <p className="text-slate-500 mt-1">Sistema de Matrícula Digital — Froebel Bilingual School</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${stat.color}`}>
                {stat.icon}
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
                <p className="text-sm text-slate-500">{stat.label}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">Documentos Recientes</h2>
            <Link href="/dashboard/submissions" className="text-sm text-blue-600 hover:text-blue-700">Ver todos</Link>
          </div>
          <div className="space-y-3">
            {recentSubmissions.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No hay documentos aún</p>
            ) : (
              recentSubmissions.map((s) => (
                <Link
                  key={s.id}
                  href={`/dashboard/submissions/${s.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{s.student?.fullName ?? "Sin estudiante"}</p>
                    <p className="text-xs text-slate-500">{s.template.name} · {formatDate(s.updatedAt)}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Acciones Rápidas</h2>
          <div className="space-y-2">
            <Link href="/dashboard/templates/new" className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors text-sm">
              <span className="text-xl">📤</span>
              <div>
                <p className="font-medium text-slate-800">Subir PDF de Matrícula</p>
                <p className="text-xs text-slate-500">Crear una nueva plantilla desde un PDF</p>
              </div>
            </Link>
            <Link href="/dashboard/students/new" className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors text-sm">
              <span className="text-xl">👤</span>
              <div>
                <p className="font-medium text-slate-800">Registrar Estudiante</p>
                <p className="text-xs text-slate-500">Crear perfil reutilizable</p>
              </div>
            </Link>
            <Link href="/dashboard/submissions/new" className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors text-sm">
              <span className="text-xl">✍️</span>
              <div>
                <p className="font-medium text-slate-800">Completar Matrícula</p>
                <p className="text-xs text-slate-500">Llenar y enviar documentos</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
