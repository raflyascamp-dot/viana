"use client";

import { useState } from "react";
import { CSS_COLORS, STATUS_LABEL, TARIF } from "@/lib/energytwin/constants";
import { fmtT, nf, rp } from "@/lib/energytwin/format";
import {
  getRoomScheduleShort,
  getRoomStatusText,
} from "@/lib/energytwin/simulation";
import type { RoomState, RoomStatusKey } from "@/lib/energytwin/types";
import CctvCanvas from "./CctvCanvas";

interface RoomPaneProps {
  rooms: RoomState[];
  selectedRoom: RoomState | null;
  timeMinutes: number;
  onSelectRoom: (roomId: string) => void;
  onToggleAc: (roomId: string) => void;
  onChangeSetpoint: (roomId: string, delta: number) => void;
  onRestoreAuto: (roomId: string) => void;
}

const PILL_STYLES: Record<
  RoomStatusKey,
  { bg: string; text: string; border: string }
> = {
  ok: { bg: "#DCFCE7", text: "#15803D", border: "#BBF7D0" },
  eco: { bg: "#DBEAFE", text: "#1D4ED8", border: "#BFDBFE" },
  wait: { bg: "#FEF3C7", text: "#B45309", border: "#FDE68A" },
  waste: { bg: "#FEE2E2", text: "#B91C1C", border: "#FECACA" },
  off: { bg: "#F1F5F9", text: "#475569", border: "#E2E8F0" },
};

