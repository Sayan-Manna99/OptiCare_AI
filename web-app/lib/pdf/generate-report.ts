import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import sharp from "sharp";

export interface PdfReportInput {
  reportCode: string;
  scanId: string;
  patientName: string;
  patientId: string;
  patientAge?: number | null;
  patientGender?: string | null;
  fileName: string;
  screeningDate: Date;
  modelName: string;
  modelVersion: string;
  predictedClass: string;
  topClass?: string;
  confidence: number; // 0..1
  probabilities?: {
    CNV: number;
    DME: number;
    DRUSEN: number;
    NORMAL: number;
  } | null;
  reviewType: "ai_only" | "doctor_reviewed";
  reviewedByName?: string;
  reviewedAt?: Date | null;
  furtherAssessmentRecommended?: boolean;
  clinicalNotes?: string;
  disclaimer: string;
  imageBuffer?: Buffer | null;
  imageMimeType?: string | null;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.replace(/\r?\n/g, " \n ").split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if (word === "\n") {
      if (current) lines.push(current);
      current = "";
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawLines(
  page: PDFPage,
  lines: string[],
  x: number,
  y: number,
  font: PDFFont,
  size: number,
  color: ReturnType<typeof rgb>,
  lineHeight = 14,
): number {
  let cursor = y;
  for (const line of lines) {
    page.drawText(line, { x, y: cursor, size, font, color });
    cursor -= lineHeight;
  }
  return cursor;
}

/**
 * Normalizes a temporary in-memory copy of any supported uploaded retinal image
 * (grayscale PNG, RGB/RGBA/indexed PNG, JPEG, or WEBP) into a format guaranteed
 * to embed cleanly in pdf-lib without mutating the original GridFS asset.
 */
async function embedNormalizedOctImage(
  pdfDoc: PDFDocument,
  rawBuffer: Buffer,
  mimeType?: string | null,
): Promise<PDFImage | null> {
  if (!rawBuffer || rawBuffer.length === 0) return null;

  // Attempt 1: Normalize via sharp to 8-bit sRGB RGBA PNG (avoids @pdf-lib/upng
  // color-type 0 grayscale PNG incompatibility and preserves crisp OCT linework).
  try {
    const normalizedPng = await sharp(rawBuffer, { failOn: "error" })
      .rotate()
      .flatten({ background: { r: 13, g: 15, b: 20 } })
      .toColorspace("srgb")
      .ensureAlpha()
      .png({ compressionLevel: 6, palette: false })
      .toBuffer();

    return await pdfDoc.embedPng(new Uint8Array(normalizedPng));
  } catch (pngErr) {
    // Attempt 2: Fallback via sharp to standard baseline sRGB JPEG (zero-offset Uint8Array).
    try {
      const normalizedJpg = await sharp(rawBuffer, { failOn: "error" })
        .rotate()
        .flatten({ background: { r: 13, g: 15, b: 20 } })
        .toColorspace("srgb")
        .jpeg({ quality: 92, chromaSubsampling: "4:4:4", progressive: false })
        .toBuffer();

      return await pdfDoc.embedJpg(new Uint8Array(normalizedJpg));
    } catch (jpgErr) {
      // Attempt 3: Direct embed fallback if raw bytes are already pdf-lib-compatible PNG/JPEG.
      try {
        const mime = (mimeType || "").toLowerCase();
        const standaloneBytes = new Uint8Array(rawBuffer);
        if (mime.includes("jpeg") || mime.includes("jpg")) {
          return await pdfDoc.embedJpg(standaloneBytes);
        }
        if (mime.includes("png")) {
          return await pdfDoc.embedPng(standaloneBytes);
        }
      } catch {
        // Logged below for diagnostics without exposing raw medical image bytes.
      }
      console.warn(
        `PDF OCT image embedding failed (mime=${mimeType || "unknown"}, bytes=${rawBuffer.length}):`,
        pngErr instanceof Error ? pngErr.message : String(pngErr),
        jpgErr instanceof Error ? jpgErr.message : String(jpgErr),
      );
      return null;
    }
  }
}

export async function generateEyeDocReportPdf(input: PdfReportInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 42;
  const contentWidth = page.getWidth() - margin * 2;
  const navy = rgb(0.08, 0.14, 0.28);
  const blue = rgb(0.16, 0.36, 0.85);
  const slate = rgb(0.28, 0.33, 0.41);
  const lightBg = rgb(0.95, 0.96, 0.98);
  const borderGray = rgb(0.84, 0.87, 0.91);
  const amberBg = rgb(1.0, 0.97, 0.88);
  const amberText = rgb(0.55, 0.34, 0.04);
  const teal = rgb(0.05, 0.48, 0.42);

  // Header Banner
  page.drawRectangle({
    x: 0,
    y: 758,
    width: page.getWidth(),
    height: 84,
    color: navy,
  });
  page.drawText("EyeDoc", {
    x: margin,
    y: 802,
    size: 22,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText("AI-Based Retinal Disease Detection & Online Doctor Consultation Platform", {
    x: margin,
    y: 782,
    size: 9.5,
    font: fontRegular,
    color: rgb(0.78, 0.84, 0.95),
  });

  // Review Status Badge on Header
  const isReviewed = input.reviewType === "doctor_reviewed";
  const badgeText = isReviewed ? "DOCTOR-REVIEWED REPORT" : "AI-GENERATED (UNREVIEWED)";
  const badgeColor = isReviewed ? teal : rgb(0.72, 0.44, 0.05);
  const badgeWidth = fontBold.widthOfTextAtSize(badgeText, 8.5) + 18;
  page.drawRectangle({
    x: page.getWidth() - margin - badgeWidth,
    y: 794,
    width: badgeWidth,
    height: 22,
    color: badgeColor,
  });
  page.drawText(badgeText, {
    x: page.getWidth() - margin - badgeWidth + 9,
    y: 802,
    size: 8.5,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  let y = 736;

  // Report & Patient Metadata Box
  page.drawRectangle({
    x: margin,
    y: y - 78,
    width: contentWidth,
    height: 82,
    color: lightBg,
    borderColor: borderGray,
    borderWidth: 1,
  });

  page.drawText("Report Code:", { x: margin + 12, y: y - 16, size: 8.5, font: fontBold, color: slate });
  page.drawText(input.reportCode, { x: margin + 92, y: y - 16, size: 8.5, font: fontRegular, color: navy });

  page.drawText("Scan ID:", { x: margin + 12, y: y - 34, size: 8.5, font: fontBold, color: slate });
  page.drawText(input.scanId.slice(-16), { x: margin + 92, y: y - 34, size: 8.5, font: fontRegular, color: navy });

  page.drawText("Screening Date:", { x: margin + 12, y: y - 52, size: 8.5, font: fontBold, color: slate });
  page.drawText(input.screeningDate.toISOString().replace("T", " ").slice(0, 19) + " UTC", {
    x: margin + 92,
    y: y - 52,
    size: 8.5,
    font: fontRegular,
    color: navy,
  });

  page.drawText("Source File:", { x: margin + 12, y: y - 70, size: 8.5, font: fontBold, color: slate });
  page.drawText(input.fileName.slice(0, 34), { x: margin + 92, y: y - 70, size: 8.5, font: fontRegular, color: navy });

  const col2 = margin + 275;
  page.drawText("Patient:", { x: col2, y: y - 16, size: 8.5, font: fontBold, color: slate });
  page.drawText(input.patientName.slice(0, 32), { x: col2 + 68, y: y - 16, size: 8.5, font: fontRegular, color: navy });

  page.drawText("Patient ID:", { x: col2, y: y - 34, size: 8.5, font: fontBold, color: slate });
  page.drawText(input.patientId.slice(-16), { x: col2 + 68, y: y - 34, size: 8.5, font: fontRegular, color: navy });

  page.drawText("Demographics:", { x: col2, y: y - 52, size: 8.5, font: fontBold, color: slate });
  const demoStr = `${input.patientAge !== null && input.patientAge !== undefined ? `${input.patientAge}y` : "Age unset"} / ${input.patientGender || "Unspecified"}`;
  page.drawText(demoStr, { x: col2 + 68, y: y - 52, size: 8.5, font: fontRegular, color: navy });

  page.drawText("Model:", { x: col2, y: y - 70, size: 8.5, font: fontBold, color: slate });
  page.drawText(`${input.modelName} v${input.modelVersion}`, {
    x: col2 + 68,
    y: y - 70,
    size: 8.5,
    font: fontRegular,
    color: navy,
  });

  y -= 104;

  // Screening Result Section + Embedded OCT Image
  page.drawText("AI-Assisted Retinal OCT Screening Output", {
    x: margin,
    y,
    size: 12,
    font: fontBold,
    color: navy,
  });
  y -= 10;

  const boxHeight = 178;
  page.drawRectangle({
    x: margin,
    y: y - boxHeight,
    width: 295,
    height: boxHeight,
    color: rgb(1, 1, 1),
    borderColor: borderGray,
    borderWidth: 1,
  });

  page.drawText("PREDICTED CLASS", { x: margin + 14, y: y - 22, size: 8, font: fontBold, color: slate });
  page.drawText(input.predictedClass, {
    x: margin + 14,
    y: y - 42,
    size: 18,
    font: fontBold,
    color: input.predictedClass === "NORMAL" ? teal : blue,
  });

  if (input.topClass && input.predictedClass === "Uncertain Prediction") {
    page.drawText(`Top scoring class (below 65%): ${input.topClass}`, {
      x: margin + 14,
      y: y - 56,
      size: 8,
      font: fontRegular,
      color: slate,
    });
  }

  const confPct = Math.max(0, Math.min(100, input.confidence * 100)).toFixed(2);
  page.drawText(`Model Confidence (Softmax): ${confPct}%`, {
    x: margin + 14,
    y: y - 74,
    size: 9.5,
    font: fontBold,
    color: navy,
  });
  page.drawText("Note: Confidence does NOT indicate clinical severity.", {
    x: margin + 14,
    y: y - 87,
    size: 7.5,
    font: fontRegular,
    color: slate,
  });

  // Probability Bars
  if (input.probabilities) {
    let py = y - 108;
    const classes: Array<"CNV" | "DME" | "DRUSEN" | "NORMAL"> = ["CNV", "DME", "DRUSEN", "NORMAL"];
    for (const cls of classes) {
      const val = Number.isFinite(input.probabilities[cls])
        ? Math.max(0, Math.min(1, input.probabilities[cls]))
        : 0;
      page.drawText(cls, { x: margin + 14, y: py, size: 8, font: fontBold, color: slate });
      page.drawRectangle({
        x: margin + 62,
        y: py - 1,
        width: 170,
        height: 8,
        color: rgb(0.9, 0.92, 0.95),
      });
      page.drawRectangle({
        x: margin + 62,
        y: py - 1,
        width: 170 * val,
        height: 8,
        color: cls === input.predictedClass ? blue : rgb(0.58, 0.64, 0.72),
      });
      page.drawText(`${(val * 100).toFixed(1)}%`, {
        x: margin + 238,
        y: py,
        size: 8,
        font: fontRegular,
        color: navy,
      });
      py -= 16;
    }
  }

  // Right Box: Embedded OCT Scan Image
  const imgBoxX = margin + 308;
  const imgBoxW = contentWidth - 308;
  page.drawRectangle({
    x: imgBoxX,
    y: y - boxHeight,
    width: imgBoxW,
    height: boxHeight,
    color: rgb(0.05, 0.06, 0.08),
    borderColor: borderGray,
    borderWidth: 1,
  });

  let embedded = false;
  if (input.imageBuffer && input.imageBuffer.length > 0) {
    const img = await embedNormalizedOctImage(pdfDoc, input.imageBuffer, input.imageMimeType);
    if (img) {
      const dims = img.scaleToFit(imgBoxW - 14, boxHeight - 28);
      page.drawImage(img, {
        x: imgBoxX + (imgBoxW - dims.width) / 2,
        y: y - boxHeight + 18 + (boxHeight - 28 - dims.height) / 2,
        width: dims.width,
        height: dims.height,
      });
      embedded = true;
    }
  }

  if (!embedded) {
    const isWebp = (input.imageMimeType || "").toLowerCase().includes("webp");
    const fallbackLabel = isWebp
      ? "WEBP preview available online"
      : "OCT image preview unavailable";
    const subLabel = isWebp ? "(PDF embeds PNG / JPEG natively)" : "";
    page.drawText(fallbackLabel, {
      x: imgBoxX + 18,
      y: y - boxHeight / 2 + (subLabel ? 8 : 4),
      size: 8.5,
      font: fontRegular,
      color: rgb(0.75, 0.78, 0.84),
    });
    if (subLabel) {
      page.drawText(subLabel, {
        x: imgBoxX + 18,
        y: y - boxHeight / 2 - 6,
        size: 7.2,
        font: fontRegular,
        color: rgb(0.6, 0.65, 0.72),
      });
    }
  }
  page.drawText("Submitted OCT Scan", {
    x: imgBoxX + 12,
    y: y - boxHeight + 6,
    size: 7.5,
    font: fontRegular,
    color: rgb(0.7, 0.74, 0.8),
  });

  y -= boxHeight + 26;

  // Doctor Review Section (kept clearly separate from original AI output)
  page.drawText("Clinical Review Notes (Separate from Original AI Prediction)", {
    x: margin,
    y,
    size: 12,
    font: fontBold,
    color: navy,
  });
  y -= 10;

  const reviewBoxHeight = 148;
  page.drawRectangle({
    x: margin,
    y: y - reviewBoxHeight,
    width: contentWidth,
    height: reviewBoxHeight,
    color: isReviewed ? rgb(0.95, 0.99, 0.98) : lightBg,
    borderColor: isReviewed ? teal : borderGray,
    borderWidth: 1,
  });

  if (isReviewed) {
    page.drawText(`Review Status: Doctor-Reviewed`, {
      x: margin + 14,
      y: y - 20,
      size: 9.5,
      font: fontBold,
      color: teal,
    });
    page.drawText(
      `Reviewed By: ${input.reviewedByName || "Authorized Clinician"}${
        input.reviewedAt
          ? `  |  Date: ${input.reviewedAt.toISOString().replace("T", " ").slice(0, 19)} UTC`
          : ""
      }`,
      { x: margin + 14, y: y - 35, size: 8.5, font: fontRegular, color: slate },
    );
    page.drawText(
      `Further Professional Assessment Recommended: ${
        input.furtherAssessmentRecommended ? "YES" : "NO"
      }`,
      { x: margin + 14, y: y - 52, size: 8.5, font: fontBold, color: navy },
    );
    const notesText = input.clinicalNotes?.trim() || "No additional written notes provided.";
    const noteLines = wrapText(notesText, fontRegular, 9, contentWidth - 28).slice(0, 6);
    drawLines(page, noteLines, margin + 14, y - 72, fontRegular, 9, navy, 12.5);
  } else {
    page.drawText("Review Status: Unreviewed AI-Generated Screening Report", {
      x: margin + 14,
      y: y - 24,
      size: 9.5,
      font: fontBold,
      color: amberText,
    });
    const pendingLines = wrapText(
      "This screening record has not yet been reviewed by a doctor. Share this scan explicitly with an authorized EyeDoc ophthalmologist for professional review.",
      fontRegular,
      9,
      contentWidth - 28,
    );
    drawLines(page, pendingLines, margin + 14, y - 46, fontRegular, 9, slate, 13);
  }

  y -= reviewBoxHeight + 28;

  // Disclaimer Box
  const discLines = wrapText(`DISCLAIMER: ${input.disclaimer}`, fontRegular, 8.5, contentWidth - 24);
  const discHeight = Math.max(54, discLines.length * 12 + 22);
  page.drawRectangle({
    x: margin,
    y: y - discHeight,
    width: contentWidth,
    height: discHeight,
    color: amberBg,
    borderColor: rgb(0.9, 0.78, 0.45),
    borderWidth: 1,
  });
  drawLines(page, discLines, margin + 12, y - 18, fontRegular, 8.5, amberText, 12);

  // Footer
  page.drawLine({
    start: { x: margin, y: 48 },
    end: { x: page.getWidth() - margin, y: 48 },
    thickness: 0.7,
    color: borderGray,
  });
  page.drawText("EyeDoc Academic Prototype — Screening support only, not clinically certified.", {
    x: margin,
    y: 34,
    size: 7.5,
    font: fontRegular,
    color: slate,
  });
  page.drawText(`Generated ${new Date().toISOString().slice(0, 10)}`, {
    x: page.getWidth() - margin - 95,
    y: 34,
    size: 7.5,
    font: fontRegular,
    color: slate,
  });

  return pdfDoc.save();
}
