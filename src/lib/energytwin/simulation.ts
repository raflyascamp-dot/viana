import {
  DAY_END,
  DAY_START,
  DEFAULT_ECO_SP,
  DEFAULT_SEED,
  ECO_STEP,
  EF,
  GRACE,
  P_AC,
  ROOM_DEF,
  SLOTS,
  TARIF,
} from "./constants";
import { fmtT, rng } from "./format";
import type {
  AlertItem,
  ControlMode,
  HourlyStat,
  PipelineLayer,
  RoomSession,
  RoomState,
  RoomStatusKey,
  SimState,
  TotalsSummary,
} from "./types";

export function buildDay(seed: number): RoomState[] {
  const rand = rng(seed);
  return ROOM_DEF.map((def) => {
    const floor = Number(def.id[0]);
    const idx = Number(def.id.slice(2)) - 1;
    const sessions: RoomSession[] = [];

    if (def.kind === "kuliah") {
      SLOTS.forEach(([a, b]) => {
        if (rand() < 0.75) {
          const n = Math.round(def.cap * (0.45 + rand() * 0.45));
          const early = rand() < 0.45 ? Math.round(15 + rand() * 35) : 0;
          sessions.push({ a, b, end: b - early, n });
        }
      });
    } else if (def.kind === "kantor") {
      const n = Math.max(2, Math.round(def.cap * (0.4 + rand() * 0.4)));
      sessions.push({
        a: 420,
        b: 720,
        end: 720 - Math.round(rand() * 20),
        n,
      });
      sessions.push({
        a: 780,
        b: 960,
        end: 960 - Math.round(rand() * 60),
        n: Math.max(1, Math.round(n * 0.8)),
      });
    } else {
      const k = 1 + (rand() < 0.65 ? 1 : 0);
      for (let j = 0; j < k; j++) {
        const a = 450 + Math.round(rand() * 6) * 60 + j * 120;
        const dur = 60 + Math.round(rand() * 2) * 30;
        const early = rand() < 0.5 ? Math.round(rand() * 25) : 0;
        sessions.push({
          a,
          b: a + dur,
          end: a + dur - early,
          n: Math.round(def.cap * (0.4 + rand() * 0.5)),
        });
      }
    }

    sessions.sort((x, y) => x.a - y.a);
    const first = sessions.length ? Math.max(DAY_START, sessions[0].a - 10) : null;
    const last = sessions.length ? Math.max(...sessions.map((s) => s.b)) : null;
    const forget = rand() < 0.35;
    const baseOff =
      last == null ? null : forget ? DAY_END : Math.min(DAY_END, last + 30);

    return {
      ...def,
      floor,
      idx,
      sessions,
      baseOn: first,
      baseOff,
      occ: 0,
      ac: false,
      sp: 24,
      temp: 28.5,
      kw: 0,
      emptySince: null,
      manualUntil: null,
      force: null,
      kwh: 0,
      base: 0,
      offs: 0,
      pendingAlert: null,
      statusKey: "off",
      lastLogged: -1,
    };
  });
}

export function occAt(room: RoomState, t: number): number {
  if (room.force != null) return room.force;
  for (const s of room.sessions) {
    if (t < s.a || t >= s.end) continue;
    const h =
      Math.sin((t + room.idx * 13 + room.floor * 7) * 12.9898) * 43758.5453;
    const noise = h - Math.floor(h) - 0.5;
    if (t < s.a + 8) return Math.max(1, Math.round((s.n * (t - s.a + 1)) / 8));
    if (t >= s.end - 5) return Math.max(0, Math.round((s.n * (s.end - t)) / 6));
    return Math.max(1, Math.round(s.n + noise * Math.max(2, s.n * 0.12)));
  }
  return 0;
}

export function powerOf(room: RoomState): number {
  if (!room.ac) return 0;
  const loadFactor = 1 + Math.min(0.18, (room.occ / Math.max(1, room.cap)) * 0.2);
  const ecoFactor = Math.max(0.5, 1 - ECO_STEP * (room.sp - 24));
  return P_AC * room.nAC * ecoFactor * loadFactor;
}

