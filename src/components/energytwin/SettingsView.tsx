"use client";

import { useState } from "react";
import {
  EF,
  PRICING_IOT_KIT_PER_AC,
  PRICING_SAAS_PER_AC_MONTH,
  PRICING_SETUP_PER_BUILDING,
  SPEED_OPTIONS,
  TARIF,
  WASTE_KWH_PER_AC_MONTH,
} from "@/lib/energytwin/constants";
import { nf, rp } from "@/lib/energytwin/format";
import type { ControlMode, SimulationSpeed } from "@/lib/energytwin/types";

interface SettingsViewProps {
  speed: SimulationSpeed;
  mode: ControlMode;
  graceMinutes: number;
  ecoSetpoint: number;
  onSetSpeed: (speed: SimulationSpeed) => void;
  onSetMode: (mode: ControlMode) => void;
  onSetGraceMinutes: (mins: number) => void;
  onSetEcoSetpoint: (sp: number) => void;
  onStartStory: () => void;
  onResetDay: () => void;
  onOpenAbout: () => void;
}

export default function SettingsView({
  speed,
  mode,
  graceMinutes,
  ecoSetpoint,
  onSetSpeed,
  onSetMode,
  onSetGraceMinutes,
  onSetEcoSetpoint,
  onStartStory,
  onResetDay,
  onOpenAbout,
}: SettingsViewProps) {
  // Kalkulator Investasi & ROI Retrofit Kampus (Bab III, Bab VI, Lampiran 8 Proposal)
  const [buildings, setBuildings] = useState(3);
  const [acUnits, setAcUnits] = useState(300);
  const [savingRatio, setSavingRatio] = useState(50);

  const setupCost = buildings * PRICING_SETUP_PER_BUILDING;
  const kitCost = acUnits * PRICING_IOT_KIT_PER_AC;
  const upfrontTotal = setupCost + kitCost;
  const monthlySaas = acUnits * PRICING_SAAS_PER_AC_MONTH;

  const monthlyKwhSaved =
    acUnits * WASTE_KWH_PER_AC_MONTH * (savingRatio / 100);
  const monthlyGrossSavingRp = monthlyKwhSaved * TARIF;
  const monthlyNetBenefitRp = monthlyGrossSavingRp - monthlySaas;
  const yearlyCo2Tons = (monthlyKwhSaved * 12 * EF) / 1000;
  const paybackMonths =
    monthlyNetBenefitRp > 0
      ? Math.round(upfrontTotal / monthlyNetBenefitRp)
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Rule Engine & Simulation Settings */}
      <div className="card-surface space-y-4 p-5">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Pengaturan simulasi
          </h2>
          <p className="text-xs text-slate-500">
            Atur cara kerja AC otomatis dan kecepatan jam simulasi.
          </p>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-bold text-slate-700">
            Cara mematikan AC saat ruangan kosong
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSetMode("auto")}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                mode === "auto"
                  ? "border-[#1D63DC] bg-[#E8F1FF] text-[#1D63DC]"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="block font-bold">Otomatis</span>
              <span className="mt-0.5 block text-[11px] opacity-85">
                AC langsung mati lewat MQTT setelah melewati waktu tunggu.
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSetMode("confirm")}
              className={`rounded-xl border p-3 text-left text-xs transition ${
                mode === "confirm"
                  ? "border-[#1D63DC] bg-[#E8F1FF] text-[#1D63DC]"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="block font-bold">Tanya operator</span>
              <span className="mt-0.5 block text-[11px] opacity-85">
                Kirim peringatan dulu ke ruang kontrol sebelum AC dimatikan.
              </span>
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-xs font-bold text-slate-700">
              Waktu tunggu sebelum AC mati
            </span>
            <div className="flex gap-1.5">
              {[10, 15, 20].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSetGraceMinutes(m)}
                  className={`flex-1 rounded-xl border py-2 text-xs font-bold ${
                    graceMinutes === m
                      ? "border-[#1D63DC] bg-[#1D63DC] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {m} mnt
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-bold text-slate-700">
              Suhu mode hemat (&lt;30% terisi)
            </span>
            <div className="flex gap-1.5">
              {[25, 26].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onSetEcoSetpoint(sp)}
                  className={`flex-1 rounded-xl border py-2 text-xs font-bold ${
                    ecoSetpoint === sp
                      ? "border-[#1D63DC] bg-[#1D63DC] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {sp} °C
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-bold text-slate-700">
            Kecepatan simulasi
          </span>
          <div className="flex flex-wrap gap-2">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.speed}
                type="button"
                onClick={() => onSetSpeed(opt.speed)}
                className={`rounded-xl border px-4 py-2 text-xs font-bold ${
                  speed === opt.speed
                    ? "border-[#1D63DC] bg-[#1D63DC] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onStartStory}
            className="rounded-xl bg-[#1D63DC] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#1854bd]"
          >
            Mulai demo pitch
          </button>
          <button
            type="button"
            onClick={onResetDay}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Ulang hari simulasi
          </button>
          <button
            type="button"
            onClick={onOpenAbout}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Tentang prototipe
          </button>
        </div>
      </div>

      {/* Kalkulator biaya & penghematan (Proposal Bab VI & Lampiran 8) */}
      <div className="card-surface space-y-4 p-5">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">
            Hitung biaya dan penghematan
          </h2>
          <p className="text-xs text-slate-500">
            Hitungan kasar memakai harga proposal: setup Rp25 juta per gedung,
            kit IoT Rp1 juta per AC, dan langganan Rp30.000 per AC per bulan.
          </p>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <div className="mb-1 flex justify-between font-semibold text-slate-700">
              <span>Jumlah gedung</span>
              <span className="num font-bold text-[#1D63DC]">
                {buildings} gedung
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={40}
              value={buildings}
              onChange={(e) => {
                const b = Number(e.target.value);
                setBuildings(b);
                setAcUnits(b * 100);
              }}
              className="w-full accent-[#1D63DC]"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between font-semibold text-slate-700">
              <span>Jumlah unit AC</span>
              <span className="num font-bold text-[#1D63DC]">
                {acUnits} unit AC
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={4000}
              step={20}
              value={acUnits}
              onChange={(e) => setAcUnits(Number(e.target.value))}
              className="w-full accent-[#1D63DC]"
            />
          </div>

          <div>
            <div className="mb-1 flex justify-between font-semibold text-slate-700">
              <span>Porsi pemborosan yang dihemat (dari 52,8 kWh/AC/bln)</span>
              <span className="num font-bold text-emerald-700">
                {savingRatio}%
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={savingRatio}
              onChange={(e) => setSavingRatio(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
            <span className="text-[11px] text-slate-400">
              50% = asumsi hati-hati di Lampiran 8. 100% = seluruh AC kosong
              berhasil dimatikan.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <span className="text-[11px] text-slate-500">
              Biaya awal (setup + kit IoT)
            </span>
            <span className="num mt-0.5 block text-base font-extrabold text-slate-900">
              {rp(upfrontTotal)}
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <span className="text-[11px] text-slate-500">
              Langganan per bulan
            </span>
            <span className="num mt-0.5 block text-base font-extrabold text-slate-900">
              {rp(monthlySaas)}
            </span>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <span className="text-[11px] text-emerald-800">
              Hemat listrik per bulan
            </span>
            <span className="num mt-0.5 block text-base font-extrabold text-emerald-700">
              {rp(monthlyGrossSavingRp)}
            </span>
            <span className="num text-[10.5px] text-emerald-700/80">
              {nf(monthlyKwhSaved, 0)} kWh @ Rp1.444,70
            </span>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3">
            <span className="text-[11px] text-blue-900">
              Perkiraan balik modal
            </span>
            <span className="num mt-0.5 block text-base font-extrabold text-[#1D63DC]">
              {paybackMonths ? `±${paybackMonths} bulan` : "Belum balik modal"}
            </span>
            <span className="num text-[10.5px] text-blue-800/80">
              {nf(yearlyCo2Tons, 1)} ton CO₂/tahun dihindari
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
