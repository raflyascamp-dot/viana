"use client";

import { fmtT } from "@/lib/energytwin/format";
import type { AlertItem } from "@/lib/energytwin/types";

interface AlertsPaneProps {
  alerts: Array<AlertItem & { timeLabel?: string }>;
  onOperatorAct: (alertId: number, action: "off" | "hold") => void;
  onSeeRoom: (roomId: string) => void;
}

export default function AlertsPane({
  alerts,
  onOperatorAct,
  onSeeRoom,
}: AlertsPaneProps) {
  if (!alerts.length) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-5 text-center text-xs text-slate-500">
        Belum ada peringatan. Peringatan muncul saat ruangan kosong lebih dari
        15 menit tapi AC masih menyala.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {alerts.slice(0, 30).map((a) => {
        const isPending = a.state === "pending";
        return (
          <div
            key={a.id}
            className={`rounded-xl border border-l-4 p-3 text-xs transition ${
              isPending
                ? "border-red-200 border-l-red-500 bg-red-50/50"
                : "border-slate-200 border-l-emerald-500 bg-slate-50/80 opacity-90"
            }`}
          >
            <div className="num mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>
                {a.timeLabel || fmtT(a.t)} • R {a.room}
              </span>
              <span
                className={
                  isPending
                    ? "font-bold text-red-600"
                    : "font-semibold text-emerald-700"
                }
              >
                {isPending
                  ? "Butuh keputusan operator"
                  : a.kind === "info"
                    ? "Dimatikan otomatis"
                    : "Selesai"}
              </span>
            </div>

            <div className="font-medium text-slate-800">{a.msg}</div>

            {a.note && (
              <div className="mt-1 text-[11px] text-slate-500">{a.note}</div>
            )}

            {isPending && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onOperatorAct(a.id, "off")}
                  className="rounded-lg bg-red-600 px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-red-700"
                >
                  Matikan AC
                </button>
                <button
                  type="button"
                  onClick={() => onOperatorAct(a.id, "hold")}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Tunda 30 menit
                </button>
                <button
                  type="button"
                  onClick={() => onSeeRoom(a.room)}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-[#1D63DC] hover:bg-blue-100"
                >
                  Lihat ruangan
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
