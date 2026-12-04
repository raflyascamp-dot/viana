"use client";

import {
  CSS_COLORS,
  EF,
  PILOT_SLA_TARGETS,
  STATUS_LABEL,
  TARIF,
} from "@/lib/energytwin/constants";
import { nf, rp } from "@/lib/energytwin/format";
import type {
  HourlyStat,
  RoomState,
  TotalsSummary,
} from "@/lib/energytwin/types";
import HourlyChart from "./HourlyChart";

interface MonitoringViewProps {
  rooms: RoomState[];
  hourly: Record<number, HourlyStat>;
  totals: TotalsSummary;
  timeMinutes: number;
  onSelectRoomAndGoDashboard: (roomId: string) => void;
  onToggleAc: (roomId: string) => void;
  onExportCsv: () => void;
}

export default function MonitoringView({
  rooms,
  hourly,
  totals,
  timeMinutes,
  onSelectRoomAndGoDashboard,
  onToggleAc,
  onExportCsv,
}: MonitoringViewProps) {
  return (
    <div className="space-y-4">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card-surface p-4">
          <span className="text-xs font-medium text-slate-500">
            Daya AC sekarang
          </span>
          <span className="num mt-1 block text-2xl font-extrabold text-slate-900">
            {nf(totals.totalKw, 2)} kW
          </span>
          <span className="text-[11px] text-slate-500">
            {totals.activeAcRooms} dari {rooms.length} ruangan menyala
          </span>
        </div>

        <div className="card-surface p-4">
          <span className="text-xs font-medium text-slate-500">
            Energi dihemat
          </span>
          <span className="num mt-1 block text-2xl font-extrabold text-emerald-600">
            {nf(totals.saved, 2)} kWh
          </span>
          <span className="text-[11px] text-slate-500">
            Tanpa sistem {nf(totals.base, 2)} kWh, dengan sistem{" "}
            {nf(totals.act, 2)} kWh
          </span>
        </div>

        <div className="card-surface p-4">
          <span className="text-xs font-medium text-slate-500">
            Uang dihemat
          </span>
          <span className="num mt-1 block text-2xl font-extrabold text-[#1D63DC]">
            {rp(totals.rp)}
          </span>
          <span className="text-[11px] text-slate-500">
            Jika pola sama 22 hari: {rp(totals.rp * 22)}/bulan
          </span>
        </div>

        <div className="card-surface p-4">
          <span className="text-xs font-medium text-slate-500">
            CO₂ dihindari
          </span>
          <span className="num mt-1 block text-2xl font-extrabold text-sky-600">
            {nf(totals.co2, 2)} kg
          </span>
          <span className="text-[11px] text-slate-500">
            Faktor emisi {nf(EF, 2)} kg CO₂/kWh (PP 33/2023)
          </span>
        </div>
      </div>

      {/* Chart + Pilot SLA Table */}
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div className="card-surface p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Pemakaian AC per jam (kWh)
              </h3>
              <p className="text-xs text-slate-500">
                Perbandingan tanpa sistem dan dengan VIANA EnergyTwin
              </p>
            </div>
            <button
              type="button"
              onClick={onExportCsv}
              className="rounded-xl bg-[#1D63DC] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1854bd]"
            >
              Unduh CSV
            </button>
          </div>
          <HourlyChart hourly={hourly} timeMinutes={timeMinutes} height={220} />
        </div>

        <div className="card-surface p-5">
          <h3 className="text-base font-extrabold text-slate-900">
            Target uji coba satu gedung (Tabel 5.2)
          </h3>
          <p className="mb-3 text-xs text-slate-500">
            Semua angka di bawah belum diukur karena uji coba gedung belum
            berjalan.
          </p>
          <div className="space-y-2">
            {PILOT_SLA_TARGETS.map((item) => (
              <div
                key={item.metric}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2"
              >
                <div>
                  <span className="block text-xs font-bold text-slate-800">
                    {item.metric}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {item.desc}
                  </span>
                </div>
                <span className="num shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700">
                  {item.target}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Full Room Telemetry Table */}
      <div className="card-surface overflow-hidden p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Semua ruangan (simulasi)
            </h3>
            <p className="text-xs text-slate-500">
              Klik nama ruangan untuk melihatnya di model 3D.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-2.5 text-left font-semibold">Ruang</th>
                <th className="px-3 py-2.5 text-left font-semibold">Status</th>
                <th className="px-3 py-2.5 text-right font-semibold">Orang</th>
                <th className="px-3 py-2.5 text-right font-semibold">Suhu</th>
                <th className="px-3 py-2.5 text-right font-semibold">Daya</th>
                <th className="px-3 py-2.5 text-right font-semibold">Hemat</th>
                <th className="px-3 py-2.5 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rooms.map((r) => {
                const saved = Math.max(0, r.base - r.kwh);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => onSelectRoomAndGoDashboard(r.id)}
                        className="font-bold text-[#1D63DC] hover:underline"
                      >
                        Lt.{r.id}
                      </button>{" "}
                      <span className="text-slate-700">· {r.name}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: CSS_COLORS[r.statusKey] }}
                        />
                        {STATUS_LABEL[r.statusKey]}
                      </span>
                    </td>
                    <td className="num px-3 py-2 text-right font-semibold text-slate-800">
                      {r.occ} / {r.cap}
                    </td>
                    <td className="num px-3 py-2 text-right text-slate-600">
                      {nf(r.temp, 1)}°C{" "}
                      <span className="text-slate-400">
                        ({r.ac ? `${r.sp}°C` : "Off"})
                      </span>
                    </td>
                    <td className="num px-3 py-2 text-right font-bold text-slate-800">
                      {r.kw.toFixed(2)} kW
                    </td>
                    <td className="num px-3 py-2 text-right font-semibold text-emerald-700">
                      {nf(saved, 2)} kWh · {rp(saved * TARIF)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onToggleAc(r.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          r.ac
                            ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                            : "border border-blue-200 bg-blue-50 text-[#1D63DC] hover:bg-blue-100"
                        }`}
                      >
                        {r.ac ? "Matikan" : "Nyalakan"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
