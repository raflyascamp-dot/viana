"use client";

import { TARIF } from "@/lib/energytwin/constants";
import { fmtT, nf, rp } from "@/lib/energytwin/format";
import type {
  HourlyStat,
  RoomState,
  TotalsSummary,
} from "@/lib/energytwin/types";
import HourlyChart from "./HourlyChart";

interface ReportPaneProps {
  hourly: Record<number, HourlyStat>;
  rooms: RoomState[];
  timeMinutes: number;
  totals: TotalsSummary;
  onExportCsv: () => void;
  onResetDay: () => void;
}

export default function ReportPane({
  hourly,
  rooms,
  timeMinutes,
  totals,
  onExportCsv,
  onResetDay,
}: ReportPaneProps) {
  const topRooms = [...rooms]
    .map((room) => ({ room, saved: Math.max(0, room.base - room.kwh) }))
    .sort((a, b) => b.saved - a.saved)
    .slice(0, 6);

  const diffRounded = Math.max(
    0,
    Math.round(totals.base * 100) / 100 - Math.round(totals.act * 100) / 100
  );

  return (
    <div className="space-y-3">
      <div>
        <h4 className="mb-1.5 text-xs font-bold text-slate-700">
          Konsumsi AC per jam: Tanpa Sistem vs EnergyTwin (kWh)
        </h4>
        <HourlyChart hourly={hourly} timeMinutes={timeMinutes} />
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-bold text-slate-700">
          6 Ruangan dengan Penghematan Terbesar Hari Ini
        </h4>
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-2.5 py-2 text-left font-semibold">Ruang</th>
                <th className="px-2 py-2 text-right font-semibold">kWh</th>
                <th className="px-2 py-2 text-right font-semibold">Rupiah</th>
                <th className="px-2.5 py-2 text-right font-semibold">Off</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {topRooms.map(({ room, saved }) => (
                <tr key={room.id} className="hover:bg-slate-50/80">
                  <td className="px-2.5 py-1.5 font-medium text-slate-800">
                    R {room.id} · {room.name}
                  </td>
                  <td className="num px-2 py-1.5 text-right text-slate-700">
                    {nf(saved, 2)}
                  </td>
                  <td className="num px-2 py-1.5 text-right font-semibold text-emerald-700">
                    {rp(saved * TARIF)}
                  </td>
                  <td className="num px-2.5 py-1.5 text-right text-slate-600">
                    {room.offs}×
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onExportCsv}
          className="rounded-xl bg-[#1D63DC] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1854bd]"
        >
          Unduh Laporan CSV
        </button>
        <button
          type="button"
          onClick={onResetDay}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Ulang Hari Simulasi
        </button>
      </div>

      <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-[11px] leading-relaxed text-slate-500">
        Sampai {fmtT(timeMinutes)}, gedung memakai {nf(totals.act, 2)} kWh.
        Tanpa sistem, pemakaiannya {nf(totals.base, 2)} kWh, jadi selisihnya{" "}
        {nf(diffRounded, 2)} kWh. Jika pola hari ini berulang selama 22 hari
        kerja, penghematannya sekitar {rp(totals.rp * 22)} per bulan. Asumsi:
        AC 1 PK 0,8 kW, tarif B-2/TR Rp1.444,70/kWh, dan faktor emisi 0,88 kg
        CO₂/kWh. Semua angka berasal dari simulasi.
      </p>
    </div>
  );
}
