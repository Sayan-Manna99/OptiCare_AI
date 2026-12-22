"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Upload, X, ScanLine, ImageIcon, AlertCircle, Info } from "lucide-react";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

interface ScanApiResponse {
  success?: boolean;
  scanId?: string;
  redirectTo?: string;
  error?: string;
  prediction?: string;
}

export default function ScanPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  const handleFile = (file: File) => {
    setError(null);

    if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
      setError("Please upload a valid image file (JPG, PNG, or WEBP).");
      return;
    }

    if (file.size <= 0) {
      setError("The selected file is empty.");
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError("Image size must be under 10 MB.");
      return;
    }

    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = (e) => setPreview(typeof e.target?.result === "string" ? e.target.result : null);
    reader.onerror = () => setError("Could not read the selected image file.");
    reader.readAsDataURL(file);
  };

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, []);

  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(true);
  };

  const onDragLeave = () => setDragging(false);

  const clearImage = () => {
    setSelectedFile(null);
    setPreview(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAnalyze = async () => {
    if (!selectedFile || loading) return;

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      // Routed through authenticated Next.js server endpoint — ML service is not called directly
      // by the browser, and client-supplied predictions are never accepted.
      const response = await fetch("/api/scans", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as ScanApiResponse;

      if (!response.ok || !data.success || !data.scanId) {
        if (response.status === 401) {
          setError("Your session expired. Please sign in again.");
        } else {
          setError(data.error || `Screening failed (HTTP ${response.status}).`);
        }
        return;
      }

      router.push(data.redirectTo || `/result/${data.scanId}`);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError("Could not submit the scan. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-100">
          Scan Retinal OCT Image
        </h1>
        <p className="text-gray-400 mt-2 text-sm">
          Upload a clear <strong className="text-gray-200">grayscale retinal OCT scan</strong>.
          Your upload is analyzed server-side by the EyeDoc MobileNetV3Large model across{" "}
          <span className="text-gray-200 font-medium">CNV, DME, DRUSEN, and NORMAL</span> and saved
          privately to your EyeDoc screening history.
        </p>
      </div>

      <div className="rounded-xl bg-blue-600/5 border border-blue-600/20 px-4 py-3 flex items-start gap-3">
        <Info className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="text-xs text-gray-400 leading-relaxed">
          <strong className="text-gray-200">Input Requirement:</strong> This model expects grayscale
          Optical Coherence Tomography (OCT) cross-section images. It does{" "}
          <strong className="text-gray-200">not</strong> support general eye photographs or color
          retinal fundus images. Outputs are AI-assisted screening predictions, not confirmed
          medical diagnoses.
        </p>
      </div>

      {!preview ? (
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-200 p-12 flex flex-col items-center justify-center gap-4 text-center ${
            dragging
              ? "border-blue-500 bg-blue-600/10"
              : "border-gray-600 bg-gray-800 hover:border-blue-500/60 hover:bg-gray-800/80"
          }`}
        >
          <div className="h-16 w-16 rounded-2xl bg-blue-600/10 border border-blue-600/20 flex items-center justify-center">
            <Upload className="h-7 w-7 text-blue-400" />
          </div>

          <div>
            <p className="text-gray-200 font-semibold text-lg">
              {dragging ? "Drop your OCT scan here" : "Drag & drop or click to upload"}
            </p>
            <p className="text-gray-500 text-sm mt-1">
              Supports grayscale JPG, PNG, WEBP · Max 10 MB · Stored privately
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </div>
      ) : (
        <div className="rounded-2xl bg-gray-800 border border-gray-700 overflow-hidden">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Selected grayscale retinal OCT scan"
              className="w-full max-h-80 object-contain bg-gray-900"
            />
            <button
              type="button"
              onClick={clearImage}
              aria-label="Remove selected image"
              className="absolute top-3 right-3 h-8 w-8 rounded-full bg-gray-900/70 border border-gray-600 flex items-center justify-center hover:bg-red-500/20 hover:border-red-500 transition-colors"
            >
              <X className="h-4 w-4 text-gray-300" />
            </button>
          </div>

          <div className="px-5 py-4 flex items-center gap-3 border-t border-gray-700">
            <ImageIcon className="h-4 w-4 text-gray-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-gray-300 text-sm font-medium truncate">{selectedFile?.name}</p>
              <p className="text-gray-500 text-xs">
                {selectedFile ? (selectedFile.size / 1024).toFixed(1) : 0} KB
              </p>
            </div>
          </div>
        </div>
      )}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3"
        >
          <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      ) : null}

      <button
        type="button"
        onClick={handleAnalyze}
        disabled={!selectedFile || loading}
        className="w-full flex items-center justify-center gap-3 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-base transition-all shadow-lg shadow-blue-600/20"
      >
        {loading ? (
          <>
            <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Analyzing &amp; Saving OCT Scan…
          </>
        ) : (
          <>
            <ScanLine className="h-5 w-5" />
            Analyze &amp; Save OCT Scan
          </>
        )}
      </button>
    </div>
  );
}
