"use client";
import { QRCodeSVG } from "qrcode.react";
export default function JoinQr({ url }: { url: string }) {
  return (
    <div className="mt-4 inline-block rounded bg-white p-3">
      <QRCodeSVG value={url} size={160} />
    </div>
  );
}
