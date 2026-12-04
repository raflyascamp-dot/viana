"use client";

import { useState } from "react";
import { CSS_COLORS, STATUS_LABEL } from "@/lib/energytwin/constants";
import type { RoomState } from "@/lib/energytwin/types";
import CctvCanvas from "./CctvCanvas";

interface CameraGridViewProps {
  rooms: RoomState[];
  timeMinutes: number;
  onInspectRoom: (roomId: string) => void;
  onOpenAr: () => void;
}

export default function CameraGridView({
  rooms,
  timeMinutes,
  onInspectRoom,
  onOpenAr,
}: CameraGridViewProps) {
  const [floorFilter, setFloorFilter] = useState<number>(0);

  const visibleRooms = rooms.filter(
    (r) => floorFilter === 0 || r.floor === floorFilter
  );

  return (
    <div className="space-y-4">
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5B3E96] to-[#1D63DC] text-white shadow-xs">
            <svg viewBox="0 0 32 24" className="h-6 w-6" fill="none">
              <path
                d="M2 12C5.5 5.5 10.5 3 16 3s10.5 2.5 14 9c-3.5 6.5-8.5 9-14 9S5.5 18.5 2 12z"
                stroke="currentColor"
                strokeWidth="2.2"
              />
              <circle cx="16" cy="12" r="5" fill="currentColor" />
              <path d="M14.6 9.8l3.8 2.2-3.8 2.2V9.8z" fill="#1E3A8A" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Kamera ruangan (simulasi)
            </h2>
            <p className="text-xs text-slate-500">
              Gambar di bawah hanya ilustrasi simulasi. Di sistem nyata, VIANA
              menghitung jumlah orang langsung dari CCTV tanpa menyimpan wajah
              (UU PDP No. 27/2022).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { floor: 0, label: "Semua" },
            { floor: 1, label: "Lt 1" },
            { floor: 2, label: "Lt 2" },
            { floor: 3, label: "Lt 3" },
          ].map((f) => (
            <button
              key={f.floor}
              type="button"
              onClick={() => setFloorFilter(f.floor)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                floorFilter === f.floor
                  ? "bg-[#1D63DC] text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenAr}
            className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-[#1D63DC] hover:bg-blue-100"
          >
            Mode AR Koridor
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visibleRooms.map((room) => (
          <div key={room.id} className="card-surface flex flex-col p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <span className="block text-sm font-bold text-slate-900">
                  R {room.id} · {room.name}
                </span>
                <span className="num block text-[11px] text-slate-500">
                  {room.occ}/{room.cap} orang · {room.kw.toFixed(2)} kW
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: CSS_COLORS[room.statusKey] }}
                />
                {STATUS_LABEL[room.statusKey]}
              </span>
            </div>

            <CctvCanvas room={room} timeMinutes={timeMinutes} compact />

            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                AC: {room.ac ? `${room.sp}°C (${room.nAC} unit)` : "Mati"}
              </span>
              <button
                type="button"
                onClick={() => onInspectRoom(room.id)}
                className="rounded-lg bg-[#E8F1FF] px-3 py-1 text-xs font-bold text-[#1D63DC] hover:bg-blue-100"
              >
                Buka di 3D Twin →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
