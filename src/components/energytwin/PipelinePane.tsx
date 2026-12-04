"use client";

import { fmtT } from "@/lib/energytwin/format";
import type { LogEntry, PipelineLayer } from "@/lib/energytwin/types";

interface PipelinePaneProps {
  log: Array<LogEntry & { timeLabel?: string }>;
  flowHot: PipelineLayer | null;
}

const LAYER_LABELS: Record<PipelineLayer, string> = {
  S: "SENSE",
  U: "UNDERSTAND",
  A: "ACT",
};

const LAYER_STYLES: Record<PipelineLayer, string> = {
  S: "bg-sky-100 text-sky-800 border-sky-200",
  U: "bg-indigo-100 text-indigo-800 border-indigo-200",
  A: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export default function PipelinePane({ log, flowHot }: PipelinePaneProps) {
  return (
    <div className="space-y-3">
      <div
        className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 text-center text-[11px]"
        aria-label="Arsitektur VIANA Sensing Understanding Acting"
      >
        <div
          className={`rounded-xl border p-2 transition ${
            flowHot === "S"
              ? "border-[#1D63DC] bg-[#E8F1FF] shadow-xs"
              : "border-slate-200 bg-slate-50/80"
          }`}
        >
          <span className="block font-bold text-slate-900">SENSE</span>
          <span className="text-[10.5px] text-slate-500">CCTV → VIANA</span>
        </div>
        <span className="font-bold text-slate-400">→</span>
        <div
          className={`rounded-xl border p-2 transition ${
            flowHot === "U"
              ? "border-[#1D63DC] bg-[#E8F1FF] shadow-xs"
              : "border-slate-200 bg-slate-50/80"
          }`}
        >
          <span className="block font-bold text-slate-900">UNDERSTAND</span>
          <span className="text-[10.5px] text-slate-500">
            Hitung orang + aturan
          </span>
        </div>
        <span className="font-bold text-slate-400">→</span>
        <div
          className={`rounded-xl border p-2 transition ${
            flowHot === "A"
              ? "border-[#1D63DC] bg-[#E8F1FF] shadow-xs"
              : "border-slate-200 bg-slate-50/80"
          }`}
        >
          <span className="block font-bold text-slate-900">ACT</span>
          <span className="text-[10.5px] text-slate-500">MQTT → IR blaster</span>
        </div>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2 text-[11px] text-slate-600">
        CCTV masuk ke VIANA untuk dihitung jumlah orangnya dengan jeda
        time-delay. Saat ruangan kosong atau penghuni sedikit, ORION mengirim
        perintah MQTT untuk mematikan AC atau menaikkan suhu.
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-bold text-slate-700">
          Log kejadian (terbaru di atas)
        </h4>
        <div className="max-h-[340px] space-y-1.5 overflow-auto rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 font-mono text-[11px] leading-relaxed custom-scroll">
          {!log.length ? (
            <p className="py-4 text-center font-sans text-xs text-slate-500">
              Log masih kosong. Jalankan simulasi untuk melihat aliran data.
            </p>
          ) : (
            log.slice(0, 80).map((entry) => (
              <div
                key={entry.id}
                className="border-b border-dashed border-slate-200/90 pb-1.5 last:border-b-0 last:pb-0"
              >
                <span className="num font-semibold text-slate-500">
                  {entry.timeLabel || fmtT(entry.t)}
                </span>{" "}
                <span
                  className={`inline-block rounded border px-1 py-0 text-[9.5px] font-bold ${LAYER_STYLES[entry.kind]}`}
                >
                  {LAYER_LABELS[entry.kind]}
                </span>{" "}
                <span className="font-bold text-slate-800">R {entry.room}</span>{" "}
                · <span className="text-slate-600">{entry.msg}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