export default function RoomPane({
  rooms,
  selectedRoom,
  timeMinutes,
  onSelectRoom,
  onToggleAc,
  onChangeSetpoint,
  onRestoreAuto,
}: RoomPaneProps) {
  const [openFloors, setOpenFloors] = useState<Record<number, boolean>>({
    3: true,
    2: true,
    1: true,
  });

  const toggleFloor = (floor: number) => {
    setOpenFloors((prev) => ({ ...prev, [floor]: !prev[floor] }));
  };

  const manual =
    selectedRoom != null &&
    selectedRoom.manualUntil != null &&
    timeMinutes < selectedRoom.manualUntil;

  const saved = selectedRoom
    ? Math.max(0, selectedRoom.base - selectedRoom.kwh)
    : 0;

  return (
    <div className="space-y-3">
      {/* Collapsible Floor Room Chips (matching reference design) */}
      <div className="space-y-2.5">
        {[3, 2, 1].map((floor) => {
          const isOpen = openFloors[floor];
          return (
            <div key={floor}>
              <button
                type="button"
                onClick={() => toggleFloor(floor)}
                className="mb-1.5 flex w-full items-center gap-1.5 text-left text-xs font-bold text-slate-700 hover:text-slate-900"
              >
                <svg
                  viewBox="0 0 16 16"
                  className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                    isOpen ? "rotate-0" : "-rotate-90"
                  }`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    d="M4 6l4 4 4-4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Lantai {floor}</span>
              </button>

              {isOpen && (
                <div className="grid grid-cols-6 gap-1.5">
                  {rooms
                    .filter((r) => r.floor === floor)
                    .map((r) => {
                      const active = selectedRoom?.id === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          aria-pressed={active}
                          title={`R ${r.id} ${r.name}: ${STATUS_LABEL[r.statusKey]} (${r.kw.toFixed(2)} kW)`}
                          onClick={() => onSelectRoom(r.id)}
                          className={`num flex items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-[11.5px] font-semibold transition ${
                            active
                              ? "border-[#1D63DC] bg-[#E8F1FF] text-[#1D63DC] shadow-2xs"
                              : "border-slate-200/90 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70"
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ background: CSS_COLORS[r.statusKey] }}
                          />
                          <span>{r.id}</span>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-100 pt-3">
        {!selectedRoom ? (
          <p className="py-4 text-center text-xs text-slate-500">
            Pilih ruangan di model 3D atau daftar lantai di atas untuk melihat
            detail dan mengendalikan AC.
          </p>
        ) : (
          <div className="space-y-2.5">
            {/* Room Title & Status Pill */}
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-[16px] font-bold text-slate-900">
                R {selectedRoom.id} • {selectedRoom.name}
              </h2>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: PILL_STYLES[selectedRoom.statusKey].bg,
                  color: PILL_STYLES[selectedRoom.statusKey].text,
                  border: `1px solid ${PILL_STYLES[selectedRoom.statusKey].border}`,
                }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: CSS_COLORS[selectedRoom.statusKey] }}
                />
                {STATUS_LABEL[selectedRoom.statusKey]}
              </span>
            </div>

            {/* Inline Quick Info Row */}
            <div className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <svg
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <circle cx="8" cy="5.2" r="2.6" />
                  <path
                    d="M3.2 13.5c.6-2.4 2.5-3.8 4.8-3.8s4.2 1.4 4.8 3.8"
                    strokeLinecap="round"
                  />
                </svg>
                {selectedRoom.occ} orang
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1">
                <svg
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M9.5 9.8V3.5a1.5 1.5 0 0 0-3 0v6.3a3 3 0 1 0 3 0z" />
                </svg>
                {nf(selectedRoom.temp, 0)}°C
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1">
                <svg
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <circle cx="8" cy="8" r="5.8" />
                  <path d="M8 4.8V8l2.2 1.4" strokeLinecap="round" />
                </svg>
                {getRoomScheduleShort(selectedRoom, timeMinutes)}
              </span>
              <span className="text-slate-300">|</span>
              <span className="font-semibold text-[#1D63DC]">
                {selectedRoom.kw.toFixed(2)} kW
              </span>
            </div>

            {/* CCTV Preview */}
            <CctvCanvas room={selectedRoom} timeMinutes={timeMinutes} compact />

            <p className="text-[11px] leading-snug text-slate-500">
              Video diolah di AI Edge Box dan hanya angka okupansi serta kW yang
              dikirim ke dasbor, sesuai UU PDP No. 27/2022.
            </p>

            {/* Compact Telemetry & Remote IoT Controls */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
                <span className="block text-[11px] text-slate-500">
                  {selectedRoom.occ === 0 ? "Kosong sejak" : "Status AC"}
                </span>
                <span className="num font-bold text-slate-800">
                  {getRoomStatusText(selectedRoom, timeMinutes)} (
                  {selectedRoom.nAC} unit)
                </span>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
                <span className="block text-[11px] text-slate-500">
                  Dihemat ruangan ini
                </span>
                <span className="num font-bold text-emerald-700">
                  {nf(saved, 2)} kWh · {rp(saved * TARIF)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => onToggleAc(selectedRoom.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedRoom.ac
                    ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                    : "bg-[#1D63DC] text-white shadow-xs hover:bg-[#1854bd]"
                }`}
              >
                {selectedRoom.ac ? "Matikan AC" : "Nyalakan AC"}
              </button>

              <div
                className="inline-flex items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                role="group"
                aria-label="Setpoint suhu"
              >
                <button
                  type="button"
                  aria-label="Turunkan suhu"
                  disabled={!selectedRoom.ac}
                  onClick={() => onChangeSetpoint(selectedRoom.id, -1)}
                  className="h-8 w-8 text-sm font-bold text-slate-700 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  −
                </button>
                <span className="num min-w-[56px] text-center text-xs font-bold text-slate-800">
                  {selectedRoom.sp} °C
                </span>
                <button
                  type="button"
                  aria-label="Naikkan suhu"
                  disabled={!selectedRoom.ac}
                  onClick={() => onChangeSetpoint(selectedRoom.id, 1)}
                  className="h-8 w-8 text-sm font-bold text-slate-700 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  +
                </button>
              </div>

              {manual && (
                <button
                  type="button"
                  onClick={() => onRestoreAuto(selectedRoom.id)}
                  className="rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#1D63DC] hover:bg-blue-100"
                >
                  Kembalikan ke otomatis
                </button>
              )}
            </div>

            {manual && selectedRoom.manualUntil != null && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11.5px] font-medium text-amber-800">
                Kendali manual aktif sampai{" "}
                {fmtT(selectedRoom.manualUntil)}. Aturan otomatis ditahan.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
