import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDate, PAGE_TYPE_COLORS, PAGE_TYPE_LABELS } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export default async function TemplatesPage() {
  const templates = await prisma.template.findMany({
    include: {
      pages: { orderBy: { pageNumber: "asc" } },
      _count: { select: { submissions: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Plantillas PDF</h1>
          <p className="text-slate-500 text-sm mt-1">Gestiona los paquetes de matrícula</p>
        </div>
        <Link href="/dashboard/templates/new">
          <Button>+ Nueva Plantilla</Button>
        </Link>
      </div>

      {templates.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-16 text-center">
          <div className="text-5xl mb-4">📄</div>
          <h3 className="font-semibold text-slate-700 text-lg">No hay plantillas</h3>
          <p className="text-slate-400 text-sm mt-2 mb-6">Sube tu primer paquete PDF de matrícula</p>
          <Link href="/dashboard/templates/new">
            <Button>Subir PDF</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {templates.map((t) => {
            const fillablePages = t.pages.filter((p) => p.pageType !== "INFORMATIVE");
            return (
              <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="text-2xl">📄</div>
                  <span className="text-xs text-slate-400">{formatDate(t.createdAt)}</span>
                </div>
                <h3 className="font-semibold text-slate-900 text-base">{t.name}</h3>
                {t.schoolYear && <p className="text-xs text-slate-500 mt-0.5">Año: {t.schoolYear}</p>}
                {t.description && <p className="text-sm text-slate-600 mt-2 line-clamp-2">{t.description}</p>}

                <div className="mt-4 flex gap-3 text-xs text-slate-500">
                  <span>{t.pages.length} páginas</span>
                  <span>{fillablePages.length} llenables</span>
                  <span>{t._count.submissions} usos</span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1">
                  {Array.from(new Set(t.pages.map((p) => p.pageType))).slice(0, 4).map((pt) => (
                    <span key={pt} className={`text-xs px-2 py-0.5 rounded-full ${PAGE_TYPE_COLORS[pt]}`}>
                      {PAGE_TYPE_LABELS[pt]}
                    </span>
                  ))}
                </div>

                <div className="mt-4 flex gap-2">
                  <Link href={`/dashboard/templates/${t.id}/editor`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">Editar Campos</Button>
                  </Link>
                  <Link href={`/dashboard/submissions/new?templateId=${t.id}`}>
                    <Button size="sm">Usar</Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
