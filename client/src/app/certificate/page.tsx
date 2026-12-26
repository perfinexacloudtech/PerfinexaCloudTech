"use client";

import { useEffect, useRef, useState } from "react";
import { Download, UserRound } from "lucide-react";

// Put your certificate image at: public/certificate-template.jpg
const TEMPLATE = "/certificate-template.jpg";

// Position of the blank line after "Thank you", measured on a 1536 x 1024 image.
const NAME_AREA = {
  centerX: 706, // middle of the line
  baselineY: 644, // where the letters sit, just above the line
  maxWidth: 330, // length of the line
  fontSize: 46,
  minFontSize: 20,
};

function formatName(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

// Used for both the preview and the download, so they always look the same.
function drawCertificate(canvas: HTMLCanvasElement, template: HTMLImageElement, name: string) {
  const context = canvas.getContext("2d");
  if (!context) return;

  canvas.width = template.naturalWidth;
  canvas.height = template.naturalHeight;
  context.drawImage(template, 0, 0);

  const text = formatName(name);
  if (!text) return;

  const scale = canvas.width / 1536;
  const maxWidth = NAME_AREA.maxWidth * scale;
  let size = NAME_AREA.fontSize;

  const setFont = () => {
    context.font = `italic bold ${size * scale}px Georgia, serif`;
  };

  // Shrink long names until they fit on the line.
  setFont();
  while (context.measureText(text).width > maxWidth && size > NAME_AREA.minFontSize) {
    size -= 1;
    setFont();
  }

  context.fillStyle = "#071d53";
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.fillText(text, NAME_AREA.centerX * scale, NAME_AREA.baselineY * scale, maxWidth);
}

export default function CertificatePage() {
  const [name, setName] = useState("");
  const [template, setTemplate] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const image = new Image();
    image.onload = () => setTemplate(image);
    image.onerror = () => setError("Certificate image could not load. Please refresh the page.");
    image.src = TEMPLATE;
  }, []);

  useEffect(() => {
    if (template && canvasRef.current) {
      drawCertificate(canvasRef.current, template, name);
    }
  }, [template, name]);

  const downloadCertificate = () => {
    canvasRef.current?.toBlob(async (blob) => {
      if (!blob) return;

      const safeName =
        formatName(name)
          .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
          .replace(/\s+/g, "-")
          .slice(0, 80) || "participant";
      const fileName = `${safeName}-certificate.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      // Phones and tablets: open the share sheet so the image can be saved.
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      if (isTouch && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "Certificate" });
          return;
        } catch (err) {
          if ((err as DOMException)?.name === "AbortError") return;
        }
      }

      // Desktop, and fallback for other devices.
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  const ready = Boolean(name.trim() && template);

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-4 py-10 text-[#071d53] sm:px-8 sm:pt-30">
      <section className="mx-auto max-w-7xl">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Get your certificate of appreciation</h1>
          <p className="mt-2 text-slate-600">Enter your name, then download your certificate.</p>
        </div>

        <div className="grid items-start gap-8 xl:grid-cols-[330px_1fr]">
          <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <label className="block text-sm font-semibold" htmlFor="participant-name">Full name</label>
            <div className="mt-2 flex items-center rounded-xl border border-slate-300 px-3 focus-within:border-[#071d53] focus-within:ring-2 focus-within:ring-[#071d53]/20">
              <UserRound className="h-5 w-5 text-slate-400" aria-hidden="true" />
              <input
                id="participant-name"
                className="w-full bg-transparent px-3 py-3.5 text-slate-800 outline-none placeholder:text-slate-400"
                placeholder="Enter your full name"
                maxLength={40}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <button
              type="button"
              disabled={!ready}
              onClick={downloadCertificate}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#071d53] px-4 py-3.5 font-bold text-white transition hover:bg-[#0c327d] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Download className="h-5 w-5" aria-hidden="true" /> Download certificate
            </button>
            {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
          </aside>

          <div className="overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-slate-200">
            <canvas
              ref={canvasRef}
              width={1536}
              height={1024}
              className="block h-auto w-full"
              aria-label={`Certificate preview ${formatName(name)}`}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
