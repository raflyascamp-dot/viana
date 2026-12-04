"use client";

import { nf, rp } from "@/lib/energytwin/format";
import type { TotalsSummary } from "@/lib/energytwin/types";

interface KpiPanelProps {
  totals: TotalsSummary;
  flashSeq: number;
}

export default function KpiPanel({ totals, flashSeq }: KpiPanelProps) {
  return (
    <div className="space-y-3">
      {/* Blue Gradient Hero Savings Banner (matching reference design) */}
      <div className="hero-savings-card flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs">
            <svg
              viewBox="0 0 28 28"
              className="h-8 w-8"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M15.8 3.2L6.5 15.4h6.6l-1.3 9.4 9.7-12.4h-6.8l1.1-9.2z"
                fill="#8CF65B"
                stroke="#1E40AF"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <div className="num text-[30px] font-extrabold leading-tight tracking-tight text-white">
              {rp(totals.rp)}
            </div>
            <div className="text-xs font-medium text-blue-50/95">
              Penghematan hari ini
              {totals.waste > 0 && (
                <span className="ml-2 inline-flex items-center rounded-full bg-red-500/90 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                  {totals.waste} ruang boros
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Rising 4-bar decorative chart on right */}
        <div
          className="flex items-end gap-1.5 pl-2"
          aria-hidden="true"
          title={`Beban aktif: ${nf(totals.totalKw, 2)} kW`}
        >
          <span className="h-3.5 w-2 rounded-full bg-white/45" />
          <span className="h-6 w-2 rounded-full bg-white/60" />
          <span className="h-9 w-2 rounded-full bg-white/75" />
          <span className="h-12 w-2 rounded-full bg-white/90" />
        </div>
      </div>

      {/* 3 White Metric Cards Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <div
          key={flashSeq}
          className={`card-surface p-3.5 ${flashSeq > 0 ? "flash-card" : ""}`}
        >
          <div className="mb-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50">
            <svg
              viewBox="0 0 24 24"
              className="h-4.5 w-4.5 text-emerald-500"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
            </svg>
          </div>
          <span className="num block text-[16.5px] font-bold text-slate-900">
            {nf(totals.saved)} kWh
          </span>
          <span className="block text-[11.5px] text-slate-500">
            Energi dihemat
          </span>
        </div>

        <div className="card-surface p-3.5">
          <div className="mb-1.5 flex h-7 w-9 items-center justify-center rounded-lg bg-blue-50">
            <svg
              viewBox="0 0 32 22"
              className="h-4.5 w-6.5"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M9.5 19h13.2a5.3 5.3 0 0 0 .7-10.55A7.2 7.2 0 0 0 9.4 6.6 5.8 5.8 0 0 0 9.5 19z"
                fill="#3B82F6"
              />
              <text
                x="16"
                y="14.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="7.2"
                fontWeight="700"
                fontFamily="Inter, Arial, sans-serif"
              >
                CO₂
              </text>
            </svg>
          </div>
          <span className="num block text-[16.5px] font-bold text-slate-900">
            {nf(totals.co2)} kg
          </span>
          <span className="block text-[11.5px] text-slate-500">
            CO₂ dihindari
          </span>
        </div>

        <div className="card-surface p-3.5">
          <div className="mb-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-lime-100 text-lime-600">
            <span className="text-xs font-extrabold">%</span>
          </div>
          <span className="num block text-[16.5px] font-bold text-slate-900">
            {nf(totals.pct, 0)}%
          </span>
          <span className="block text-[11px] leading-tight text-slate-500">
            Lebih hemat dari tanpa sistem
          </span>
        </div>
      </div>
    </div>
  );
}
