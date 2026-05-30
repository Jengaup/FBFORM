"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  pdfUrl: string;
  pageNumber: number;
  scale?: number;
  onRendered?: (width: number, height: number) => void;
}

let pdfjsLib: any = null;

async function getPdfJs() {
  if (pdfjsLib) return pdfjsLib;
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
  pdfjsLib = pdfjs;
  return pdfjs;
}

export function PDFPageRenderer({ pdfUrl, pageNumber, scale = 1.5, onRendered }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        setLoading(true);
        const pdfjs = await getPdfJs();
        const pdf = await pdfjs.getDocument(pdfUrl).promise;
        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvasContext: ctx, viewport }).promise;

        if (!cancelled) {
          setLoading(false);
          onRendered?.(viewport.width, viewport.height);
        }
      } catch (e) {
        if (!cancelled) {
          setError("Error al renderizar la página");
          setLoading(false);
        }
      }
    }

    render();
    return () => { cancelled = true; };
  }, [pdfUrl, pageNumber, scale]);

  if (error) return <div className="text-red-500 text-sm p-4">{error}</div>;

  return (
    <div className="relative">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded">
          <div className="text-sm text-slate-400">Cargando página...</div>
        </div>
      )}
      <canvas ref={canvasRef} className="block shadow-sm" />
    </div>
  );
}