export function statusOf(
  room: RoomState,
  t: number,
  graceMinutes = GRACE
): RoomStatusKey {
  if (!room.ac) return "off";
  if (room.occ > 0) return room.sp >= 25 ? "eco" : "ok";
  return t - (room.emptySince ?? t) >= graceMinutes ? "waste" : "wait";
}

export function findRoom(state: SimState, id: string | null): RoomState | null {
  if (!id) return null;
  return state.rooms.find((r) => r.id === id) ?? null;
}

export function pushLog(
  state: SimState,
  kind: PipelineLayer,
  room: string,
  msg: string,
  nowMs = 0
): void {
  state.log.unshift({
    id: ++state.logSeq,
    t: state.t,
    kind,
    room,
    msg,
  });
  if (state.log.length > 160) state.log.length = 160;
  state.flowHot = kind;
  if (nowMs > 0) {
    state.flowHotUntil = nowMs + 900;
  }
}

export function sendCmd(
  state: SimState,
  room: RoomState,
  cmd: string,
  reason: string,
  nowMs = 0
): void {
  pushLog(
    state,
    "A",
    room.id,
    `ORION mqtt → viana/gedung-a/${room.id}/ir-blaster {"cmd":"${cmd}"} · ${reason}`,
    nowMs
  );
}

export function setAC(
  state: SimState,
  room: RoomState,
  on: boolean,
  reason: string,
  byRule = false,
  nowMs = 0
): void {
  if (room.ac === on) return;
  room.ac = on;
  sendCmd(state, room, on ? "ON" : "OFF", reason, nowMs);
  if (!on && byRule) room.offs += 1;
}

export function setSP(
  state: SimState,
  room: RoomState,
  sp: number,
  reason: string,
  nowMs = 0
): void {
  if (room.sp === sp) return;
  room.sp = sp;
  sendCmd(state, room, `SET ${sp}C`, reason, nowMs);
}

export function raiseAlert(
  state: SimState,
  room: RoomState,
  kind: "pending" | "info",
  msg: string
): AlertItem {
  const alert: AlertItem = {
    id: ++state.alertSeq,
    room: room.id,
    t: state.t,
    kind,
    msg,
    state: kind === "pending" ? "pending" : "done",
  };
  state.alerts.unshift(alert);
  if (state.alerts.length > 60) state.alerts.length = 60;
  if (kind === "pending") room.pendingAlert = alert.id;
  return alert;
}

export function resolveAlert(
  state: SimState,
  id: number,
  note: string
): void {
  const alert = state.alerts.find((x) => x.id === id);
  if (!alert) return;
  alert.state = "done";
  alert.note = note;
  const room = state.rooms.find((x) => x.id === alert.room);
  if (room && room.pendingAlert === id) room.pendingAlert = null;
}

export function operatorAct(
  state: SimState,
  id: number,
  action: "off" | "hold",
  nowMs = 0
): void {
  const alert = state.alerts.find((x) => x.id === id);
  if (!alert) return;
  const room = state.rooms.find((x) => x.id === alert.room);
  if (!room) return;

  if (action === "off") {
    pushLog(state, "U", room.id, "operator menyetujui: matikan AC", nowMs);
    setAC(state, room, false, "disetujui operator", true, nowMs);
    resolveAlert(state, id, `Dimatikan oleh operator pukul ${fmtT(state.t)}`);
  } else {
    room.manualUntil = state.t + 30;
    pushLog(state, "U", room.id, "operator menunda 30 menit", nowMs);
    resolveAlert(state, id, "Ditunda 30 menit oleh operator");
  }
  room.kw = powerOf(room);
  room.statusKey = statusOf(room, state.t, state.graceMinutes);
}

