"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import Link from "next/link";

type Template = { id: string; name: string; schoolYear?: string };
type Student = { id: string; fullName: string; grade?: string };

function NewSubmissionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [templateId, setTemplateId] = useState(searchParams.get("templateId") ?? "");
  const [studentId, setStudentId] = useState(searchParams.get("studentId") ?? "");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/templates").then((r) => r.json()),
      fetch("/api/students").then((r) => r.json()),
    ]).then(([t, s]) => {
      setTemplates(t);
      setStudents(s);
    });
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateId) return;
    setCreating(true);
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ templateId, studentId: studentId || null }),
    });
    const data = await res.json();
    setCreating(false);
    if (res.ok) router.push(`/dashboard/submissions/${data.id}/fill`);
  };

  return (
    <div className="p-8 max-w-lg">
      <Link href="/dashboard/submissions" className="text-sm text-blue-600 hover:text-blue-700">← Documentos</Link>
      <h1 className="text-2xl font-bold text-slate-900 mt-2 mb-6">Nueva Matrícula</h1>

      <form onSubmit={handleCreate} className="space-y-6 bg-white border border-slate-200 rounded-xl p-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Plantilla PDF <span className="text-red-500">*</span>
          </label>
          <select
            required
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">— Selecciona una plantilla —</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} {t.schoolYear ? `(${t.schoolYear})` : ""}
              </option>
            ))}
          </select>
          {templates.length === 0 && (
            <p className="text-xs text-orange-600 mt-1">
              No hay plantillas. <Link href="/dashboard/templates/new" className="underline">Sube una primero</Link>.
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Estudiante (opcional)</label>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">— Sin estudiante —</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} {s.grade ? `(${s.grade})` : ""}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-400 mt-1">Selecciona un estudiante para autollenar los campos con sus datos.</p>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" loading={creating} disabled={!templateId}>
            Crear y Llenar
          </Button>
          <Link href="/dashboard/submissions">
            <Button type="button" variant="secondary">Cancelar</Button>
          </Link>
        </div>
      </form>
    </div>
  );
}

export default function NewSubmissionPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400">Cargando...</div>}>
      <NewSubmissionForm />
    </Suspense>
  );
}
