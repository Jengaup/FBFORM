"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

interface Props {
  onSave: (dataUrl: string) => void;
  onCancel: () => void;
  existingDataUrl?: string;
}

export function SignaturePad({ onSave, onCancel, existingDataUrl }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasStrokes, setHasStrokes] = useState(false);
  const [mode, setMode] = useState<"draw" | "existing">(existingDataUrl ? "existing" : "draw");

  const getPos = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ("touches" in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    e.preventDefault();
    setDrawing(true);
    const { x, y } = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    e.preventDefault();
    const { x, y } = getPos(e, canvas);
    ctx.lineTo(x, y);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    setHasStrokes(true);
  };

  const stopDraw = () => setDrawing(false);

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStrokes(false);
  };

  const save = () => {
    if (mode === "existing" && existingDataUrl) {
      onSave(existingDataUrl);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSave(canvas.toDataURL("image/png"));
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <h3 className="font-semibold text-slate-900 mb-4 text-lg">Firma Digital</h3>

        {existingDataUrl && (
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setMode("draw")}
              className={`flex-1 py-2 text-sm rounded-lg font-medium transition-colors ${mode === "draw" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"}`}
            >
              Dibujar Nueva
            </button>
            <button
              onClick={() => setMode("existing")}
              className={`flex-1 py-2 text-sm rounded-lg font-medium transition-colors ${mode === "existing" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700"}`}
            >
              Usar Guardada
            </button>
          </div>
        )}

        {mode === "existing" && existingDataUrl ? (
          <div className="border-2 border-slate-200 rounded-xl mb-4 overflow-hidden bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={existingDataUrl} alt="Firma guardada" className="w-full h-40 object-contain" />
          </div>
        ) : (
          <div className="border-2 border-slate-300 rounded-xl mb-4 overflow-hidden cursor-crosshair bg-white">
            <canvas
              ref={canvasRef}
              width={400}
              height={160}
              className="w-full"
              style={{ touchAction: "none" }}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={stopDraw}
              onMouseLeave={stopDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={stopDraw}
            />
            {!hasStrokes && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-slate-300 text-sm">
                Firme aquí
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2">
          {mode === "draw" && (
            <Button variant="secondary" size="sm" onClick={clear}>Limpiar</Button>
          )}
          <div className="flex-1" />
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancelar</Button>
          <Button size="sm" onClick={save} disabled={mode === "draw" && !hasStrokes}>
            Guardar Firma
          </Button>
        </div>
      </div>
    </div>
  );
}
