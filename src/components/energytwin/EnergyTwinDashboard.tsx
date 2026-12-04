"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DAY_END,
  LEGEND_ITEMS,
  SIM_DATE_LABEL,
  SPEED_OPTIONS,
  STORY_STEPS,
} from "@/lib/energytwin/constants";
import { fmtT } from "@/lib/energytwin/format";
import {
  buildReportCsv,
  computeTotals,
  createInitialState,
  findRoom,
  operatorAct,
  pushLog,
  resolveAlert,
  setAC,
  setControlMode,
  setSP,
  stepRoom,
  tickSimulation,
} from "@/lib/energytwin/simulation";
import type {
  AlertItem,
  ControlMode,
  HourlyStat,
  LogEntry,
  NavPageKey,
  PipelineLayer,
  RoomState,
  SimState,
  SimulationSpeed,
  TabKey,
  TotalsSummary,
} from "@/lib/energytwin/types";
import AboutModal from "./AboutModal";
import AlertsPane from "./AlertsPane";
import ArModal from "./ArModal";
import Building3D, { type Building3DHandle } from "./Building3D";
import CameraGridView from "./CameraGridView";
import KpiPanel from "./KpiPanel";
import MonitoringView from "./MonitoringView";
import PipelinePane from "./PipelinePane";
import ReportPane from "./ReportPane";
import RoomPane from "./RoomPane";
import SettingsView from "./SettingsView";

interface UiSnapshot {
  t: number;
  speed: SimulationSpeed;
  mode: ControlMode;
  graceMinutes: number;
  ecoSetpoint: number;
  floor: number;
  selId: string | null;
  rooms: RoomState[];
  alerts: AlertItem[];
  log: LogEntry[];
  hourly: Record<number, HourlyStat>;
  totals: TotalsSummary;
  story: number;
  flowHot: PipelineLayer | null;
}

function buildSnapshot(sim: SimState, nowMs = 0): UiSnapshot {
  const hourlyCopy: Record<number, HourlyStat> = {};
  Object.keys(sim.hourly).forEach((k) => {
    const h = Number(k);
    hourlyCopy[h] = { ...sim.hourly[h] };
  });

  const activeFlowHot =
    nowMs > 0 && nowMs < sim.flowHotUntil ? sim.flowHot : null;

  return {
    t: sim.t,
    speed: sim.speed,
    mode: sim.mode,
    graceMinutes: sim.graceMinutes,
    ecoSetpoint: sim.ecoSetpoint,
    floor: sim.floor,
    selId: sim.selId,
    rooms: sim.rooms.map((r) => ({ ...r })),
    alerts: [...sim.alerts],
    log: [...sim.log],
    hourly: hourlyCopy,
    totals: computeTotals(sim),
    story: sim.story,
    flowHot: activeFlowHot,
  };
}

