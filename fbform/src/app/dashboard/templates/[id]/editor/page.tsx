"use client";

import { useEffect, useState, use } from "react";
import { FieldOverlayEditor, type FieldDef } from "@/components/pdf/FieldOverlayEditor";
import { PAGE_TYPE_LABELS, PAGE_TYPE_COLORS, cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import Link from "next/link";

const PAGE_TYPES = ["INFORMATIVE", "FORM", "AUTHORIZATION", "SIGNATURE", "MEDICAL", "ECONOMIC", "CHECKLIST", "ANNEX"];

type Page = {
  id: string;
  pageNumber: number;
  pageType: string;
  title?: string;
  fields: FieldDef[];
};

type Template = {
  id: string;
  name: string;
  pdfPath: string;
  pages: Page[];
};

export default function TemplateEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [template, setTemplate] = useState<Template | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    fetch(`/api/templates/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setTemplate(data);
        setLoading(false);
      });
  }, [id]);

  const updatePageType = async (pageId: string, pageType: string) => {
    const res = await fetch(`/api/templates/${id}/pages`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageId, pageType }),
    });
    if (res.ok) {
      setTemplate((prev) =>
        prev
          ? {
              ...prev,
              pages: prev.pages.map((p) => (p.id === pageId ? { ...p, pageType } : p)),
            }
          : prev
      );
    }
  };

  const saveFields = async (pageId: string, fields: FieldDef[]) => {
    const res = await fetch(`/api/templates/${id}/fields`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pageId, fields }),
    });
    if (res.ok) {
      setTemplate((prev) =>
        prev
          ? {
              ...prev,
              pages: prev.pages.map((p) =>
                p.id === pageId ? { ...p, fields } : p
              ),
            }
          : prev
      );
      setSaveMsg("Campos guardados ✓");
      setTimeout(() => setSaveMsg(""), 2000);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="text-slate-400">Cargando plantilla...</div>
      </div>
    );
  }

  if (!template) return <div className="p-8 text-red-500">Plantilla no encontrada</div>;

  const page = template.pages[currentPage];

  return (
    <div className="flex h-full">
      {/* Page thumbnails sidebar */}
      <div className="w-52 border-r border-slate-200 bg-white overflow-y-auto flex flex-col shrink-0">
        <div className="p-3 border-b border-slate-100">
          <Link href="/dashboard/templates" className="text-xs text-blue-600 hover:text-blue-700">← Plantillas</Link>
          <h2 className="font-semibold text-sm text-slate-800 mt-1 truncate">{template.name}</h2>
        </div>
        <div className="flex-1 p-2 space-y-1">
          {template.pages.map((p, i) => (
            <button
              key={p.id}
              onClick={() => setCurrentPage(i)}
              className={cn(
                "w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors",
                currentPage === i ? "bg-blue-50 border border-blue-200" : "hover:bg-slate-50"
              )}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-slate-700">Pág. {p.pageNumber}</span>
                <span className={cn("px-1.5 py-0.5 rounded-full text-xs", PAGE_TYPE_COLORS[p.pageType])}>
                  {PAGE_TYPE_LABELS[p.pageType]?.slice(0, 5)}
                </span>
              </div>
              <span className="text-slate-400">{p.fields.length} campos</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main editor */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="px-6 py-3 border-b border-slate-200 bg-white flex items-center gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-700">Tipo de página:</span>
            <select
              value={page.pageType}
              onChange={(e) => updatePageType(page.id, e.target.value)}
              className="px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {PAGE_TYPES.map((t) => (
                <option key={t} value={t}>{PAGE_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </div>

          {saveMsg && <span className="text-sm text-green-600 font-medium">{saveMsg}</span>}

          <div className="ml-auto flex items-center gap-2">
            <Link href={`/dashboard/submissions/new?templateId=${id}`}>
              <Button size="sm">Usar Plantilla</Button>
            </Link>
          </div>
        </div>

        {/* Editor area */}
        <div className="flex-1 overflow-auto p-6 bg-slate-50">
          {page.pageType === "INFORMATIVE" ? (
            <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
              <strong>Página informativa</strong> — Esta página no tiene campos llenables. Cambia el tipo si necesitas agregar campos.
            </div>
          ) : (
            <div className="mb-4 bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
              <strong>Modo editor:</strong> Dibuja rectángulos sobre el PDF para crear campos de datos.
            </div>
          )}

          <FieldOverlayEditor
            pdfUrl={template.pdfPath}
            pageNumber={page.pageNumber}
            initialFields={page.fields}
            onSave={(fields) => saveFields(page.id, fields)}
            readOnly={page.pageType === "INFORMATIVE"}
          />
        </div>
      </div>
    </div>
  );
}
