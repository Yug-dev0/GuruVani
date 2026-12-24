"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  FlipHorizontal,
  RefreshCw,
  Upload,
  VideoOff,
} from "lucide-react";

interface CameraCaptureProps {
  language: "en" | "hi";
  title?: string;
  subtitle?: string;
  onFileSelected: (file: File | null, previewUrl: string | null) => void;
}

export function CameraCapture({
  language,
  title,
  subtitle,
  onFileSelected,
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async (mode: "environment" | "user" = facingMode) => {
    setCameraError(null);
    stopCamera();
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        language === "hi"
          ? "इस ब्राउज़र में लाइव कैमरा उपलब्ध नहीं है। नीचे से फोटो अपलोड करें।"
          : "Live camera API is unavailable in this browser. Please upload a photo file below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => undefined);
        }
      }, 50);
    } catch {
      setCameraError(
        language === "hi"
          ? "कैमरा अनुमति नहीं मिली या डिवाइस पर कैमरा नहीं मिला। फोटो फ़ाइल अपलोड करें।"
          : "Camera permission denied or no camera detected. You can upload a photo file instead."
      );
      setCameraActive(false);
    }
  };

  const flipCamera = () => {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    if (cameraActive) {
      void startCamera(next);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `paper-capture-${Date.now()}.jpg`, {
          type: "image/jpeg",
        });
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        onFileSelected(file, url);
        stopCamera();
      },
      "image/jpeg",
      0.92
    );
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    onFileSelected(file, url);
    stopCamera();
  };

  const clearPreview = () => {
    setPreviewUrl(null);
    onFileSelected(null, null);
  };

  return (
    <div className="space-y-3">
      <canvas ref={canvasRef} className="hidden" />

      {!previewUrl && !cameraActive && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#cfd4cf] bg-[#f7f6f2] p-6 text-center">
          <Camera className="h-9 w-9 text-[#2f5249]" />
          <p className="mt-2 text-sm font-semibold text-[#1f2421]">
            {title ||
              (language === "hi"
                ? "अपनी लिखित उत्तर-पुस्तिका कैमरे से दिखाएँ या फोटो अपलोड करें"
                : "Capture your handwritten paper with the camera or upload a photo")}
          </p>
          <p className="mt-1 text-xs text-[#5c635e]">
            {subtitle ||
              (language === "hi"
                ? "AI आपकी हस्तलिपि पढ़कर प्रत्येक प्रश्न की जाँच और अंक प्रदान करेगा।"
                : "Gemini Vision reads your handwritten answers and evaluates them line by line.")}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
            >
              <Camera className="h-4 w-4" />
              {language === "hi" ? "लाइव कैमरा खोलें" : "Open Live Camera"}
            </button>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#e4e2dc] bg-white px-4 py-2.5 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]">
              <Upload className="h-4 w-4 text-[#2f5249]" />
              {language === "hi" ? "फोटो फ़ाइल चुनें" : "Upload Paper Photo"}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileInput}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {cameraError && (
        <div className="rounded-xl border border-[#8a7356]/30 bg-[#f7f4ee] px-3.5 py-2.5 text-xs font-medium text-[#6d5b4b]">
          {cameraError}
        </div>
      )}

      {cameraActive && (
        <div className="overflow-hidden rounded-2xl border border-[#e4e2dc] bg-[#1f2421]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="max-h-80 w-full object-cover"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1f2421] px-4 py-3">
            <button
              type="button"
              onClick={flipCamera}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              <FlipHorizontal className="h-3.5 w-3.5" />
              {language === "hi" ? "कैमरा बदलें" : "Switch Camera"}
            </button>
            <button
              type="button"
              onClick={capturePhoto}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2f5249] px-5 py-2 text-xs font-semibold text-white hover:bg-[#244039]"
            >
              <Camera className="h-4 w-4" />
              {language === "hi" ? "फोटो खींचें" : "Capture Photo"}
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
            >
              <VideoOff className="h-3.5 w-3.5" />
              {language === "hi" ? "बन्द करें" : "Stop"}
            </button>
          </div>
        </div>
      )}

      {previewUrl && (
        <div className="overflow-hidden rounded-2xl border border-[#2f5249]/30 bg-white">
          <div className="flex items-center justify-between border-b border-[#e4e2dc] bg-[#ecf2f0] px-4 py-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2f5249]">
              <CheckCircle2 className="h-4 w-4" />
              {language === "hi"
                ? "फोटो जाँच के लिए तैयार है"
                : "Photo captured & ready for AI evaluation"}
            </span>
            <button
              type="button"
              onClick={clearPreview}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5c635e] hover:text-[#1f2421]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {language === "hi" ? "दोबारा लें" : "Retake"}
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="Captured work preview"
            className="max-h-72 w-full object-contain bg-[#f7f6f2]"
          />
        </div>
      )}
    </div>
  );
}