export function stepRoom(
  state: SimState,
  room: RoomState,
  t: number,
  init = false,
  nowMs = 0
): void {
  const prev = room.occ;
  room.occ = occAt(room, t);
  if (
    room.occ !== prev &&
    (room.occ === 0 || prev === 0 || Math.abs(room.occ - prev) >= 3)
  ) {
    pushLog(
      state,
      "S",
      room.id,
      `cam-${room.id} rtsp · ${room.occ} orang (sebelumnya ${prev})`,
      nowMs
    );
  }

  const baseOn = room.baseOn != null && t >= room.baseOn && t < room.baseOff!;
  const h = Math.floor(t / 60);

  const manual = room.manualUntil != null && t < room.manualUntil;
  if (room.occ > 0) {
    room.emptySince = null;
    if (room.pendingAlert) {
      resolveAlert(
        state,
        room.pendingAlert,
        "Batal otomatis: penghuni kembali terdeteksi"
      );
    }
    if (!room.ac && !manual) {
      pushLog(
        state,
        "U",
        room.id,
        `rule: ${room.occ} orang → nyalakan AC`,
        nowMs
      );
      setAC(state, room, true, "penghuni terdeteksi", false, nowMs);
    }
    const want = room.occ / room.cap < 0.3 ? state.ecoSetpoint : 24;
    if (room.ac && !manual && room.sp !== want) {
      pushLog(
        state,
        "U",
        room.id,
        `rule: okupansi ${Math.round((room.occ / room.cap) * 100)}% → ${want} °C`,
        nowMs
      );
      setSP(state, room, want, "sesuai okupansi", nowMs);
    }
  } else {
    if (room.emptySince == null) room.emptySince = t;
    const emptyFor = t - room.emptySince;
    if (
      room.ac &&
      !manual &&
      emptyFor >= state.graceMinutes &&
      !room.pendingAlert
    ) {
      if (state.mode === "auto") {
        pushLog(
          state,
          "U",
          room.id,
          `rule: kosong ${emptyFor} mnt (> ${state.graceMinutes}) → matikan AC`,
          nowMs
        );
        setAC(state, room, false, "ruang kosong > batas tunggu", true, nowMs);
        raiseAlert(
          state,
          room,
          "info",
          `AC R ${room.id} (${room.name}) dimatikan otomatis setelah kosong ${emptyFor} menit.`
        );
      } else {
        pushLog(
          state,
          "U",
          room.id,
          `rule: kosong ${emptyFor} mnt → minta konfirmasi operator`,
          nowMs
        );
        raiseAlert(
          state,
          room,
          "pending",
          `R ${room.id} ${room.name} kosong ${emptyFor} menit, AC masih menyala.`
        );
      }
    }
  }

  room.kw = powerOf(room);

  if (!init) {
    // Baseline tanpa sistem: AC nyala terus pada beban standar 22-23C (~1.12x P_AC) sejak sesi pertama
    const pb = baseOn ? P_AC * room.nAC * 1.12 : 0;
    const pa = room.kw;
    room.base += pb / 60;
    room.kwh += pa / 60;
    if (state.hourly[h]) {
      state.hourly[h].base += pb / 60;
      state.hourly[h].act += pa / 60;
    }
  }

  const target = room.ac
    ? room.sp + Math.min(1.8, (room.occ / room.cap) * 2.0)
    : 29.5 + Math.min(1.5, (room.occ / room.cap) * 2);
  room.temp = init ? (room.ac ? room.sp : 28.5) : room.temp + (target - room.temp) * 0.08;
  room.statusKey = statusOf(room, t, state.graceMinutes);
}

export function tickSimulation(state: SimState, nowMs = 0): boolean {
  if (state.t >= DAY_END) {
    state.speed = 0;
    return false;
  }
  state.t += 1;
  state.rooms.forEach((room) => stepRoom(state, room, state.t, false, nowMs));
  return true;
}

export function createInitialState(): SimState {
  const hourly: Record<number, HourlyStat> = {};
  for (let h = 7; h < 18; h++) {
    hourly[h] = { base: 0, act: 0 };
  }
  const state: SimState = {
    t: DAY_START,
    speed: 1,
    mode: "auto",
    graceMinutes: GRACE,
    ecoSetpoint: DEFAULT_ECO_SP,
    rooms: buildDay(DEFAULT_SEED),
    selId: "2.03",
    floor: 0,
    alerts: [],
    log: [],
    hourly,
    story: -1,
    acc: 0,
    alertSeq: 0,
    logSeq: 0,
    flowHot: null,
    flowHotUntil: 0,
  };
  state.rooms.forEach((room) => stepRoom(state, room, state.t, true, 0));
  // Advance 8 simulated minutes (to 07:08, matching reference design!) so initial KPIs & chart are non-zero immediately
  for (let i = 0; i < 8; i++) {
    tickSimulation(state, 0);
  }
  return state;
}

