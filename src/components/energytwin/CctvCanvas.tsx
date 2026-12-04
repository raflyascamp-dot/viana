"use client";

import { useEffect, useRef } from "react";
import { canvasFont } from "@/lib/energytwin/font";
import { fmtT, rng } from "@/lib/energytwin/format";
import type { RoomState } from "@/lib/energytwin/types";

interface CctvCanvasProps {
  room: RoomState;
  timeMinutes: number;
  compact?: boolean;
}

export default function CctvCanvas({
  room,
  timeMinutes,
  compact = false,
}: CctvCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;

    const W = cv.width;
    const H = cv.height;

    // Bright classroom interior matching the reference design screenshot
    // Ceiling
    const ceilGrd = g.createLinearGradient(0, 0, 0, 56);
    ceilGrd.addColorStop(0, "#D8DEE9");
    ceilGrd.addColorStop(1, "#ECEFF4");
    g.fillStyle = ceilGrd;
    g.fillRect(0, 0, W, 56);

    // Ceiling LED light panels in perspective
    g.fillStyle = "#FFFFFF";
    [
      [96, 12, 54, 8],
      [182, 12, 54, 8],
      [268, 12, 54, 8],
      [115, 30, 42, 6],
      [188, 30, 42, 6],
      [260, 30, 42, 6],
    ].forEach(([lx, ly, lw, lh]) => {
      g.fillRect(lx, ly, lw, lh);
    });

    // Back wall
    g.fillStyle = "#F1F5F9";
    g.fillRect(52, 46, W - 104, 62);

    // Left wall with bright daylight windows
    g.fillStyle = "#E2E8F0";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(52, 46);
    g.lineTo(52, 108);
    g.lineTo(0, H);
    g.closePath();
    g.fill();

    // Window panes on left wall
    g.fillStyle = "#E0F2FE";
    g.strokeStyle = "#94A3B8";
    g.lineWidth = 1.5;
    [
      [6, 36, 18, 48],
      [28, 46, 16, 40],
    ].forEach(([wx, wy, ww, wh]) => {
      g.fillRect(wx, wy, ww, wh);
      g.strokeRect(wx, wy, ww, wh);
    });

    // Right wall
    g.fillStyle = "#E5EBF3";
    g.beginPath();
    g.moveTo(W, 0);
    g.lineTo(W - 52, 46);
    g.lineTo(W - 52, 108);
    g.lineTo(W, H);
    g.closePath();
    g.fill();

    // Perspective tiled floor
    const floorGrd = g.createLinearGradient(0, 108, 0, H);
    floorGrd.addColorStop(0, "#DCE3EC");
    floorGrd.addColorStop(1, "#CBD5E1");
    g.fillStyle = floorGrd;
    g.beginPath();
    g.moveTo(52, 108);
    g.lineTo(W - 52, 108);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.closePath();
    g.fill();

    // Whiteboard on front wall
    g.fillStyle = "#FFFFFF";
    g.fillRect(W / 2 - 66, 56, 132, 36);
    g.strokeStyle = "#94A3B8";
    g.lineWidth = 2;
    g.strokeRect(W / 2 - 66, 56, 132, 36);

    // Wall-mounted Split AC unit + status LED
    g.fillStyle = "#FFFFFF";
    g.fillRect(W - 126, 50, 62, 16);
    g.strokeStyle = "#CBD5E1";
    g.lineWidth = 1;
    g.strokeRect(W - 126, 50, 62, 16);
    g.fillStyle = room.ac ? "#22C55E" : "#94A3B8";
    g.fillRect(W - 74, 59, 6, 3.5);

    // Cool airflow indicator lines when AC is ON
    if (room.ac) {
      g.strokeStyle = "rgba(59, 130, 246, 0.35)";
      g.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(W - 115 + k * 16, 68);
        g.lineTo(W - 121 + k * 16, 78);
        g.stroke();
      }
    }

    // Classroom desks in 3 rows x 5 columns
    for (let row = 0; row < 3; row++) {
      for (let c = 0; c < 5; c++) {
        const y = 118 + row * 28;
        const s = 0.72 + row * 0.18;
        const x = W / 2 + (c - 2) * (64 * s);
        g.fillStyle = "#B08968";
        g.fillRect(x - 20 * s, y, 40 * s, 7 * s);
        g.fillStyle = "#64748B";
        g.fillRect(x - 16 * s, y + 7 * s, 3 * s, 8 * s);
        g.fillRect(x + 13 * s, y + 7 * s, 3 * s, 8 * s);
      }
    }

    // Blurred anonymous occupant silhouettes (Privacy by Design - AI Edge Box)
    const pr = rng(room.floor * 100 + room.idx);
    const n = Math.min(15, room.occ);
    const seats: Array<[number, number]> = [];
    for (let row = 0; row < 3; row++) {
      for (let c = 0; c < 5; c++) {
        seats.push([row, c]);
      }
    }
    seats.sort(() => pr() - 0.5);

    g.save();
    g.filter = "blur(2px)";
    const boxes: Array<[number, number, number, number]> = [];
    for (let i = 0; i < n; i++) {
      const [row, c] = seats[i];
      const s = 0.72 + row * 0.18;
      const x = W / 2 + (c - 2) * (64 * s);
      const y = 118 + row * 28;
      g.fillStyle = "#334155";
      g.beginPath();
      g.ellipse(x, y - 11 * s, 10 * s, 14 * s, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x, y - 28 * s, 7.5 * s, 0, Math.PI * 2);
      g.fill();
      boxes.push([x - 14 * s, y - 38 * s, 28 * s, 40 * s]);
    }
    g.restore();

    // VIANA AI People Counting Bounding Boxes
    g.lineWidth = 1.8;
    g.font = canvasFont(700, 10);
    boxes.forEach(([x, y, w, h], i) => {
      g.strokeStyle = "#16A34A";
      g.strokeRect(x, y, w, h);
      g.fillStyle = "rgba(22, 163, 74, 0.88)";
      g.fillRect(x, y - 12, Math.max(w, 54), 12);
      g.fillStyle = "#FFFFFF";
      g.fillText(
        `id#${i + 1} ${(0.89 + ((i * 37) % 10) / 100).toFixed(2)}`,
        x + 3,
        y - 3
      );
    });

    // Subtle bottom AI Edge Box bar
    g.fillStyle = "rgba(15, 23, 42, 0.68)";
    g.fillRect(0, H - 22, W, 22);
    g.fillStyle = "#F8FAFC";
    g.font = canvasFont(600, 10.5);
    g.fillText(
      `VIANA Object Count: ${room.occ} orang${
        room.occ > 15 ? " (15 ditampilkan)" : ""
      }`,
      10,
      H - 7
    );
  }, [room, room.occ, room.ac, room.floor, room.idx, room.id, timeMinutes]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      {/* Top CCTV Header Bar matching reference screenshot */}
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-3 py-1.5 text-xs">
        <span className="num font-bold text-slate-800">
          CAM-{room.id} • RTSP • {fmtT(timeMinutes)}
        </span>
        <span className="inline-flex items-center gap-1.5 font-bold text-red-500">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
          REC
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={400}
        height={compact ? 168 : 185}
        aria-label={`Ilustrasi kamera CCTV ruang ${room.id}`}
        className="block h-auto w-full"
      />
    </div>
  );
}
