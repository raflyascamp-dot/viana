"use client";

import { useEffect, useRef, useState } from "react";
import { CSS_COLORS } from "@/lib/energytwin/constants";
import { fmtT, roundRectPath } from "@/lib/energytwin/format";
import type { RoomState } from "@/lib/energytwin/types";

interface ArModalProps {
  open: boolean;
  arFloor: number;
  timeMinutes: number;
  rooms: RoomState[];
  onChangeFloor: (floor: number) => void;
  onClose: () => void;
}

const DOORS: ReadonlyArray<readonly [number, number, number]> = [
  [0.16, 0.7, 1.0],
  [0.31, 0.55, 0.7],
  [0.41, 0.47, 0.5],
  [0.84, 0.7, 1.0],
  [0.69, 0.55, 0.7],
  [0.59, 0.47, 0.5],
];

export default function ArModal({
  open,
  arFloor,
  timeMinutes,
  rooms,
  onChangeFloor,
  onClose,
}: ArModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [camActive, setCamActive] = useState(false);
  const [camLabel, setCamLabel] = useState("Pakai Kamera HP");

  useEffect(() => {
    if (open) {
      closeBtnRef.current?.focus();
    } else if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setCamActive(false);
      setCamLabel("Pakai Kamera HP");
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;

    const W = cv.width;
    const H = cv.height;
    g.clearRect(0, 0, W, H);

    if (!camActive) {
      const grd = g.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, "#E2E8F0");
      grd.addColorStop(0.45, "#CBD5E1");
      grd.addColorStop(1, "#94A3B8");
      g.fillStyle = grd;
      g.fillRect(0, 0, W, H);

      g.strokeStyle = "#64748B";
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(0, H);
      g.lineTo(W / 2 - 30, H * 0.42);
      g.lineTo(W / 2 + 30, H * 0.42);
      g.lineTo(W, H);
      g.stroke();

      g.beginPath();
      g.moveTo(0, 90);
      g.lineTo(W / 2 - 30, H * 0.36);
      g.lineTo(W / 2 + 30, H * 0.36);
      g.lineTo(W, 90);
      g.stroke();
    }

    const floorRooms = rooms.filter((r) => r.floor === arFloor);
    floorRooms.forEach((r, i) => {
      const door = DOORS[i];
      if (!door) return;
      const [fx, fy, s] = door;
      const x = fx * W;
      const y = fy * H;
      if (!camActive) {
        g.fillStyle = "#64748B";
        g.fillRect(x - 14 * s, y - 40 * s, 28 * s, 70 * s);
      }
      const bw = 132 * s + 22;
      const bh = 52 * s + 16;
      const bx = Math.max(4, Math.min(W - bw - 4, x - bw / 2));
      const by = y - 40 * s - bh - 8;

      g.fillStyle = "rgba(255, 255, 255, 0.94)";
      roundRectPath(g, bx, by, bw, bh, 10);
      g.fill();
      g.strokeStyle = "#CBD5E1";
      g.lineWidth = 1;
      g.stroke();

      g.fillStyle = CSS_COLORS[r.statusKey];
      g.beginPath();
      g.arc(bx + 12, by + 16 * s + 3, 4.5, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = "#0F172A";
      g.font = `bold ${Math.round(12 * s + 3)}px Inter, Segoe UI, sans-serif`;
      g.fillText(`Lt.${r.id}`, bx + 22, by + 16 * s + 7);

      g.fillStyle = "#475569";
      g.font = `600 ${Math.round(10.5 * s + 3)}px Inter, Segoe UI, sans-serif`;
      g.fillText(
        `${r.occ} org · ${r.ac ? `${r.kw.toFixed(2)} kW` : "AC off"}`,
        bx + 12,
        by + 34 * s + 9
      );

      g.beginPath();
      g.moveTo(x, by + bh);
      g.lineTo(x, y - 40 * s);
      g.strokeStyle = CSS_COLORS[r.statusKey];
      g.lineWidth = 2;
      g.stroke();
    });

    g.fillStyle = "rgba(255, 255, 255, 0.93)";
    roundRectPath(g, 12, 58, W - 24, 34, 10);
    g.fill();

    g.fillStyle = "#0F172A";
    g.font = "600 12px Inter, Segoe UI, sans-serif";
    const wasteCount = floorRooms.filter((r) => r.statusKey === "waste").length;
    g.fillText(
      `Lantai ${arFloor} • ${
        wasteCount
          ? `${wasteCount} ruang kosong dengan AC menyala`
          : "tidak ada AC boros"
      }`,
      22,
      79
    );
  }, [open, arFloor, rooms, camActive]);

  const handleUseCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamActive(true);
      setCamLabel("Kamera Aktif");
    } catch {
      streamRef.current = null;
      setCamActive(false);
      setCamLabel("Kamera Tidak Tersedia");
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Mode AR"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative h-[min(680px,90vh)] w-[340px] overflow-hidden rounded-[36px] border-[10px] border-slate-800 bg-slate-900 shadow-2xl">
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute inset-0 h-full w-full object-cover"
        />
        <canvas
          ref={canvasRef}
          width={320}
          height={660}
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-slate-900/80 to-transparent px-4 pt-3.5 pb-3 text-white">
          <span className="text-sm font-bold tracking-tight">VIANA AR</span>
          <div className="flex items-center gap-2">
            <span className="num text-xs font-semibold">{fmtT(timeMinutes)}</span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/20 px-2 py-1 text-xs font-semibold text-white hover:bg-white/30"
            >
              Tutup
            </button>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap justify-center gap-1.5 bg-gradient-to-t from-slate-900/85 to-transparent px-3 pt-4 pb-4">
          <button
            type="button"
            onClick={handleUseCamera}
            className="rounded-lg bg-white/90 px-2.5 py-1.5 text-xs font-semibold text-slate-900 hover:bg-white"
          >
            {camLabel}
          </button>
          {[1, 2, 3].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onChangeFloor(f)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                arFloor === f
                  ? "bg-[#1D63DC] text-white"
                  : "bg-white/85 text-slate-800 hover:bg-white"
              }`}
            >
              Lt {f}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
