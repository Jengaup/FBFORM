"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/utils";

type Submission = {
  id: string;
  status: string;
  generatedPdfPath?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  template: { id: string; name: string };
  student?: { id: string; fullName: string; grade?: string };
  user: { name?: string; email: string };
  emailLogs: { id: string; toEmails: string[]; subject: string; status: string; createdAt: string; sentAt?: string }[];
};

export default function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [emailModal, setEmailModal] = useState(false);
  const [sending, setSending] = useState(false);
  const [toEmails, setToEmails] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sendMsg, setSendMsg] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetch(`/api/submissions/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setSubmission(data);
        if (data.student) {
          setSubject(`Documentos de Matrícula - ${data.student.fullName}`);
          setBody(`Estimada familia,\n\nAdjunto encontrará los documentos de matrícula completados para ${data.student.fullName}.\n\nSaludos,\nFroebel Bilingual School`);
        } else {
          setSubject(`Documentos de Matrícula - ${data.template.name}`);
          setBody("Estimada familia,\n\nAdjunto encontrará los documentos de matrícula completados.\n\nSaludos,\nFroebel Bilingual School");
        }
      });
  }, [id]);

  const generatePDF = async () => {
    setGenerating(true);
    const res = await fetch(`/api/submissions/${id}/generate`, { method: "POST" });
    const data = await res.json();
    setGenerating(false);
    if (res.ok) {
      setSubmission((prev) => prev ? { ...prev, generatedPdfPath: data.path, status: "COMPLETED" } : prev);
    }
  };

  const sendEmail = async () => {
    const to = toEmails.split(",").map((e) => e.trim()).filter(Boolean);
    if (to.length === 0) return;
    setSending(true);
    const res = await fetch(`/api/submissions/${id}/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, subject, body }),
    });
    const data = await res.json();
    setSending(false);
    setSendMsg(data.success ? "Email enviado con éxito ✓" : `Error: ${data.error}`);
    if (data.success) {
      setEmailModal(false);
      setSubmission((prev) =>
        prev ? {
          ...prev,
          status: "SENT",
          emailLogs: [{ id: Date.now().toString(), toEmails: to, subject, status: "SENT", createdAt: new Date().toISOString() }, ...prev.emailLogs],
        } : prev
      );
    }
  };

  if (!submission) return <div className="p-8 text-slate-400">Cargando...</div>;

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-start justify-between mb-8">
        <div>
          <Link href="/dashboard/submissions" className="text-sm text-blue-600 hover:text-blue-700">← Documentos</Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">{submission.template.name}</h1>
          {submission.student && (
            <p className="text-slate-500">
              Estudiante:{" "}
              <Link href={`/dashboard/students/${submission.student.id}`} className="text-blue-600 hover:underline">
                {submission.student.fullName}
              </Link>
              {submission.student.grade && ` · ${submission.student.grade}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={submission.status} />
        </div>
      </div>

      {sendMsg && (
        <div className={`mb-4 p-3 rounded-xl text-sm ${sendMsg.startsWith("Error") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}>
          {sendMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link href={`/dashboard/submissions/${id}/fill`} className="block">
          <div className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow cursor-pointer">
            <div className="text-2xl mb-2">✍️</div>
            <p className="font-medium text-slate-800 text-sm">Llenar / Editar</p>
            <p className="text-xs text-slate-400">Completar campos del formulario</p>
          </div>
        </Link>

        <div
          className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow cursor-pointer"
          onClick={generatePDF}
        >
          <div className="text-2xl mb-2">{generating ? "⏳" : "📄"}</div>
          <p className="font-medium text-slate-800 text-sm">{generating ? "Generando..." : "Generar PDF"}</p>
          <p className="text-xs text-slate-400">Crear PDF final con los datos</p>
        </div>

        {submission.generatedPdfPath ? (
          <div className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow">
            <div className="flex gap-2 mb-2">
              <a href={submission.generatedPdfPath} download target="_blank" className="flex-1">
                <div className="text-2xl mb-1">⬇️</div>
                <p className="font-medium text-slate-800 text-sm">Descargar PDF</p>
              </a>
            </div>
            <button onClick={() => setEmailModal(true)} className="w-full text-left">
              <div className="text-2xl mb-1">📧</div>
              <p className="font-medium text-slate-800 text-sm">Enviar por Email</p>
              <p className="text-xs text-slate-400">Adjuntar PDF y enviar</p>
            </button>
          </div>
        ) : (
          <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-4">
            <div className="text-2xl mb-2 opacity-40">📧</div>
            <p className="font-medium text-slate-500 text-sm">Enviar por Email</p>
            <p className="text-xs text-slate-400">Genera el PDF primero</p>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="grid grid-cols-2 gap-4 mb-8 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <p className="text-xs text-slate-500">Plantilla</p>
          <p className="text-sm font-medium text-slate-800">{submission.template.name}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Estado</p>
          <StatusBadge status={submission.status} />
        </div>
        <div>
          <p className="text-xs text-slate-500">Creado por</p>
          <p className="text-sm text-slate-700">{submission.user.name ?? submission.user.email}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Última actualización</p>
          <p className="text-sm text-slate-700">{formatDate(submission.updatedAt)}</p>
        </div>
      </div>

      {/* Email history */}
      {submission.emailLogs.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="font-semibold text-slate-800 mb-3 text-sm">Historial de Emails</h2>
          <div className="space-y-2">
            {submission.emailLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg text-xs">
                <div>
                  <p className="font-medium text-slate-700">{log.subject}</p>
                  <p className="text-slate-500">Para: {log.toEmails.join(", ")}</p>
                </div>
                <div className="text-right">
                  <span className={log.status === "SENT" ? "text-green-600" : "text-red-600"}>{log.status}</span>
                  <p className="text-slate-400">{formatDate(log.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Email Modal */}
      {emailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <h3 className="font-semibold text-slate-900 text-lg mb-4">Enviar por Email</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Destinatarios <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={toEmails}
                  onChange={(e) => setToEmails(e.target.value)}
                  placeholder="email@ejemplo.com, otro@ejemplo.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-slate-400 mt-1">Separa múltiples emails con coma</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Asunto</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mensaje</label>
                <textarea
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <Button variant="ghost" onClick={() => setEmailModal(false)}>Cancelar</Button>
              <Button onClick={sendEmail} loading={sending} disabled={!toEmails.trim()}>
                Enviar Email
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
