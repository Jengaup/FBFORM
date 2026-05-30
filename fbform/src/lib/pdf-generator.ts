import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import fs from "fs";

export type FieldData = {
  x: number;
  y: number;
  width: number;
  height: number;
  value: string;
  fieldType: string;
  fontSize: number;
  pageWidth: number;
  pageHeight: number;
};

export async function generateFilledPDF(
  sourcePdfPath: string,
  fieldsByPage: Map<number, FieldData[]>,
  signaturesByPage?: Map<number, { x: number; y: number; width: number; height: number; dataUrl: string; pageWidth: number; pageHeight: number }[]>
): Promise<Uint8Array> {
  const pdfBytes = fs.readFileSync(sourcePdfPath);
  const pdfDoc = await PDFDocument.load(pdfBytes);
  const pages = pdfDoc.getPages();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const [pageIndex, fields] of fieldsByPage.entries()) {
    const page = pages[pageIndex];
    if (!page) continue;

    const { width: pageW, height: pageH } = page.getSize();

    for (const field of fields) {
      if (!field.value || field.fieldType === "SIGNATURE" || field.fieldType === "IMAGE") continue;

      // Convert percentage coords to absolute PDF coords
      // PDF origin is bottom-left, browser origin is top-left
      const absX = (field.x / field.pageWidth) * pageW;
      const absY = pageH - (field.y / field.pageHeight) * pageH - field.height;

      const absW = (field.width / field.pageWidth) * pageW;
      const absH = (field.height / field.pageHeight) * pageH;

      const fontSize = Math.min(field.fontSize ?? 10, absH * 0.75);
      const textY = absY + (absH - fontSize) / 2;

      if (field.fieldType === "CHECKBOX") {
        if (field.value === "true" || field.value === "checked") {
          page.drawText("✓", {
            x: absX + 2,
            y: textY,
            size: fontSize,
            font,
            color: rgb(0, 0, 0),
          });
        }
        continue;
      }

      // Clip text to field width
      const maxChars = Math.floor(absW / (fontSize * 0.6));
      const displayText = field.value.length > maxChars ? field.value.substring(0, maxChars - 1) + "…" : field.value;

      page.drawText(displayText, {
        x: absX + 2,
        y: textY,
        size: fontSize,
        font,
        color: rgb(0, 0, 0),
        maxWidth: absW - 4,
      });
    }
  }

  // Embed signatures
  if (signaturesByPage) {
    for (const [pageIndex, sigs] of signaturesByPage.entries()) {
      const page = pages[pageIndex];
      if (!page) continue;
      const { width: pageW, height: pageH } = page.getSize();

      for (const sig of sigs) {
        try {
          const base64Data = sig.dataUrl.split(",")[1];
          if (!base64Data) continue;
          const imgBytes = Buffer.from(base64Data, "base64");
          const pngImage = await pdfDoc.embedPng(imgBytes);

          const absX = (sig.x / sig.pageWidth) * pageW;
          const absY = pageH - (sig.y / sig.pageHeight) * pageH - (sig.height / sig.pageHeight) * pageH;
          const absW = (sig.width / sig.pageWidth) * pageW;
          const absH = (sig.height / sig.pageHeight) * pageH;

          page.drawImage(pngImage, {
            x: absX,
            y: absY,
            width: absW,
            height: absH,
          });
        } catch (e) {
          console.error("Failed to embed signature:", e);
        }
      }
    }
  }

  return pdfDoc.save();
}
