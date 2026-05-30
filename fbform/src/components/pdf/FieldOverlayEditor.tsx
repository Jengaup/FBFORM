"use client";

import { useState, useRef, useCallback } from "react";
import { PDFPageRenderer } from "./PDFPageRenderer";
import { FIELD_TYPE_LABELS, DATA_MAPPINGS, cn } from "@/lib/utils";

export type FieldDef = {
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

interface Props {
  pdfUrl: string;
  pageNumber: number;
  initialFields?: FieldDef[];
  onSave: (fields: FieldDef[]) => Promise<void>;
  readOnly?: boolean;
}

type DrawingState = { startX: number; startY: number } | null;
type DragState = { fieldId: string; offsetX: number; offsetY: number } | null;

function genId() {
  return Math.random().toString(36).slice(2);
}

export function FieldOverlayEditor({ pdfUrl, pageNumber, initialFields = [], onSave, readOnly }: Props) {
  const [fields, setFields] = useState<FieldDef[]>(initialFields);
  const [selected, setSelected] = useState<string | null>(null);
  const [drawing, setDrawing] = useState<DrawingState>(null);
  const [dragging, setDragging] = useState<DragState>(null);
  const [pendingField, setPendingField] = useState<Partial<FieldDef> | null>(null);
  const [canvasDims, setCanvasDims] = useState({ w: 0, h: 0 });
  const [saving, setSaving] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  const getRelativePos = (e: React.MouseEvent) => {
    const el = overlayRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (readOnly) return;
    if ((e.target as HTMLElement).closest("[data-field]")) return;
    const { x, y } = getRelativePos(e);
    setDrawing({ startX: x, startY: y });
    setSelected(null);
  }, [readOnly]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!overlayRef.current) return;

    if (dragging) {
      const { x, y } = getRelativePos(e);
      setFields((prev) =>
        prev.map((f) =>
          f.id === dragging.fieldId
            ? { ...f, x: x - dragging.offsetX, y: y - dragging.offsetY }
            : f
        )
      );
      return;
    }

    if (drawing) {
      // Visual feedback handled by computed state
    }
  }, [dragging, drawing]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (dragging) {
      setDragging(null);
      return;
    }

    if (!drawing) return;
    const { x, y } = getRelativePos(e);
    const w = Math.abs(x - drawing.startX);
    const h = Math.abs(y - drawing.startY);

    if (w < 10 || h < 8) {
      setDrawing(null);
      return;
    }

    const newField: Partial<FieldDef> = {
      id: genId(),
      x: Math.min(x, drawing.startX),
      y: Math.min(y, drawing.startY),
      width: w,
      height: h,
      fieldType: "TEXT",
      required: false,
      fontSize: 11,
    };

    setPendingField(newField);
    setDrawing(null);
  }, [drawing, dragging]);

  const confirmField = (label: string, fieldType: string, dataMapping?: string) => {
    if (!pendingField) return;
    const field: FieldDef = {
      id: pendingField.id!,
      label,
      fieldType,
      dataMapping,
      required: false,
      fontSize: 11,
      x: pendingField.x!,
      y: pendingField.y!,
      width: pendingField.width!,
      height: pendingField.height!,
    };
    setFields((prev) => [...prev, field]);
    setPendingField(null);
    setSelected(field.id);
  };

  const deleteField = (id: string) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    setSelected(null);
  };

  const updateField = (id: string, updates: Partial<FieldDef>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...updates } : f)));
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave(fields);
    setSaving(false);
  };

  const selectedField = fields.find((f) => f.id === selected);

  return (
    <div className="flex gap-4 items-start">
      {/* Left: PDF + overlay */}
      <div className="flex-1 overflow-auto">
        <div
          ref={overlayRef}
          className={cn("relative select-none", !readOnly && "cursor-crosshair")}
          style={{ display: "inline-block" }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          <PDFPageRenderer
            pdfUrl={pdfUrl}
            pageNumber={pageNumber}
            scale={1.4}
            onRendered={(w, h) => setCanvasDims({ w, h })}
          />

          {/* Existing fields */}
          {fields.map((f) => (
            <div
              key={f.id}
              data-field="true"
              className={cn(
                "absolute border-2 rounded transition-all",
                selected === f.id ? "border-blue-600 bg-blue-50/40" : "border-blue-400/60 bg-blue-50/20 hover:border-blue-500",
                !readOnly && "cursor-move"
              )}
              style={{ left: f.x, top: f.y, width: f.width, height: f.height }}
              onClick={(e) => { e.stopPropagation(); setSelected(f.id); }}
              onMouseDown={(e) => {
                if (readOnly) return;
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                setDragging({ fieldId: f.id, offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top });
                setSelected(f.id);
              }}
            >
              <span className="absolute -top-5 left-0 text-xs bg-blue-600 text-white px-1 rounded whitespace-nowrap leading-5">
                {f.label}
              </span>
              <span className="absolute bottom-0.5 right-1 text-xs text-blue-500 opacity-70">
                {FIELD_TYPE_LABELS[f.fieldType] ?? f.fieldType}
              </span>
            </div>
          ))}

          {/* Drawing rectangle preview */}
          {drawing && (
            <div
              className="absolute border-2 border-blue-500 bg-blue-100/30 pointer-events-none"
              style={{
                left: drawing.startX,
                top: drawing.startY,
                width: 0,
                height: 0,
              }}
            />
          )}
        </div>
      </div>

      {/* Right panel */}
      <div className="w-72 shrink-0 space-y-4">
        {!readOnly && (
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="font-semibold text-sm text-slate-800 mb-2">Instrucciones</h3>
            <p className="text-xs text-slate-500">Dibuja un rectángulo sobre el PDF para crear un campo. Haz clic en un campo para editarlo.</p>
            <div className="mt-3 flex gap-2">
              <button onClick={handleSave} disabled={saving} className="flex-1 bg-blue-600 text-white text-xs py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
                {saving ? "Guardando..." : "Guardar Campos"}
              </button>
            </div>
          </div>
        )}

        {selectedField && !readOnly && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm text-slate-800">Campo Seleccionado</h3>
              <button onClick={() => deleteField(selectedField.id)} className="text-red-500 text-xs hover:text-red-700">Eliminar</button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Etiqueta</label>
              <input
                type="text"
                value={selectedField.label}
                onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tipo de Campo</label>
              <select
                value={selectedField.fieldType}
                onChange={(e) => updateField(selectedField.id, { fieldType: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {Object.entries(FIELD_TYPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mapeo de Datos</label>
              <select
                value={selectedField.dataMapping ?? ""}
                onChange={(e) => updateField(selectedField.id, { dataMapping: e.target.value || undefined })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="">— Sin mapeo —</option>
                {DATA_MAPPINGS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tamaño de Fuente</label>
              <input
                type="number"
                min={6}
                max={24}
                value={selectedField.fontSize}
                onChange={(e) => updateField(selectedField.id, { fontSize: Number(e.target.value) })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedField.required}
                onChange={(e) => updateField(selectedField.id, { required: e.target.checked })}
                className="rounded"
              />
              Campo requerido
            </label>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <h4 className="text-xs font-semibold text-slate-700 mb-2">Campos ({fields.length})</h4>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {fields.length === 0 ? (
              <p className="text-xs text-slate-400">Sin campos aún</p>
            ) : (
              fields.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setSelected(f.id)}
                  className={cn(
                    "w-full text-left px-2 py-1.5 rounded text-xs transition-colors",
                    selected === f.id ? "bg-blue-50 text-blue-700" : "hover:bg-slate-50 text-slate-700"
                  )}
                >
                  <span className="font-medium">{f.label}</span>
                  <span className="text-slate-400 ml-1">· {FIELD_TYPE_LABELS[f.fieldType]}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* New field modal */}
      {pendingField && (
        <NewFieldModal
          onConfirm={confirmField}
          onCancel={() => setPendingField(null)}
        />
      )}
    </div>
  );
}

function NewFieldModal({ onConfirm, onCancel }: {
  onConfirm: (label: string, type: string, mapping?: string) => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState("");
  const [type, setType] = useState("TEXT");
  const [mapping, setMapping] = useState("");

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
        <h3 className="font-semibold text-slate-900 mb-4">Nuevo Campo</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Etiqueta *</label>
            <input
              autoFocus
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej: Nombre del Estudiante"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.entries(FIELD_TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mapeo Automático</label>
            <select
              value={mapping}
              onChange={(e) => setMapping(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">— Sin mapeo —</option>
              {DATA_MAPPINGS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={onCancel} className="flex-1 py-2 border border-slate-300 rounded-lg text-sm text-slate-700 hover:bg-slate-50">
            Cancelar
          </button>
          <button
            onClick={() => label.trim() && onConfirm(label.trim(), type, mapping || undefined)}
            disabled={!label.trim()}
            className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            Agregar Campo
          </button>
        </div>
      </div>
    </div>
  );
}