export function computeTotals(state: SimState): TotalsSummary {
  let base = 0;
  let act = 0;
  let waste = 0;
  let waitCount = 0;
  let totalKw = 0;
  let activeAcRooms = 0;

  state.rooms.forEach((r) => {
    base += r.base;
    act += r.kwh;
    totalKw += r.kw;
    if (r.ac) activeAcRooms += 1;
    if (r.statusKey === "waste") waste += 1;
    if (r.statusKey === "wait") waitCount += 1;
  });

  const saved = Math.max(0, base - act);
  return {
    base,
    act,
    saved,
    rp: saved * TARIF,
    co2: saved * EF,
    pct: base > 0 ? (saved / base) * 100 : 0,
    waste,
    waitCount,
    totalKw,
    activeAcRooms,
  };
}

export function setControlMode(
  state: SimState,
  mode: ControlMode,
  nowMs = 0
): void {
  state.mode = mode;
  pushLog(
    state,
    "U",
    "-",
    `mode kendali diubah: ${mode === "auto" ? "otomatis" : "konfirmasi operator"}`,
    nowMs
  );
}

export function getRoomScheduleShort(room: RoomState, t: number): string {
  const sessNow = room.sessions.find((s) => t >= s.a && t < s.b);
  if (sessNow) return `${fmtT(sessNow.a)} – ${fmtT(sessNow.b)}`;
  const nextSess = room.sessions.find((s) => s.a > t);
  if (nextSess) return `Berikutnya ${fmtT(nextSess.a)}`;
  return "Selesai hari ini";
}

export function getRoomScheduleText(room: RoomState, t: number): string {
  const sessNow = room.sessions.find((s) => t >= s.a && t < s.b);
  if (sessNow) return `Jadwal ${fmtT(sessNow.a)}–${fmtT(sessNow.b)}`;
  const nextSess = room.sessions.find((s) => s.a > t);
  if (nextSess) return `Jadwal berikutnya ${fmtT(nextSess.a)}`;
  return "Tidak ada jadwal lagi hari ini";
}

export function getRoomStatusText(room: RoomState, t: number): string {
  if (room.occ === 0 && room.emptySince != null) {
    return `${fmtT(room.emptySince)} (${t - room.emptySince} mnt)`;
  }
  return room.ac ? `Menyala ${room.sp} °C` : "Mati";
}

export function buildReportCsv(state: SimState): string {
  const rows: Array<Array<string | number>> = [
    [
      "Ruang",
      "Nama",
      "Lantai",
      "Unit AC",
      "Daya Saat Ini (kW)",
      "kWh Tanpa Sistem (Baseline)",
      "kWh VIANA EnergyTwin",
      "kWh Dihemat",
      "Rupiah Dihemat (B-2 Rp1.444,70/kWh)",
      "Emisi Dihindari (kg CO2 @ 0,88)",
      "AC Dimatikan Otomatis",
    ],
  ];

  state.rooms.forEach((r) => {
    const saved = Math.max(0, r.base - r.kwh);
    rows.push([
      r.id,
      r.name,
      r.floor,
      r.nAC,
      r.kw.toFixed(2),
      r.base.toFixed(2),
      r.kwh.toFixed(2),
      saved.toFixed(2),
      Math.round(saved * TARIF),
      (saved * EF).toFixed(2),
      r.offs,
    ]);
  });

  rows.push([]);
  rows.push(["Log Kejadian Sistem VIANA EnergyTwin"]);
  rows.push(["Waktu", "Subsistem", "Ruang", "Pesan"]);

  const layerMap: Record<PipelineLayer, string> = {
    S: "SENSE (VIANA Edge)",
    U: "UNDERSTAND (Rule Engine)",
    A: "ACT (ORION MQTT)",
  };
  [...state.log].reverse().forEach((l) => {
    rows.push([fmtT(l.t), layerMap[l.kind], l.room, l.msg]);
  });

  return (
    "\ufeff" +
    rows
      .map((row) =>
        row.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")
      )
      .join("\r\n")
  );
}
