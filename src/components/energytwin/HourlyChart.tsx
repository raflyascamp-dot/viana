"use client";

import { useEffect, useRef } from "react";
import { canvasFont } from "@/lib/energytwin/font";
import type { HourlyStat } from "@/lib/energytwin/types";

interface HourlyChartProps {
  hourly: Record<number, HourlyStat>;
  timeMinutes: number;
  height?: number;
}

export default function HourlyChart({
  hourly,
  timeMinutes,
  height = 185,
}: HourlyChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;

    const W = cv.width;
    const H = cv.height;
    g.clearRect(0, 0, W, H);

    const hrs = Object.keys(hourly)
      .map(Number)
      .filter((h) => h * 60 < timeMinutes || h === 7);

    const raw = Math.max(5, ...hrs.map((h) => hourly[h].base)) * 1.12;
    const stepV =
      [1, 2, 2.5, 5, 10, 20, 25, 50].find((s) => s * 4 >= raw) ||
      Math.ceil(raw / 4);
    const max = stepV * 4;
    const L = 34;
    const B = H - 22;
    const T = 22;
    const w = (W - L - 8) / hrs.length;

    g.strokeStyle = "#E2E8F0";
    g.fillStyle = "#64748B";
    g.font = canvasFont(600, 10);
    g.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
      const y = B - ((B - T) * i) / 4;
      g.beginPath();
      g.moveTo(L, y);
      g.lineTo(W - 6, y);
      g.stroke();
      g.fillText(
        String(Number((stepV * i).toFixed(1))).replace(".", ","),
        4,
        y + 3
      );
    }

    hrs.forEach((h, i) => {
      const x = L + i * w;
      const hb = (hourly[h].base / max) * (B - T);
      const ha = (hourly[h].act / max) * (B - T);

      // Baseline bar (light slate)
      g.fillStyle = "#CBD5E1";
      g.fillRect(x + 3, B - hb, Math.max(4, w / 2 - 4), hb);

      // VIANA EnergyTwin bar (royal blue)
      g.fillStyle = "#2563EB";
      g.fillRect(x + w / 2, B - ha, Math.max(4, w / 2 - 4), ha);

      if (i % 2 === 0 || hrs.length <= 12) {
        g.fillStyle = "#64748B";
        g.fillText(String(h).padStart(2, "0"), x + w / 2 - 6, H - 7);
      }
    });

    // Legend
    g.fillStyle = "#CBD5E1";
    g.fillRect(W - 186, 4, 9, 9);
    g.fillStyle = "#475569";
    g.fillText("Tanpa Sistem", W - 173, 12);

    g.fillStyle = "#2563EB";
    g.fillRect(W - 92, 4, 9, 9);
    g.fillStyle = "#1E293B";
    g.fillText("EnergyTwin", W - 79, 12);
  }, [hourly, timeMinutes, height]);

  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5">
      <canvas
        ref={canvasRef}
        width={420}
        height={height}
        aria-label="Grafik konsumsi kWh per jam"
        className="h-auto w-full"
      />
    </div>
  );
}
