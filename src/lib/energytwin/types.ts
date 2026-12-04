export type RoomStatusKey = "ok" | "eco" | "wait" | "waste" | "off";

export type RoomKind = "kuliah" | "kantor" | "rapat";

export type ControlMode = "auto" | "confirm";

export type PipelineLayer = "S" | "U" | "A";

export type TabKey = "room" | "alerts" | "pipe" | "report";

export type NavPageKey = "dashboard" | "monitoring" | "camera" | "settings";

export type SimulationSpeed = 0 | 1 | 5 | 20;

export interface RoomDefinition {
  id: string;
  name: string;
  cap: number;
  nAC: number;
  kind: RoomKind;
}

export interface RoomSession {
  a: number;
  b: number;
  end: number;
  n: number;
}

export interface RoomState {
  id: string;
  name: string;
  cap: number;
  nAC: number;
  kind: RoomKind;
  floor: number;
  idx: number;
  sessions: RoomSession[];
  baseOn: number | null;
  baseOff: number | null;
  occ: number;
  ac: boolean;
  sp: number;
  temp: number;
  kw: number;
  emptySince: number | null;
  manualUntil: number | null;
  force: number | null;
  kwh: number;
  base: number;
  offs: number;
  pendingAlert: number | null;
  statusKey: RoomStatusKey;
  lastLogged: number;
}

export interface AlertItem {
  id: number;
  room: string;
  t: number;
  kind: "pending" | "info";
  msg: string;
  state: "pending" | "done";
  note?: string;
}

export interface LogEntry {
  id: number;
  t: number;
  kind: PipelineLayer;
  room: string;
  msg: string;
}

export interface HourlyStat {
  base: number;
  act: number;
}

export interface TotalsSummary {
  base: number;
  act: number;
  saved: number;
  rp: number;
  co2: number;
  pct: number;
  waste: number;
  waitCount: number;
  totalKw: number;
  activeAcRooms: number;
}

export interface SimState {
  t: number;
  speed: SimulationSpeed;
  mode: ControlMode;
  graceMinutes: number;
  ecoSetpoint: number;
  rooms: RoomState[];
  selId: string | null;
  floor: number;
  alerts: AlertItem[];
  log: LogEntry[];
  hourly: Record<number, HourlyStat>;
  story: number;
  acc: number;
  alertSeq: number;
  logSeq: number;
  flowHot: PipelineLayer | null;
  flowHotUntil: number;
}

export interface StoryStepMeta {
  title: string;
  text: string;
}