export default function EnergyTwinDashboard() {
  const [snapshot, setSnapshot] = useState<UiSnapshot>(() =>
    buildSnapshot(createInitialState(), 0)
  );
  const [activeNav, setActiveNav] = useState<NavPageKey>("dashboard");
  const [activeTab, setActiveTab] = useState<TabKey>("room");
  const [arOpen, setArOpen] = useState(false);
  const [arFloor, setArFloor] = useState(2);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [operatorMenuOpen, setOperatorMenuOpen] = useState(false);
  const [flashSeq, setFlashSeq] = useState(0);

  const simRef = useRef<SimState | null>(null);
  const buildingRef = useRef<Building3DHandle | null>(null);
  const operatorMenuRef = useRef<HTMLDivElement | null>(null);
  const storyTimersRef = useRef<{
    intervals: number[];
    timeouts: number[];
  }>({ intervals: [], timeouts: [] });

  const getSim = useCallback((): SimState => {
    if (!simRef.current) {
      simRef.current = createInitialState();
    }
    return simRef.current;
  }, []);

  const clearStoryTimers = useCallback(() => {
    storyTimersRef.current.intervals.forEach((id) => window.clearInterval(id));
    storyTimersRef.current.timeouts.forEach((id) => window.clearTimeout(id));
    storyTimersRef.current.intervals = [];
    storyTimersRef.current.timeouts = [];
  }, []);

  const syncUi = useCallback(() => {
    const sim = getSim();
    const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
    setSnapshot(buildSnapshot(sim, nowMs));
  }, [getSim]);

  const handleSetFloor = useCallback(
    (floor: number) => {
      const sim = getSim();
      sim.floor = floor;
      buildingRef.current?.focusFloor(floor);
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleSelectRoom = useCallback(
    (roomId: string, focus = true) => {
      const sim = getSim();
      const target = findRoom(sim, roomId);
      sim.selId = target ? target.id : null;
      if (target && sim.floor !== 0 && target.floor !== sim.floor) {
        sim.floor = target.floor;
        buildingRef.current?.focusFloor(target.floor);
      }
      setActiveNav("dashboard");
      setActiveTab("room");
      syncUi();
      if (focus && target) {
        window.requestAnimationFrame(() => {
          buildingRef.current?.focusRoom(target.id);
        });
      }
    },
    [getSim, syncUi]
  );

  const handleSetSpeed = useCallback(
    (speed: SimulationSpeed) => {
      const sim = getSim();
      if (sim.t >= DAY_END && speed > 0) {
        simRef.current = createInitialState();
        simRef.current.speed = speed;
      } else {
        sim.speed = speed;
      }
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleSetMode = useCallback(
    (mode: ControlMode) => {
      const sim = getSim();
      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
      setControlMode(sim, mode, nowMs);
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleSetGraceMinutes = useCallback(
    (mins: number) => {
      const sim = getSim();
      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
      sim.graceMinutes = mins;
      pushLog(
        sim,
        "U",
        "-",
        `parameter jeda ruang kosong diatur ke ${mins} menit`,
        nowMs
      );
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleSetEcoSetpoint = useCallback(
    (sp: number) => {
      const sim = getSim();
      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
      sim.ecoSetpoint = sp;
      pushLog(sim, "U", "-", `setpoint mode hemat diatur ke ${sp} °C`, nowMs);
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleToggleAc = useCallback(
    (roomId: string) => {
      const sim = getSim();
      const room = findRoom(sim, roomId);
      if (!room) return;
      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
      room.manualUntil = sim.t + 30;
      pushLog(
        sim,
        "U",
        room.id,
        "perintah manual operator dari dashboard",
        nowMs
      );
      setAC(sim, room, !room.ac, "manual operator", false, nowMs);
      if (room.pendingAlert) {
        resolveAlert(sim, room.pendingAlert, "Ditangani manual operator");
      }
      stepRoom(sim, room, sim.t, true, nowMs);
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleChangeSetpoint = useCallback(
    (roomId: string, delta: number) => {
      const sim = getSim();
      const room = findRoom(sim, roomId);
      if (!room) return;
      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
      room.manualUntil = sim.t + 30;
      const nextSp = Math.max(20, Math.min(28, room.sp + delta));
      setSP(sim, room, nextSp, "manual operator", nowMs);
      stepRoom(sim, room, sim.t, true, nowMs);
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleRestoreAuto = useCallback(
    (roomId: string) => {
      const sim = getSim();
      const room = findRoom(sim, roomId);
      if (!room) return;
      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
      room.manualUntil = null;
      pushLog(sim, "U", room.id, "kembali ke mode otomatis", nowMs);
      stepRoom(sim, room, sim.t, true, nowMs);
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleOperatorAct = useCallback(
    (alertId: number, action: "off" | "hold") => {
      const sim = getSim();
      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
      operatorAct(sim, alertId, action, nowMs);
      syncUi();
    },
    [getSim, syncUi]
  );

  const handleResetDay = useCallback(() => {
    clearStoryTimers();
    simRef.current = createInitialState();
    buildingRef.current?.goHome();
    syncUi();
  }, [clearStoryTimers, syncUi]);

  const handleExportCsv = useCallback(() => {
    const sim = getSim();
    const csv = buildReportCsv(sim);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan_viana_energytwin_${fmtT(sim.t).replace(":", "")}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }, [getSim]);

  const exitStory = useCallback(() => {
    clearStoryTimers();
    const sim = getSim();
    sim.story = -1;
    sim.rooms.forEach((r) => {
      r.force = null;
    });
    setArOpen(false);
    syncUi();
  }, [clearStoryTimers, getSim, syncUi]);

  const runFast = useCallback(
    (mins: number, delay: number, done?: () => void) => {
      const sim = getSim();
      const nowMs = () =>
        typeof performance !== "undefined" ? performance.now() : 0;

      if (!delay) {
        for (let k = 0; k < mins; k++) {
          tickSimulation(sim, nowMs());
        }
        syncUi();
        done?.();
        return;
      }

      let k = 0;
      const step = () => {
        if (k >= mins) {
          syncUi();
          done?.();
          return;
        }
        tickSimulation(sim, nowMs());
        k += 1;
        syncUi();
        const tid = window.setTimeout(step, delay);
        storyTimersRef.current.timeouts.push(tid);
      };
      step();
    },
    [getSim, syncUi]
  );

  const goStoryStep = useCallback(
    (stepIdx: number) => {
      clearStoryTimers();
      setActiveNav("dashboard");
      setOperatorMenuOpen(false);

      if (stepIdx >= STORY_STEPS.length) {
        exitStory();
        return;
      }

      const nowMs = typeof performance !== "undefined" ? performance.now() : 0;
      let sim = getSim();

      if (stepIdx === 0) {
        sim = createInitialState();
        simRef.current = sim;
        while (sim.t < 630) {
          tickSimulation(sim, nowMs);
        }
        sim.speed = 0;
        setControlMode(sim, "auto", nowMs);
        sim.floor = 0;
        sim.selId = "2.03";
        setActiveTab("room");
        window.requestAnimationFrame(() => {
          buildingRef.current?.goHome();
        });
      } else if (stepIdx === 1) {
        const r = findRoom(sim, "2.03");
        if (r) {
          sim.selId = r.id;
          if (sim.floor !== 0 && r.floor !== sim.floor) {
            sim.floor = r.floor;
          }
          buildingRef.current?.focusRoom(r.id);
          setActiveTab("room");
          r.force = Math.max(r.occ, 25);
          let n = r.force;
          const iv = window.setInterval(() => {
            n = Math.max(0, n - 4);
            r.force = n;
            stepRoom(
              sim,
              r,
              sim.t,
              true,
              typeof performance !== "undefined" ? performance.now() : 0
            );
            syncUi();
            if (!n) {
              window.clearInterval(iv);
            }
          }, 350);
          storyTimersRef.current.intervals.push(iv);
        }
      } else if (stepIdx === 2) {
        const r = findRoom(sim, "2.03");
        if (r) r.force = 0;
        sim.speed = 0;
        runFast(14, 70);
      } else if (stepIdx === 3) {
        runFast(3, 220, () => {
          setActiveTab("pipe");
        });
      } else if (stepIdx === 4) {
        setActiveTab("room");
        setFlashSeq((s) => s + 1);
        sim.speed = 5;
      } else if (stepIdx === 5) {
        sim.speed = 0;
        setControlMode(sim, "confirm", nowMs);
        const r = findRoom(sim, "3.02");
        if (r) {
          r.force = 0;
          r.manualUntil = null;
          if (!r.ac) {
            r.ac = true;
            r.sp = 24;
          }
          r.emptySince = sim.t - sim.graceMinutes;
          stepRoom(sim, r, sim.t, true, nowMs);
          sim.selId = r.id;
          if (sim.floor !== 0 && r.floor !== sim.floor) {
            sim.floor = r.floor;
          }
          buildingRef.current?.focusRoom(r.id);
        }
        setActiveTab("alerts");
      } else if (stepIdx === 6) {
        const r = findRoom(sim, "3.02");
        if (r?.pendingAlert) {
          operatorAct(sim, r.pendingAlert, "off", nowMs);
        }
        setArFloor(3);
        setArOpen(true);
      } else if (stepIdx === 7) {
        setArOpen(false);
        sim.rooms.forEach((r) => {
          r.force = null;
        });
        setControlMode(sim, "auto", nowMs);
        runFast(Math.max(0, 1020 - sim.t), 0, () => {
          setActiveTab("report");
          sim.selId = "2.03";
          buildingRef.current?.goHome();
          syncUi();
        });
      }

      sim.story = stepIdx;
      syncUi();
    },
    [clearStoryTimers, exitStory, getSim, runFast, syncUi]
  );

  // Main simulation loop
  useEffect(() => {
    if (!simRef.current) {
      simRef.current = createInitialState();
    }
    let last = performance.now();
    let lastPanel = 0;
    let lastFlowHot: PipelineLayer | null = null;
    let rafId = 0;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const sim = simRef.current;
      if (!sim) return;

      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;

      let ticked = false;
      if (sim.speed > 0) {
        sim.acc += dt * sim.speed;
        while (sim.acc >= 1) {
          sim.acc -= 1;
          tickSimulation(sim, now);
          ticked = true;
        }
      }

      const activeFlowHot = now < sim.flowHotUntil ? sim.flowHot : null;
      const flowChanged = activeFlowHot !== lastFlowHot;

      if ((now - lastPanel > 250 && (ticked || sim.speed > 0)) || flowChanged) {
        lastPanel = now;
        lastFlowHot = activeFlowHot;
        setSnapshot(buildSnapshot(sim, now));
      }
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      clearStoryTimers();
    };
  }, [clearStoryTimers]);

  // Close operator dropdown on outside click
  useEffect(() => {
    if (!operatorMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        operatorMenuRef.current &&
        !operatorMenuRef.current.contains(e.target as Node)
      ) {
        setOperatorMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [operatorMenuOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (!sim) return;

      if (e.key === "Escape") {
        setArOpen(false);
        setAboutOpen(false);
        setOperatorMenuOpen(false);
        if (sim.story >= 0) {
          exitStory();
        }
        return;
      }

      const targetTag =
        e.target instanceof HTMLElement ? e.target.tagName : "";
      if (
        (e.key === "ArrowRight" || e.key === " ") &&
        sim.story >= 0 &&
        !/INPUT|SELECT|TEXTAREA/.test(targetTag)
      ) {
        e.preventDefault();
        goStoryStep(sim.story + 1);
        return;
      }

      if (
        (e.key === "p" || e.key === "P") &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !/INPUT|SELECT|TEXTAREA/.test(targetTag)
      ) {
        sim.speed = sim.speed ? 0 : 1;
        syncUi();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [exitStory, goStoryStep, syncUi]);

  const selectedRoom =
    snapshot.rooms.find((r) => r.id === snapshot.selId) ?? null;
  const pendingCount = snapshot.alerts.filter(
    (a) => a.state === "pending"
  ).length;
  const activeStory =
    snapshot.story >= 0 ? STORY_STEPS[snapshot.story] : null;

  const navItems: Array<{
    key: NavPageKey;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      key: "dashboard",
      label: "Dashboard",
      icon: (
        <svg viewBox="0 0 20 20" className="h-4.5 w-4.5" fill="currentColor">
          <rect x="2.5" y="2.5" width="6.2" height="6.2" rx="1.4" />
          <rect x="11.3" y="2.5" width="6.2" height="6.2" rx="1.4" />
          <rect x="2.5" y="11.3" width="6.2" height="6.2" rx="1.4" />
          <rect x="11.3" y="11.3" width="6.2" height="6.2" rx="1.4" />
        </svg>
      ),
    },
    {
      key: "monitoring",
      label: "Monitoring",
      icon: (
        <svg
          viewBox="0 0 20 20"
          className="h-4.5 w-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <path d="M3 16.5h14" strokeLinecap="round" />
          <path d="M5.5 14V9.5M10 14V6M14.5 14V8" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      key: "camera",
      label: "Camera",
      icon: (
        <svg
          viewBox="0 0 20 20"
          className="h-4.5 w-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <rect x="2.5" y="5" width="11" height="10" rx="2" />
          <circle cx="8" cy="10" r="2.1" />
          <path
            d="M13.5 8.5l4-2.2v7.4l-4-2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      key: "settings",
      label: "Settings",
      icon: (
        <svg
          viewBox="0 0 20 20"
          className="h-4.5 w-4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <circle cx="10" cy="10" r="2.6" />
          <path
            d="M10 2.7v1.8M10 15.5v1.8M2.7 10h1.8M15.5 10h1.8M4.8 4.8l1.3 1.3M13.9 13.9l1.3 1.3M15.2 4.8l-1.3 1.3M6.1 13.9l-1.3 1.3"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] p-3 lg:p-4">
      <div className="mx-auto flex max-w-[1680px] flex-col gap-4 lg:flex-row">
        {/* Left Floating Sidebar Card (matching reference design) */}
        <aside className="card-surface w-full shrink-0 self-start p-4 lg:w-[205px]">
          <div className="py-2 text-center">
            <div className="text-[23px] leading-none font-extrabold tracking-tight text-[#1E56C5]">
              VIANA
            </div>
            <div className="mt-1 text-[13px] font-medium text-[#5A78A8]">
              EnergyTwin
            </div>
          </div>

          <nav
            className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1"
            aria-label="Menu Utama"
          >
            {navItems.map((item) => {
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveNav(item.key)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] transition ${
                    active
                      ? "bg-[#E8F1FF] font-bold text-[#1D63DC]"
                      : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span
                    className={active ? "text-[#1D63DC]" : "text-slate-500"}
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col gap-3.5">
          {/* Top White Header Bar (matching reference design) */}
          <header className="card-surface flex flex-wrap items-center justify-between gap-3 px-5 py-2.5">
            <div className="flex flex-wrap items-center gap-3.5">
              <div className="flex items-center gap-2.5">
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 text-[#1D63DC]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path
                    d="M12 7.2V12l3 2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="num text-[22px] font-extrabold tracking-tight text-[#1E4B9B]">
                  {fmtT(snapshot.t)}
                </span>
              </div>

              <span className="hidden h-5 w-px bg-slate-200 sm:inline-block" />

              <span className="text-[13.5px] font-semibold text-[#2E5AAC]">
                {SIM_DATE_LABEL}
              </span>

              {/* Subtle inline simulation speed & pitch controls */}
              <div
                className="hidden items-center rounded-full border border-slate-200/80 bg-slate-100/80 p-0.5 md:inline-flex"
                role="group"
                aria-label="Kecepatan simulasi"
              >
                {SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.speed}
                    type="button"
                    title={opt.title}
                    onClick={() => handleSetSpeed(opt.speed)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      snapshot.speed === opt.speed
                        ? "bg-white text-[#1D63DC] shadow-2xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => goStoryStep(0)}
                className="hidden rounded-full border border-blue-200 bg-blue-50/90 px-3 py-1 text-[11.5px] font-bold text-[#1D63DC] hover:bg-blue-100 lg:inline-flex"
              >
                Demo pitch
              </button>
            </div>

            <div className="flex items-center gap-3">
              {/* Notification Bell */}
              <button
                type="button"
                title={
                  pendingCount
                    ? `${pendingCount} peringatan menunggu konfirmasi operator`
                    : "Lihat daftar peringatan"
                }
                onClick={() => {
                  setActiveNav("dashboard");
                  setActiveTab("alerts");
                }}
                className="relative rounded-xl p-2 text-slate-700 transition hover:bg-slate-100"
                aria-label="Notifikasi peringatan"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                >
                  <path
                    d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M13.73 21a2 2 0 0 1-3.46 0"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {pendingCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-red-500 ring-2 ring-white" />
                )}
              </button>

              <span className="h-5 w-px bg-slate-200" />

              {/* Operator Profile & Control Mode Dropdown */}
              <div ref={operatorMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setOperatorMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[13.5px] font-bold text-[#1D63DC] transition hover:bg-blue-50"
                  aria-expanded={operatorMenuOpen}
                >
                  <span>Operator</span>
                  <svg
                    viewBox="0 0 16 16"
                    className={`h-3.5 w-3.5 transition-transform ${
                      operatorMenuOpen ? "rotate-180" : ""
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
                </button>

                {operatorMenuOpen && (
                  <div className="absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl">
                    <div className="border-b border-slate-100 pb-2.5">
                      <b className="block text-xs font-bold text-slate-900">
                        Operator ruang kontrol
                      </b>
                      <span className="text-[11px] text-slate-500">
                        Gedung Kuliah A · data simulasi
                      </span>
                    </div>

                    <div className="my-2.5 space-y-1.5">
                      <span className="block text-[11px] font-bold text-slate-500">
                        Mode Kendali AC
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSetMode("auto")}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                            snapshot.mode === "auto"
                              ? "border-[#1D63DC] bg-[#E8F1FF] text-[#1D63DC]"
                              : "border-slate-200 bg-slate-50 text-slate-700"
                          }`}
                        >
                          Otomatis
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetMode("confirm")}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                            snapshot.mode === "confirm"
                              ? "border-[#1D63DC] bg-[#E8F1FF] text-[#1D63DC]"
                              : "border-slate-200 bg-slate-50 text-slate-700"
                          }`}
                        >
                          Konfirmasi
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 border-t border-slate-100 pt-2 text-xs">
                      <button
                        type="button"
                        onClick={() => goStoryStep(0)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-semibold text-[#1D63DC] hover:bg-blue-50"
                      >
                        <span>Mulai demo pitch (8 langkah)</span>
                        <span>→</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOperatorMenuOpen(false);
                          setArOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>Mode AR (HP)</span>
                        <span>AR</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOperatorMenuOpen(false);
                          setAboutOpen(true);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>Tentang prototipe</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOperatorMenuOpen(false);
                          handleResetDay();
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <span>Ulang hari simulasi</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Active Page View */}
          {activeNav === "dashboard" && (
            <main className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_408px]">
              {/* Center Main Card: Visualisasi Gedung */}
              <section
                className="card-surface relative flex h-[560px] min-h-[540px] flex-col p-5 xl:h-[calc(100vh-98px)]"
                aria-label="Visualisasi Gedung 3D Digital Twin"
              >
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F1FF] text-[#1D63DC]">
                      <svg
                        viewBox="0 0 24 24"
                        className="h-6 w-6"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M12 3L2 8l10 5 10-5-10-5zm0 13.2L4.2 12.3 2 13.4l10 5 10-5-2.2-1.1L12 16.2zm0 4L4.2 16.3 2 17.4l10 5 10-5-2.2-1.1L12 20.2z" />
                      </svg>
                    </div>
                    <div>
                      <h1 className="text-[19px] leading-tight font-extrabold text-slate-900">
                        Visualisasi Gedung
                      </h1>
                      <p className="text-xs text-slate-500">
                        Gedung Kuliah A · 3 lantai, 18 ruangan (simulasi)
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { floor: 0, label: "Semua" },
                      { floor: 1, label: "Lt 1" },
                      { floor: 2, label: "Lt 2" },
                      { floor: 3, label: "Lt 3" },
                    ].map((opt) => {
                      const active = snapshot.floor === opt.floor;
                      return (
                        <button
                          key={opt.floor}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSetFloor(opt.floor)}
                          className={`rounded-full px-4 py-1.5 text-xs transition ${
                            active
                              ? "bg-[#1D63DC] font-bold text-white shadow-xs"
                              : "bg-slate-100/90 font-semibold text-slate-700 hover:bg-slate-200/80"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      title="Reset sudut kamera 3D"
                      onClick={() => handleSetFloor(0)}
                      className="ml-1 flex h-9 w-9 items-center justify-center rounded-xl border border-blue-100 bg-[#E8F1FF] text-[#1D63DC] transition hover:bg-blue-100"
                      aria-label="Reset kamera gedung"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        className="h-4.5 w-4.5"
                        fill="currentColor"
                      >
                        <path d="M6.5 4.5L7.6 3h4.8l1.1 1.5H16A2 2 0 0 1 18 6.5v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.5zm3.5 9a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z" />
                      </svg>
                    </button>
                  </div>
                </div>

                <div className="relative mt-2 min-h-0 flex-1 overflow-hidden rounded-xl">
                  <Building3D
                    ref={buildingRef}
                    getSim={getSim}
                    onSelectRoom={handleSelectRoom}
                  />

                  {/* Floating Legend Box */}
                  <div
                    className="pointer-events-none absolute top-2 left-1 z-10 space-y-1 rounded-2xl border border-slate-200/90 bg-slate-50/92 px-3.5 py-2.5 text-[11.5px] text-slate-700 shadow-xs backdrop-blur-xs"
                    aria-label="Arti warna status ruangan"
                  >
                    {LEGEND_ITEMS.map((item) => (
                      <div key={item.key} className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ background: item.color }}
                        />
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>

                  {!activeStory && (
                    <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg border border-slate-200/80 bg-white/85 px-2.5 py-1 text-[11px] text-slate-500">
                      Seret untuk memutar · scroll untuk zoom · klik ruangan
                      untuk detail
                    </div>
                  )}

                  {activeStory && (
                    <div
                      className="absolute inset-x-3 bottom-3 z-20 mx-auto max-w-2xl rounded-2xl border border-blue-200 bg-white/97 p-4 shadow-xl backdrop-blur-xs"
                      role="dialog"
                      aria-live="polite"
                      aria-label="Demo pitch VIANA EnergyTwin"
                    >
                      <h3 className="text-sm font-extrabold text-slate-900">
                        {activeStory.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {activeStory.text}
                      </p>
                      <div className="mt-3 flex items-center gap-2.5">
                        <span className="num text-xs font-bold text-[#1D63DC]">
                          {snapshot.story + 1}/{STORY_STEPS.length}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-[#1D63DC] transition-all duration-300"
                            style={{
                              width: `${
                                ((snapshot.story + 1) / STORY_STEPS.length) *
                                100
                              }%`,
                            }}
                          />
                        </div>
                        {snapshot.story < STORY_STEPS.length - 1 && (
                          <button
                            type="button"
                            onClick={exitStory}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            Keluar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => goStoryStep(snapshot.story + 1)}
                          className="rounded-lg bg-[#1D63DC] px-3 py-1 text-xs font-bold text-white hover:bg-[#1854bd]"
                        >
                          {snapshot.story === STORY_STEPS.length - 1
                            ? "Selesai"
                            : "Lanjut →"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Right Column */}
              <div className="flex min-h-[540px] flex-col gap-3 xl:h-[calc(100vh-98px)]">
                <KpiPanel totals={snapshot.totals} flashSeq={flashSeq} />

                <div className="card-surface flex min-h-0 flex-1 flex-col overflow-hidden">
                  <div
                    className="flex border-b border-slate-200/80 px-3"
                    role="tablist"
                  >
                    {[
                      { key: "room" as const, label: "Ruangan" },
                      {
                        key: "alerts" as const,
                        label: "Peringatan",
                        badge: pendingCount,
                      },
                      { key: "pipe" as const, label: "Alur VIANA" },
                      { key: "report" as const, label: "Laporan" },
                    ].map((tab) => {
                      const selected = activeTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveTab(tab.key)}
                          className={`relative border-b-2 px-3 py-3 text-xs transition ${
                            selected
                              ? "border-[#1D63DC] font-bold text-[#1D63DC]"
                              : "border-transparent font-semibold text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {tab.label}
                          {tab.badge ? (
                            <span className="ml-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] leading-[17px] font-bold text-white">
                              {tab.badge}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="min-h-0 flex-1 overflow-y-auto p-4 custom-scroll"
                    role="tabpanel"
                  >
                    {activeTab === "room" && (
                      <RoomPane
                        rooms={snapshot.rooms}
                        selectedRoom={selectedRoom}
                        timeMinutes={snapshot.t}
                        onSelectRoom={(id) => handleSelectRoom(id, true)}
                        onToggleAc={handleToggleAc}
                        onChangeSetpoint={handleChangeSetpoint}
                        onRestoreAuto={handleRestoreAuto}
                      />
                    )}

                    {activeTab === "alerts" && (
                      <AlertsPane
                        alerts={snapshot.alerts}
                        onOperatorAct={handleOperatorAct}
                        onSeeRoom={(id) => handleSelectRoom(id, true)}
                      />
                    )}

                    {activeTab === "pipe" && (
                      <PipelinePane
                        log={snapshot.log}
                        flowHot={snapshot.flowHot}
                      />
                    )}

                    {activeTab === "report" && (
                      <ReportPane
                        hourly={snapshot.hourly}
                        rooms={snapshot.rooms}
                        timeMinutes={snapshot.t}
                        totals={snapshot.totals}
                        onExportCsv={handleExportCsv}
                        onResetDay={handleResetDay}
                      />
                    )}
                  </div>
                </div>
              </div>
            </main>
          )}

          {activeNav === "monitoring" && (
            <MonitoringView
              rooms={snapshot.rooms}
              hourly={snapshot.hourly}
              totals={snapshot.totals}
              timeMinutes={snapshot.t}
              onSelectRoomAndGoDashboard={(id) => handleSelectRoom(id, true)}
              onToggleAc={handleToggleAc}
              onExportCsv={handleExportCsv}
            />
          )}

          {activeNav === "camera" && (
            <CameraGridView
              rooms={snapshot.rooms}
              timeMinutes={snapshot.t}
              onInspectRoom={(id) => handleSelectRoom(id, true)}
              onOpenAr={() => setArOpen(true)}
            />
          )}

          {activeNav === "settings" && (
            <SettingsView
              speed={snapshot.speed}
              mode={snapshot.mode}
              graceMinutes={snapshot.graceMinutes}
              ecoSetpoint={snapshot.ecoSetpoint}
              onSetSpeed={handleSetSpeed}
              onSetMode={handleSetMode}
              onSetGraceMinutes={handleSetGraceMinutes}
              onSetEcoSetpoint={handleSetEcoSetpoint}
              onStartStory={() => goStoryStep(0)}
              onResetDay={handleResetDay}
              onOpenAbout={() => setAboutOpen(true)}
            />
          )}
        </div>
      </div>

      <ArModal
        open={arOpen}
        arFloor={arFloor}
        timeMinutes={snapshot.t}
        rooms={snapshot.rooms}
        onChangeFloor={setArFloor}
        onClose={() => setArOpen(false)}
      />

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
