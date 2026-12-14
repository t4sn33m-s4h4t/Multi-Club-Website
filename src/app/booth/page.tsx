"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

interface ScanResult {
  ok: boolean;
  name?: string;
  teamName?: string;
  segment?: string;
  event?: string;
  paymentStatus?: string;
  message?: string;
  error?: string;
}

export default function BoothPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scanningRef = useRef(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function submitCode(code: string) {
    if (busy || !code.trim()) return;
    setBusy(true);
    const res = await fetch("/api/booth/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: code.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setResult({ ...data, ok: res.ok && data.ok });
    setBusy(false);
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOn(true);
      scanningRef.current = true;
      requestAnimationFrame(tick);
    } catch {
      setResult({ ok: false, error: "Camera not available. Type the entry code manually." });
    }
  }

  function stopCamera() {
    scanningRef.current = false;
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((track) => track.stop());
    setCameraOn(false);
  }

  function tick() {
    if (!scanningRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(image.data, image.width, image.height);
        if (code?.data) {
          stopCamera();
          submitCode(code.data);
          return;
        }
      }
    }
    requestAnimationFrame(tick);
  }

  useEffect(() => () => stopCamera(), []);

  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="text-3xl font-bold">Booth Entry</h1>
      <p className="mt-2" style={{ color: "var(--color-muted)" }}>
        Scan the participant QR code. Entry works once per registration.
        Install this site as an app on your phone for faster booth work.
      </p>

      <div className="card mt-6 space-y-4 p-6">
        <video ref={videoRef} className="w-full rounded" playsInline muted />
        <canvas ref={canvasRef} className="hidden" />
        {cameraOn ? (
          <button className="btn-outline w-full" onClick={stopCamera}>
            Stop camera
          </button>
        ) : (
          <button className="btn w-full" onClick={startCamera}>
            Start QR scanner
          </button>
        )}
        <div className="flex gap-2">
          <input
            className="input"
            placeholder="Or type entry code"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <button className="btn" disabled={busy} onClick={() => submitCode(manualCode)}>
            Check
          </button>
        </div>
      </div>

      {result && (
        <div
          className="card mt-4 p-6"
          style={{
            borderColor: result.ok ? "#16a34a" : "#dc2626",
            borderWidth: 2,
          }}
        >
          <p className={`text-xl font-bold ${result.ok ? "text-green-600" : "text-red-600"}`}>
            {result.ok ? "Entry confirmed" : result.message || result.error || "Not allowed"}
          </p>
          {result.name && (
            <div className="mt-2">
              <p className="font-bold">{result.name}</p>
              {result.teamName && <p>Team: {result.teamName}</p>}
              <p>{result.event} · {result.segment}</p>
              <p>Payment: {result.paymentStatus}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
