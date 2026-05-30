"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { PDFPageRenderer } from "@/components/pdf/PDFPageRenderer";
import { SignaturePad } from "@/components/pdf/SignaturePad";
import { Button } from "@/components/ui/Button";
import { PAGE_TYPE_LABELS, PAGE_TYPE_COLORS, cn } from "@/lib/utils";
import { buildAutoFillData } from "@/lib/autofill";
import Link from "next/link";

type FieldDef = {
  id: string;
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
};

type Page = {
  id: string;
  pageNumber: number;
  pageType: string;
  fields: FieldDef[];
};

type Submission = {
  id: string;
  status: string;
  template: { id: string; name: string; pdfPath: string; pages: Page[] };
  student: any;
  fieldValues: { fieldId: string; value: string }[];
  signatures: { fieldId?: string; dataUrl: string }[];
};

export default function FillSubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [signatures, setSignatures] = useState<{ fieldId: string; dataUrl: string }[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [canvasDims, setCanvasDims] = useState<Record<number, { w: number; h: number }>>({});
  const [signaturePad, setSignaturePad] = useState<{ fieldId: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    fetch(`/api/submissions/${id}`)
      .then((r) => r.json())
      .then((data: Submission) => {
        setSubmission(data);

        // Load existing values
        const existing: Record<string, string> = {};
        data.fieldValues.forEach((fv) => { existing[fv.fieldId] = fv.value ?? ""; });

        // Auto-fill from student profile
        if (data.student) {
          const autoData = buildAutoFillData(data.student);
          data.template.pages.forEach((page) => {
            page.fields.forEach((f) => {
              if (!existing[f.id] && f.dataMapping && autoData[f.dataMapping]) {
                existing[f.id] = autoData[f.dataMapping];
              }
            });
          });
        }

        setValues(existing);
        setSignatures(data.signatures.filter((s) => s.fieldId).map((s) => ({ fieldId: s.fieldId!, dataUrl: s.dataUrl })));
      });
  }, [id]);

  const setValue = (fieldId: string, value: string) => {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const setSignatureForField = (fieldId: string, dataUrl: string) => {
    setSignatures((prev) => {
      const filtered = prev.filter((s) => s.fieldId !== fieldId);
      return [...filtered, { fieldId, dataUrl }];
    });
  };

  const save = async () => {
    setSaving(true);
    const fieldValues = Object.entries(values).map(([fieldId, value]) => ({ fieldId, value }));
    await fetch(`/api/submissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fieldValues, signatures }),
    });
    setSaving(false);
    setSaveMsg("Guardado ✓");
    setTimeout(() => setSaveMsg(""), 2000);
  };

  const generatePDF = async () => {
    await save();
    setGenerating(true);
    const res = await fetch(`/api/submissions/${id}/generate`, { method: "POST" });
    setGenerating(false);
    if (res.ok) router.push(`/dashboard/submissions/${id}`);
  };

  if (!submission) {
    return <div className="p-8 text-slate-400">Cargando formulario...</div>;
  }

  const { template, student } = submission;
  const page = template.pages[currentPage];
  const dims = canvasDims[currentPage];

  return (
    <div className="flex h-full">
      {/* Page list sidebar */}
      <div className="w-52 border-r border-slate-200 bg-white overflow-y-auto flex flex-col shrink-0">
        <div className="p-3 border-b border-slate-100">
          <Link href={`/dashboard/submissions/${id}`} className="text-xs text-blue-600 hover:text-blue-700">← Ver Documento</Link>
          <h2 className="font-semibold text-xs text-slate-800 mt-1 truncate">{template.name}</h2>
          {student && <p className="text-xs text-slate-400 truncate">{student.fullName}</p>}
        </div>
        <div className="flex-1 p-2 space-y-1">
          {template.pages.map((p, i) => {
            const hasFields = p.fields.length > 0;
            const filled = p.fields.filter((f) => values[f.id]?.trim() || signatures.find((s) => s.fieldId === f.id)).length;
            return (
              <button
                key={p.id}
                onClick={() => setCurrentPage(i)}
                className={cn(
                  "w-full text-left px-3 py-2.5 rounded-lg text-xs transition-colors",
                  currentPage === i ? "bg-blue-50 border border-blue-200" : "hover:bg-slate-50"
                )}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-medium text-slate-700">Pág. {p.pageNumber}</span>
                  <span className={cn("px-1.5 py-0.5 rounded-full text-xs", PAGE_TYPE_COLORS[p.pageType])}>
                    {PAGE_TYPE_LABELS[p.pageType]?.slice(0, 5)}
                  </span>
                </div>
                {hasFields && (
                  <span className={cn("text-xs", filled === p.fields.length ? "text-green-600" : "text-slate-400")}>
                    {filled}/{p.fields.length} campos
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="p-3 border-t border-slate-100 space-y-2">
          <button
            onClick={save}
            disabled={saving}
            className="w-full py-2 bg-slate-100 text-slate-700 text-xs rounded-lg hover:bg-slate-200 disabled:opacity-50"
          >
            {saving ? "Guardando..." : "💾 Guardar"}
          </button>
          <button
            onClick={generatePDF}
            disabled={generating}
            className="w-full py-2 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {generating ? "Generando..." : "📄 Generar PDF"}
          </button>
        </div>
      </div>

      {/* Main fill area */}
      <div className="flex-1 overflow-auto p-6 bg-slate-50">
        {saveMsg && (
          <div className="mb-3 text-sm text-green-600 font-medium">{saveMsg}</div>
        )}

        {page.pageType === "INFORMATIVE" ? (
          <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
            Esta es una página informativa — no requiere datos.
          </div>
        ) : student && (
          <div className="mb-4 bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-800">
            ✓ Datos autollenados de <strong>{student.fullName}</strong>. Revisa y completa los campos faltantes.
          </div>
        )}

        <div
          className="relative inline-block"
          style={{ userSelect: "none" }}
        >
          <PDFPageRenderer
            pdfUrl={template.pdfPath}
            pageNumber={page.pageNumber}
            scale={1.4}
            onRendered={(w, h) => setCanvasDims((prev) => ({ ...prev, [currentPage]: { w, h } }))}
          />

          {/* Field overlays */}
          {dims && page.fields.map((field) => {
            const value = values[field.id] ?? "";
            const sig = signatures.find((s) => s.fieldId === field.id);

            return (
              <div
                key={field.id}
                className="absolute"
                style={{ left: field.x, top: field.y, width: field.width, height: field.height }}
              >
                {field.fieldType === "SIGNATURE" || field.fieldType === "INITIALS" ? (
                  <div
                    className={cn(
                      "w-full h-full border rounded cursor-pointer hover:border-blue-400 transition-colors flex items-center justify-center",
                      sig ? "border-green-400 bg-green-50" : "border-dashed border-slate-400 bg-white/80"
                    )}
                    onClick={() => setSignaturePad({ fieldId: field.id })}
                  >
                    {sig ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={sig.dataUrl} alt="firma" className="w-full h-full object-contain p-0.5" />
                    ) : (
                      <span className="text-xs text-slate-400">✍ Firmar</span>
                    )}
                  </div>
                ) : field.fieldType === "CHECKBOX" ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={value === "true"}
                      onChange={(e) => setValue(field.id, e.target.checked ? "true" : "")}
                      className="w-4 h-4 cursor-pointer"
                    />
                  </div>
                ) : field.fieldType === "TEXTAREA" || field.fieldType === "OBSERVATIONS" ? (
                  <textarea
                    value={value}
                    onChange={(e) => setValue(field.id, e.target.value)}
                    placeholder={field.placeholder ?? field.label}
                    className="w-full h-full px-1 py-0.5 bg-blue-50/70 border border-blue-300 rounded text-slate-900 resize-none focus:outline-none focus:ring-1 focus:ring-blue-500"
                    style={{ fontSize: field.fontSize }}
                  />
                ) : field.fieldType === "DATE" ? (
                  <input
                    type="date"
                    value={value}
                    onChange={(e) => setValue(field.id, e.target.value)}
                    className="w-full h-full px-1 py-0 bg-blue-50/70 border border-blue-300 rounded text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    style={{ fontSize: field.fontSize }}
                  />
                ) : (
                  <input
                    type={field.fieldType === "NUMBER" ? "number" : field.fieldType === "EMAIL_FIELD" ? "email" : field.fieldType === "PHONE" ? "tel" : "text"}
                    value={value}
                    onChange={(e) => setValue(field.id, e.target.value)}
                    placeholder={field.placeholder ?? field.label}
                    className="w-full h-full px-1 py-0 bg-blue-50/70 border border-blue-300 rounded text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    style={{ fontSize: field.fontSize }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Signature pad modal */}
      {signaturePad && (
        <SignaturePad
          onSave={(dataUrl) => {
            setSignatureForField(signaturePad.fieldId, dataUrl);
            setSignaturePad(null);
          }}
          onCancel={() => setSignaturePad(null)}
          existingDataUrl={signatures.find((s) => s.fieldId === signaturePad.fieldId)?.dataUrl}
        />
      )}
    </div>
  );
}
