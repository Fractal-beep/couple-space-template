"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { AppTheme, clientConfig } from "@/config/client.config";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

type TabId = "home" | "weather" | "period" | "care" | "more" | "habits" | "todos" | "mood" | "anniversary" | "wishes" | "map";

type Todo = {
  id: string;
  title: string;
  completed: boolean;
  tag: "重要" | "紧急" | "普通";
};

// 单次经期记录（开始日 + 结束日）
type PeriodRecord = {
  id: string;
  startDate: string;   // YYYY-MM-DD
  endDate: string;     // YYYY-MM-DD (可能和startDate相同)
};

// 每日日志
type PeriodDayLog = {
  date: string;        // YYYY-MM-DD
  symptoms: string[];  // 腹痛/腰酸/头痛/乳房胀/恶心/疲劳
  mood: string;        // 情绪
  flow: string;        // 量：少/中/多
  note: string;
};

type PeriodState = {
  records: PeriodRecord[];   // 历史经期记录
  cycleDays: number;         // 平均周期（自动计算或手动）
  periodDays: number;        // 经期天数（默认5）
  dayLogs: PeriodDayLog[];   // 每日记录
};

type WeatherData = {
  city: string;
  icon: string;
  temp: number;
  condition: string;
  feelsLike: number;
  humidity: number;
  wind: string;
  forecast: Array<{ day: string; icon: string; low: number; high: number }>;
  updatedAt?: string;
  source: "定位天气" | "默认天气" | `${string}天气`;
  weatherCode?: number;
};

type HabitItem = {
  id: string;
  icon: string;
  title: string;
  hint: string;
  custom?: boolean;
};

// 心情记录
type MoodEntry = {
  date: string;       // YYYY-MM-DD
  emoji: string;
  label: string;
  note: string;
};

// 纪念日
type Anniversary = {
  id: string;
  title: string;
  date: string;       // YYYY-MM-DD
  icon: string;
  repeat: "once" | "yearly"; // 一次性 or 每年重复
};

// 小心愿
type Wish = {
  id: string;
  emoji: string;
  text: string;
  sent: boolean;
  sentAt?: string;
};

type LoveNote = {
  id: string;
  text: string;
  createdAt: string;
};

type DailyStatus = {
  date: string;
  body: "舒服" | "一般" | "不舒服";
  energy: "满格" | "普通" | "低电量";
  stress: "轻松" | "有点压力" | "压力很大";
  care: "陪我聊天" | "让我休息" | "给我惊喜" | "抱抱安慰" | "帮我分担";
  note: string;
};

type LocationPoint = {
  deviceId: string;
  label: string;
  latitude: number;
  longitude: number;
  updatedAt: string;
};

type SharedState = {
  todos: Todo[];
  habitItems: HabitItem[];
  habitsByDate: Record<string, Record<string, boolean>>;
  moodEntries: MoodEntry[];
  dailyStatuses: DailyStatus[];
  anniversaries: Anniversary[];
  wishes: Wish[];
  notes: LoveNote[];
};

type SyncStatus = "local" | "loading" | "ready" | "saving" | "error";

const THEME_OPTIONS: Array<{ id: AppTheme; label: string; icon: string }> = [
  { id: "kitty", label: "Kitty", icon: "🎀" },
  { id: "kuromi", label: "Kuromi", icon: "🖤" },
  { id: "korean", label: "韩系", icon: "🫧" },
  { id: "minimal", label: "极简", icon: "◇" },
];

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────

const tabs: Array<{ id: TabId; icon: string; label: string }> = [
  { id: "home",        icon: "🏠", label: "首页"   },
  { id: "weather",     icon: "⛅", label: "天气"   },
  { id: "period",      icon: "🗓️", label: "例假"   },
  { id: "care",        icon: "💗", label: "管家"   },
  { id: "more",        icon: "☰", label: "更多"   },
];

const MORE_TAB_IDS: TabId[] = ["habits", "todos", "mood", "anniversary", "wishes", "map"];

const MOOD_OPTIONS = [
  { emoji: "🥰", label: "甜蜜" },
  { emoji: "😊", label: "开心" },
  { emoji: "😌", label: "平静" },
  { emoji: "🥱", label: "疲惫" },
  { emoji: "😔", label: "低落" },
  { emoji: "😤", label: "烦躁" },
  { emoji: "🤒", label: "不舒服" },
  { emoji: "😴", label: "困倦" },
];

const DEFAULT_HABIT_ITEMS: HabitItem[] = clientConfig.defaults.habits;

const HABIT_ICON_OPTIONS = [
  "💧","🍎","😴","🧴","🏠","🧘","💊","🚶","📖","🏃","🎵","🥗",
  "🧹","🌿","🐱","☕","✍️","🎨","🛁","💤","🍵","🥤","🌅","🧃",
];

const ANNIVERSARY_ICON_OPTIONS = [
  "💗","🎀","🌸","💍","✈️","🎂","🎬","🍽️","🌹","🎁","💌","🏠",
  "🐱","🌙","⭐","🎵","🌈","🍰","🥂","📸","🛤️","🌺","💫","🎊",
];

const initialTodos: Todo[] = clientConfig.defaults.todos;

const DEFAULT_ANNIVERSARIES: Anniversary[] = clientConfig.defaults.anniversaries;

const DEFAULT_WISHES: Wish[] = clientConfig.defaults.wishes;

const DEFAULT_LOVE_START_DATE = clientConfig.anniversaryDate;
const DEFAULT_ROOM_CODE = clientConfig.sync.roomCode;
const SUPABASE_URL = clientConfig.sync.supabaseUrl;
const SUPABASE_KEY = clientConfig.sync.supabaseAnonKey;
const syncHeaders = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
};
const DEFAULT_WEATHER_COORDS = {
  latitude: clientConfig.weatherLocation.latitude,
  longitude: clientConfig.weatherLocation.longitude,
};
const PRESET_PERIOD: PeriodState = {
  records: [],
  cycleDays: 28,
  periodDays: 5,
  dayLogs: [],
};

const defaultWeather: WeatherData = {
  city: clientConfig.weatherLocation.city, icon: "📍", temp: 0, condition: "定位中",
  feelsLike: 0, humidity: 0, wind: "定位中",
  forecast: [
    { day: "今天", icon: "📍", low: 0, high: 0 },
    { day: "明天", icon: "📍", low: 0, high: 0 },
    { day: "后天", icon: "📍", low: 0, high: 0 },
  ],
  source: "定位天气", weatherCode: 3,
};



const SWEET_WORDS_FALLBACK = [
  "你笑起来的样子，是我今天最想看见的风景。",
  "每次想到你，嘴角就会不自觉上扬。",
  "有你在的日子，连普通的星期三都变得闪闪发光。",
  "我喜欢你，不需要任何特别的理由。",
  "你是我遇见过最温柔的那道光。",
  "希望今天的你，被这个世界温柔以待。",
  "想悄悄告诉你，我今天也很想你。",
  "你知道吗，你在我心里一直是最特别的那个。",
  "只要你在，哪里都是我最想待的地方。",
  "今天有没有好好照顾自己？你很重要。",
  "遇见你之后，我才知道原来心动是真实存在的感觉。",
  "你的存在本身，就已经很珍贵了。",
];

// ─────────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────────

function todayKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatDate(date?: Date | null) {
  if (!date) return "暂无数据";
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function formatDateFull(dateStr: string) {
  if (!dateStr) return "待设置";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "待设置";
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 11) return "早上好";
  if (h < 14) return "中午好";
  if (h < 18) return "下午好";
  return "晚上好";
}

function getLoveDays(startDate: string) {
  if (!startDate) return 0;
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 0;
  const today = new Date(); today.setHours(0,0,0,0);
  return Math.max(Math.floor((today.getTime() - start.getTime()) / 86400000) + 1, 0);
}

function getWeatherMeta(code: number) {
  if (code === 0) return { icon: "☀️", condition: "晴" };
  if (code === 1) return { icon: "🌤️", condition: "大部晴朗" };
  if (code === 2) return { icon: "⛅", condition: "多云" };
  if (code === 3) return { icon: "☁️", condition: "阴" };
  if (code === 45 || code === 48) return { icon: "🌫️", condition: "雾" };
  if ([51,53,55,56,57].includes(code)) return { icon: "🌦️", condition: "小雨" };
  if ([61,63,65,66,67,80,81,82].includes(code)) return { icon: "🌧️", condition: "雨" };
  if ([71,73,75,77,85,86].includes(code)) return { icon: "🌨️", condition: "雪" };
  if ([95,96,99].includes(code)) return { icon: "⛈️", condition: "雷雨" };
  return { icon: "☁️", condition: "阴" };
}

function getWeekday(dateText: string) {
  return new Intl.DateTimeFormat("zh-CN", { weekday: "short" }).format(new Date(`${dateText}T00:00:00`));
}

function getWindText(direction: number, speed: number) {
  const dirs = ["北风","东北风","东风","东南风","南风","西南风","西风","西北风"];
  const idx = Math.round(direction / 45) % 8;
  const scale = speed < 1 ? 0 : speed <= 5 ? 1 : speed <= 11 ? 2 : speed <= 19 ? 3
    : speed <= 28 ? 4 : speed <= 38 ? 5 : speed <= 49 ? 6 : 7;
  return `${dirs[idx]} ${scale}级`;
}

function parseWeather(data: {
  current?: { temperature_2m?: number; apparent_temperature?: number; relative_humidity_2m?: number; weather_code?: number; wind_speed_10m?: number; wind_direction_10m?: number; time?: string };
  daily?: { time?: string[]; weather_code?: number[]; temperature_2m_max?: number[]; temperature_2m_min?: number[] };
}, city: string, source: WeatherData["source"]): WeatherData {
  const c = data.current ?? {};
  const d = data.daily ?? {};
  const wc = c.weather_code ?? 3;
  const meta = getWeatherMeta(wc);
  return {
    city, icon: meta.icon,
    temp: Math.round(c.temperature_2m ?? defaultWeather.temp),
    condition: meta.condition,
    feelsLike: Math.round(c.apparent_temperature ?? defaultWeather.feelsLike),
    humidity: Math.round(c.relative_humidity_2m ?? defaultWeather.humidity),
    wind: getWindText(c.wind_direction_10m ?? 135, c.wind_speed_10m ?? 19),
    forecast: (d.time ?? []).slice(0,3).map((date, i) => {
      const m = getWeatherMeta(d.weather_code?.[i] ?? 3);
      return { day: getWeekday(date), icon: m.icon,
        low: Math.round(d.temperature_2m_min?.[i] ?? defaultWeather.forecast[i]?.low),
        high: Math.round(d.temperature_2m_max?.[i] ?? defaultWeather.forecast[i]?.high) };
    }),
    updatedAt: c.time?.replace("T", " "), source, weatherCode: wc,
  };
}

function getNextPeriod(period: PeriodState) {
  if (!period.records || period.records.length === 0) return null;
  const sorted = [...period.records].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const lastStart = sorted[sorted.length - 1].startDate;
  const last = new Date(`${lastStart}T00:00:00`);
  if (Number.isNaN(last.getTime())) return null;
  // Auto-calc cycle from history if >= 2 records
  let cycle = period.cycleDays;
  if (sorted.length >= 2) {
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const a = new Date(`${sorted[i-1].startDate}T00:00:00`);
      const b = new Date(`${sorted[i].startDate}T00:00:00`);
      gaps.push(Math.round((b.getTime() - a.getTime()) / 86400000));
    }
    cycle = Math.round(gaps.reduce((s, g) => s + g, 0) / gaps.length);
  }
  const today = new Date(); today.setHours(0,0,0,0);
  let next = addDays(last, cycle);
  while (next <= today) next = addDays(next, cycle);
  return { date: next, daysLeft: Math.ceil((next.getTime() - today.getTime()) / 86400000), cycle };
}

// Get current phase based on period records
function getCurrentPhase(period: PeriodState): { phase: string; color: string; day: number; detail: string } | null {
  if (!period.records || period.records.length === 0) return null;
  const sorted = [...period.records].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const last = sorted[sorted.length - 1];
  const today = new Date(); today.setHours(0,0,0,0);
  const startD = new Date(`${last.startDate}T00:00:00`);
  const endD = new Date(`${last.endDate}T00:00:00`);
  const daysSinceStart = Math.floor((today.getTime() - startD.getTime()) / 86400000);

  // Are we currently in period?
  if (today >= startD && today <= addDays(endD, 0)) {
    return { phase: "经期", color: "#ff7fa1", day: daysSinceStart + 1, detail: "注意保暖，多休息" };
  }

  // Compute cycle
  let cycle = period.cycleDays;
  if (sorted.length >= 2) {
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const a = new Date(`${sorted[i-1].startDate}T00:00:00`);
      const b = new Date(`${sorted[i].startDate}T00:00:00`);
      gaps.push(Math.round((b.getTime() - a.getTime()) / 86400000));
    }
    cycle = Math.round(gaps.reduce((s, g) => s + g, 0) / gaps.length);
  }

  if (daysSinceStart < 0) return null;
  const dayInCycle = daysSinceStart % cycle;
  const pDays = period.periodDays || 5;

  if (dayInCycle < pDays) return { phase: "经期", color: "#ff7fa1", day: dayInCycle + 1, detail: "注意保暖，多休息" };
  if (dayInCycle < 13) return { phase: "卵泡期", color: "#a78bfa", day: dayInCycle - pDays + 1, detail: "精力充沛，状态好" };
  if (dayInCycle < 16) return { phase: "排卵期", color: "#f97316", day: dayInCycle - 12, detail: "注意排卵期身体信号" };
  return { phase: "黄体期", color: "#0ea5e9", day: dayInCycle - 15, detail: "可能情绪波动，关注自己" };
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch { return fallback; }
}

function isAppTheme(value: string): value is AppTheme {
  return THEME_OPTIONS.some((theme) => theme.id === value);
}

function normalizeRoomCode(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "") || DEFAULT_ROOM_CODE;
}

function getDeviceId() {
  const key = "couple-final-template:device-id";
  const existing = localStorage.getItem(key);
  if (existing) return existing;
  const next = `device-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  localStorage.setItem(key, next);
  return next;
}

function getDistanceKm(a: LocationPoint, b: LocationPoint) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const earthKm = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthKm * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function formatDistance(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} 米`;
  if (km < 10) return `${km.toFixed(2)} 公里`;
  return `${km.toFixed(1)} 公里`;
}

function createSharedState(
  todos: Todo[],
  habitItems: HabitItem[],
  habitsByDate: Record<string, Record<string, boolean>>,
  moodEntries: MoodEntry[],
  dailyStatuses: DailyStatus[],
  anniversaries: Anniversary[],
  wishes: Wish[],
  notes: LoveNote[],
): SharedState {
  return { todos, habitItems, habitsByDate, moodEntries, dailyStatuses, anniversaries, wishes, notes };
}

function normalizeSharedState(data?: Partial<SharedState> | null): SharedState {
  return {
    todos: Array.isArray(data?.todos) ? data.todos : initialTodos,
    habitItems: Array.isArray(data?.habitItems) ? data.habitItems : DEFAULT_HABIT_ITEMS,
    habitsByDate: data?.habitsByDate && typeof data.habitsByDate === "object" ? data.habitsByDate : {},
    moodEntries: Array.isArray(data?.moodEntries) ? data.moodEntries : [],
    dailyStatuses: Array.isArray(data?.dailyStatuses) ? data.dailyStatuses : [],
    anniversaries: Array.isArray(data?.anniversaries) ? data.anniversaries : DEFAULT_ANNIVERSARIES,
    wishes: Array.isArray(data?.wishes) ? data.wishes : DEFAULT_WISHES,
    notes: Array.isArray(data?.notes) ? data.notes : [],
  };
}

async function fetchSharedState(roomCode: string): Promise<{ state: SharedState | null; updatedAt: string | null }> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/couple_sync?room_code=eq.${encodeURIComponent(roomCode)}&select=data,updated_at&limit=1`,
    { headers: { ...syncHeaders, "Content-Type": "application/json" } },
  );
  if (!res.ok) throw new Error("fetch shared state failed");
  const rows = await res.json();
  const row = rows?.[0];
  return row ? { state: normalizeSharedState(row.data), updatedAt: row.updated_at ?? null } : { state: null, updatedAt: null };
}

async function saveSharedState(roomCode: string, data: SharedState) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/couple_sync`, {
    method: "POST",
    headers: {
      ...syncHeaders,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify({
      room_code: roomCode,
      data,
      updated_at: new Date().toISOString(),
    }),
  });
  if (!res.ok) throw new Error("save shared state failed");
  const rows = await res.json();
  return rows?.[0]?.updated_at as string | undefined;
}

async function fetchCoupleLocations(roomCode: string): Promise<LocationPoint[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/couple_locations?room_code=eq.${encodeURIComponent(roomCode)}&select=device_id,label,latitude,longitude,updated_at&order=updated_at.desc&limit=10`,
    { headers: { ...syncHeaders, "Content-Type": "application/json" } },
  );
  if (!res.ok) throw new Error("fetch locations failed");
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    deviceId: String(row.device_id),
    label: String(row.label || "对方"),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    updatedAt: String(row.updated_at),
  })).filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
}

async function saveCoupleLocation(roomCode: string, point: LocationPoint) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/couple_locations`, {
    method: "POST",
    headers: {
      ...syncHeaders,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify({
      room_code: roomCode,
      device_id: point.deviceId,
      label: point.label,
      latitude: point.latitude,
      longitude: point.longitude,
      updated_at: point.updatedAt,
    }),
  });
  if (!res.ok) throw new Error("save location failed");
}

function getWeatherReminders(weather: WeatherData): Array<{ emoji: string; text: string }> {
  const out: Array<{ emoji: string; text: string }> = [];
  const code = weather.weatherCode ?? 3;
  const temp = weather.temp;
  if (temp >= 30) out.push({ emoji: "👗", text: "今天很热，穿轻薄透气的衣服，出门记得带扇子或者冷饮哦。" });
  else if (temp >= 22) out.push({ emoji: "👗", text: "天气舒适，长袖 T 恤或衬衫即可，可备一件薄外套。" });
  else if (temp >= 15) out.push({ emoji: "👗", text: "早晚有点凉，记得加一件外套，别冻着自己。" });
  else out.push({ emoji: "🧥", text: "今天气温偏低，穿厚一点，围巾和手套也可以准备上。" });
  if ([61,63,65,66,67,80,81,82].includes(code)) out.push({ emoji: "☂️", text: "今天有雨，出门记得带伞，路面湿滑注意安全。" });
  else if ([51,53,55].includes(code)) out.push({ emoji: "🌂", text: "今天有小雨，带把伞备着会更安心。" });
  else if ([71,73,75,77,85,86].includes(code)) out.push({ emoji: "❄️", text: "今天有雪，注意保暖，出行小心路滑。" });
  else if ([95,96,99].includes(code)) out.push({ emoji: "⛈️", text: "今天有雷雨，尽量减少外出，在家待着最安全。" });
  if ([0,1].includes(code)) out.push({ emoji: "🧴", text: "阳光好，记得涂防晒，出门戴顶帽子，保护好皮肤。" });
  if (weather.humidity >= 80) out.push({ emoji: "💧", text: "今天湿度较高，头发也容易毛躁，做好保湿护理。" });
  else if (weather.humidity <= 30) out.push({ emoji: "💦", text: "今天空气比较干燥，多喝水，保湿护肤也要跟上。" });
  if (weather.feelsLike - weather.temp >= 3) out.push({ emoji: "🌡️", text: `实际体感约 ${weather.feelsLike}°，比气温热一些，注意散热补水。` });
  else if (weather.temp - weather.feelsLike >= 3) out.push({ emoji: "🌡️", text: `风大体感约 ${weather.feelsLike}°，比气温冷，多穿一层更舒服。` });
  if ([0,1,2].includes(code) && temp >= 18 && temp <= 28) out.push({ emoji: "💗", text: "今天天气真的很好，很适合出去走走，顺便呼吸一下新鲜空气。" });
  if (out.length < 3) out.push({ emoji: "💗", text: "不管天气怎样，今天也要好好照顾自己。" });
  return out.slice(0, 4);
}

function buildCareAdvice({
  status,
  mood,
  phase,
  completedHabits,
  habitTotal,
  openTodos,
  wishes,
  notes,
}: {
  status?: DailyStatus;
  mood?: MoodEntry;
  phase: ReturnType<typeof getCurrentPhase>;
  completedHabits: number;
  habitTotal: number;
  openTodos: number;
  wishes: Wish[];
  notes: LoveNote[];
}) {
  const actions: string[] = [];
  const donts: string[] = [];
  const messageIdeas: string[] = [];

  if (!status && !mood) {
    actions.push("先温柔问一句她今天状态怎么样，不要急着给建议。");
    messageIdeas.push("宝宝今天感觉怎么样？我想认真听你说。");
  }

  if (phase?.phase === "经期") {
    actions.push(`她现在是经期第 ${phase.day} 天，优先让她暖和、舒服、少操心。`);
    actions.push("可以准备热水、暖宝宝，主动分担一点小事。");
    donts.push("不要催她运动、熬夜或吃冰的，也不要拿情绪开玩笑。");
    messageIdeas.push("今天你只负责好好休息，其他小事交给我。");
  } else if (phase?.phase === "黄体期") {
    actions.push("她可能更容易敏感或累，今天适合多一点耐心和肯定。");
    donts.push("少讲道理，先接住情绪，再慢慢聊事情。");
  } else if (phase?.phase === "排卵期") {
    actions.push("今天可以安排轻松的小约会或散步，保持开心和放松。");
  }

  if (mood) {
    if (["低落", "烦躁", "疲惫", "不舒服", "困倦"].includes(mood.label)) {
      actions.push(`她今天心情是“${mood.label}”，适合多陪伴、少追问。`);
      messageIdeas.push(`我看到你今天有点${mood.label}，我在，想说就慢慢说。`);
    } else {
      actions.push(`她今天心情是“${mood.label}”，可以顺着这个好状态制造一点甜。`);
    }
    if (mood.note) actions.push(`她写了：“${mood.note}”，这句话要认真回应。`);
  }

  if (status) {
    if (status.body === "不舒服") actions.push("她身体不太舒服，今天把照顾放在第一位。");
    if (status.energy === "低电量") actions.push("她能量偏低，晚上别安排复杂事情，让她早点休息。");
    if (status.stress === "压力很大") {
      actions.push("她压力很大，可以帮她拆一件最小的事，别只说加油。");
      donts.push("不要用“这有什么好烦的”这种话，会让她更委屈。");
    }
    actions.push(`她今天最想要的照顾是：${status.care}。`);
    if (status.note) actions.push(`今日状态备注：“${status.note}”。`);
  }

  if (habitTotal > 0 && completedHabits <= Math.floor(habitTotal / 3)) {
    actions.push("今天打卡完成不多，可以轻轻提醒喝水、休息，不要像检查作业。");
  }
  if (openTodos >= 3) actions.push(`还有 ${openTodos} 件待办，可以主动问她要不要帮忙分担一件。`);

  const pendingWish = wishes.find((w) => !w.sent);
  if (pendingWish) actions.push(`她有一个小心愿：${pendingWish.emoji} ${pendingWish.text}，能安排就悄悄安排。`);
  const latestNote = notes[0];
  if (latestNote) actions.push(`最新小纸条是：“${latestNote.text}”，记得回应。`);

  if (actions.length < 3) {
    actions.push("今天总体状态还可以，保持稳定陪伴就很好。");
    actions.push("可以发一句具体的关心，不要只发“多喝热水”。");
  }
  if (donts.length === 0) donts.push("不要敷衍回复，也不要把她的感受当成小题大做。");
  if (messageIdeas.length === 0) messageIdeas.push("今天也辛苦啦，我一直在你这边。");

  return {
    summary: phase ? `${phase.phase} · ${phase.detail}` : "暂无经期阶段，按今日状态照顾",
    actions: actions.slice(0, 6),
    donts: donts.slice(0, 3),
    messageIdeas: messageIdeas.slice(0, 3),
  };
}

// 计算纪念日距今天数（支持每年重复）
function getAnniversaryDaysLeft(dateStr: string, repeat: "once" | "yearly"): { daysLeft: number; yearsCount: number | null } {
  const today = new Date(); today.setHours(0,0,0,0);
  const origin = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(origin.getTime())) return { daysLeft: 0, yearsCount: null };
  if (repeat === "once") {
    const diff = Math.ceil((origin.getTime() - today.getTime()) / 86400000);
    return { daysLeft: diff, yearsCount: null };
  }
  // yearly: find next occurrence
  let next = new Date(today.getFullYear(), origin.getMonth(), origin.getDate());
  if (next < today) next = new Date(today.getFullYear() + 1, origin.getMonth(), origin.getDate());
  const daysLeft = Math.ceil((next.getTime() - today.getTime()) / 86400000);
  const yearsCount = next.getFullYear() - origin.getFullYear();
  return { daysLeft, yearsCount };
}

// ─────────────────────────────────────────────
// Shared UI
// ─────────────────────────────────────────────

function CatMark({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true"
      className={`pointer-events-none select-none text-[132px] leading-none text-pink-200/35 ${className}`}>
      ᓚᘏᗢ
    </div>
  );
}

function SectionCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`on-bg-card rounded-[24px] p-5 shadow-card ring-1 ring-pink-100/60 ${className}`}>
      {children}
    </section>
  );
}

function SyncRoomCard({ roomCode, status, message, onChangeRoom }: {
  roomCode: string;
  status: SyncStatus;
  message: string;
  onChangeRoom: (code: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(roomCode);
  const statusText =
    status === "ready" ? "已同步" :
    status === "saving" ? "同步中" :
    status === "loading" ? "连接中" :
    status === "error" ? "未连接" : "本机";

  useEffect(() => {
    if (!editing) setDraft(roomCode);
  }, [editing, roomCode]);

  function saveRoom(e: FormEvent) {
    e.preventDefault();
    onChangeRoom(draft);
    setEditing(false);
  }

  return (
    <section className="relative mb-4 rounded-[18px] bg-white/70 px-4 py-3 shadow-card ring-1 ring-pink-100/70 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-berry">💞 双人同步房间</p>
          <p className="mt-0.5 truncate text-xs font-semibold text-[#b78597]">{message}</p>
        </div>
        <button
          className={`flex-shrink-0 rounded-full px-3 py-1 text-xs font-bold ${status === "error" ? "bg-[#fff1bf] text-[#a27723]" : "bg-[#fff1f6] text-[#e66086]"}`}
          onClick={() => setEditing((v) => !v)}
          type="button"
        >
          {roomCode || "设置房间码"} · {statusText}
        </button>
      </div>
      {editing && (
        <form className="mt-3 flex gap-2" onSubmit={saveRoom}>
          <input
            className="min-w-0 flex-1 rounded-2xl border border-pink-100 bg-[#fff8fa] px-4 py-2 text-sm font-bold uppercase outline-none focus:border-[#ff7fa1]"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="输入你们的房间码"
          />
          <button className="rounded-2xl bg-[#ff7fa1] px-4 text-sm font-extrabold text-white" type="submit">
            保存
          </button>
        </form>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────
// Sweet word hook
// ─────────────────────────────────────────────

function useSweetWord() {
  const [word, setWord] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const cacheKey = `couple-final-template:sweet:${todayKey()}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) { setWord(cached); setLoading(false); return; }
    const text = SWEET_WORDS_FALLBACK[Math.floor(Math.random() * SWEET_WORDS_FALLBACK.length)];
    localStorage.setItem(cacheKey, text);
    setWord(text);
    setLoading(false);
    // TODO: If a customer needs AI-generated copy later, call a server route here.
  }, []);

  return { word, loading };
}

// ─────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [mounted, setMounted] = useState(false);
  const [roomCode, setRoomCode] = useState(DEFAULT_ROOM_CODE);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("local");
  const [syncMessage, setSyncMessage] = useState("本机保存");
  const [habits, setHabits] = useState<Record<string, boolean>>({});
  const [habitsByDate, setHabitsByDate] = useState<Record<string, Record<string, boolean>>>({});
  const [habitItems, setHabitItems] = useState<HabitItem[]>(DEFAULT_HABIT_ITEMS);
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [todoText, setTodoText] = useState("");
  const [todoTag, setTodoTag] = useState<Todo["tag"]>("普通");
  const [period, setPeriod] = useState<PeriodState>({ records: [], cycleDays: 28, periodDays: 5, dayLogs: [] });
  const [weatherData, setWeatherData] = useState<WeatherData>(defaultWeather);
  const [weatherStatus, setWeatherStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loveStartDate, setLoveStartDate] = useState(DEFAULT_LOVE_START_DATE);
  // 新增
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);
  const [dailyStatuses, setDailyStatuses] = useState<DailyStatus[]>([]);
  const [anniversaries, setAnniversaries] = useState<Anniversary[]>(DEFAULT_ANNIVERSARIES);
  const [wishes, setWishes] = useState<Wish[]>(DEFAULT_WISHES);
  const [notes, setNotes] = useState<LoveNote[]>([]);
  const [theme, setTheme] = useState<AppTheme>(clientConfig.theme);
  const [deviceId, setDeviceId] = useState("");
  const [myLocation, setMyLocation] = useState<LocationPoint | null>(null);
  const [partnerLocation, setPartnerLocation] = useState<LocationPoint | null>(null);
  const [sharedReady, setSharedReady] = useState(false);
  const applyingRemoteRef = useRef(false);
  const lastRemoteUpdatedAtRef = useRef<string | null>(null);

  const { word: sweetWord, loading: sweetLoading } = useSweetWord();

  const dayKey = useMemo(todayKey, []);
  const completedHabits = habitItems.filter((item) => habits[item.id]).length;
  const openTodos = todos.filter((t) => !t.completed).length;
  const nextPeriod = getNextPeriod(period);
  const loveDays = getLoveDays(loveStartDate);
  const todayMood = moodEntries.find((m) => m.date === dayKey);
  const todayStatus = dailyStatuses.find((s) => s.date === dayKey);
  const currentPhase = getCurrentPhase(period);
  const careAdvice = buildCareAdvice({
    status: todayStatus,
    mood: todayMood,
    phase: currentPhase,
    completedHabits,
    habitTotal: habitItems.length,
    openTodos,
    wishes,
    notes,
  });

  // Load
  useEffect(() => {
    const savedHabitsByDate = loadJson<Record<string, Record<string, boolean>>>("couple-final-template:habits-by-date", {});
    const todayHabits = savedHabitsByDate[dayKey] ?? loadJson(`couple-final-template:habits:${dayKey}`, {});
    setRoomCode(normalizeRoomCode(loadJson("couple-final-template:sync-room", DEFAULT_ROOM_CODE)));
    setHabitsByDate({ ...savedHabitsByDate, [dayKey]: todayHabits });
    setHabits(todayHabits);
    setTodos(loadJson("couple-final-template:todos", initialTodos));
    setPeriod(loadJson("couple-final-template:period", PRESET_PERIOD));
    setHabitItems(loadJson("couple-final-template:habit-items", DEFAULT_HABIT_ITEMS));
    setLoveStartDate(loadJson("couple-final-template:love-start", DEFAULT_LOVE_START_DATE));
    setMoodEntries(loadJson("couple-final-template:mood-entries", []));
    setDailyStatuses(loadJson("couple-final-template:daily-statuses", []));
    setAnniversaries(loadJson("couple-final-template:anniversaries", DEFAULT_ANNIVERSARIES));
    setWishes(loadJson("couple-final-template:wishes", DEFAULT_WISHES));
    setNotes(loadJson("couple-final-template:notes", []));
    setDeviceId(getDeviceId());
    setMyLocation(loadJson<LocationPoint | null>("couple-final-template:my-location", null));
    const savedTheme = localStorage.getItem("couple-final-template:theme");
    if (savedTheme && isAppTheme(savedTheme)) setTheme(savedTheme);
    setMounted(true);
  }, [dayKey]);

  // Persist
  useEffect(() => { if (!mounted) return; localStorage.setItem(`couple-final-template:habits:${dayKey}`, JSON.stringify(habits)); }, [dayKey, habits, mounted]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:sync-room", JSON.stringify(roomCode)); }, [mounted, roomCode]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:habits-by-date", JSON.stringify(habitsByDate)); }, [habitsByDate, mounted]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:todos", JSON.stringify(todos)); }, [mounted, todos]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:period", JSON.stringify(period)); }, [mounted, period]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:habit-items", JSON.stringify(habitItems)); }, [mounted, habitItems]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:love-start", JSON.stringify(loveStartDate)); }, [mounted, loveStartDate]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:mood-entries", JSON.stringify(moodEntries)); }, [mounted, moodEntries]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:daily-statuses", JSON.stringify(dailyStatuses)); }, [dailyStatuses, mounted]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:anniversaries", JSON.stringify(anniversaries)); }, [mounted, anniversaries]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:wishes", JSON.stringify(wishes)); }, [mounted, wishes]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:notes", JSON.stringify(notes)); }, [mounted, notes]);
  useEffect(() => { if (!mounted) return; localStorage.setItem("couple-final-template:theme", theme); }, [mounted, theme]);
  useEffect(() => { if (!mounted) return; if (myLocation) localStorage.setItem("couple-final-template:my-location", JSON.stringify(myLocation)); }, [mounted, myLocation]);

  function applySharedState(state: SharedState) {
    applyingRemoteRef.current = true;
    setTodos(state.todos);
    setHabitItems(state.habitItems);
    setHabitsByDate(state.habitsByDate);
    setHabits(state.habitsByDate[dayKey] ?? {});
    setMoodEntries(state.moodEntries);
    setDailyStatuses(state.dailyStatuses);
    setAnniversaries(state.anniversaries);
    setWishes(state.wishes);
    setNotes(state.notes);
    window.setTimeout(() => { applyingRemoteRef.current = false; }, 0);
  }

  useEffect(() => {
    if (!clientConfig.sync.enabled) return;
    if (!mounted || !roomCode) return;
    let cancelled = false;
    setSharedReady(false);
    setSyncStatus("loading");
    setSyncMessage(`正在连接房间 ${roomCode}`);
    fetchSharedState(roomCode)
      .then(async ({ state, updatedAt }) => {
        if (cancelled) return;
        if (state) {
          lastRemoteUpdatedAtRef.current = updatedAt;
          applySharedState(state);
        } else {
          const next = createSharedState(todos, habitItems, habitsByDate, moodEntries, dailyStatuses, anniversaries, wishes, notes);
          lastRemoteUpdatedAtRef.current = await saveSharedState(roomCode, next) ?? new Date().toISOString();
        }
        if (cancelled) return;
        setSharedReady(true);
        setSyncStatus("ready");
        setSyncMessage(`房间 ${roomCode} 已同步`);
      })
      .catch(() => {
        if (cancelled) return;
        setSharedReady(false);
        setSyncStatus("error");
        setSyncMessage("云端同步未连接，先本机保存");
      });
    return () => { cancelled = true; };
  }, [mounted, roomCode]);

  useEffect(() => {
    if (!clientConfig.sync.enabled) return;
    if (!mounted || !sharedReady || applyingRemoteRef.current) return;
    const state = createSharedState(todos, habitItems, habitsByDate, moodEntries, dailyStatuses, anniversaries, wishes, notes);
    const timer = window.setTimeout(() => {
      setSyncStatus("saving");
      setSyncMessage("正在同步");
      saveSharedState(roomCode, state)
        .then((updatedAt) => {
          lastRemoteUpdatedAtRef.current = updatedAt ?? new Date().toISOString();
          setSyncStatus("ready");
          setSyncMessage(`房间 ${roomCode} 已同步`);
        })
        .catch(() => {
          setSyncStatus("error");
          setSyncMessage("云端同步失败，本机已保存");
        });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [anniversaries, dailyStatuses, habitItems, habitsByDate, moodEntries, mounted, notes, roomCode, sharedReady, todos, wishes]);

  useEffect(() => {
    if (!clientConfig.sync.enabled) return;
    if (!mounted || !sharedReady || !roomCode) return;
    const timer = window.setInterval(() => {
      if (applyingRemoteRef.current) return;
      fetchSharedState(roomCode)
        .then(({ state, updatedAt }) => {
          if (!state || !updatedAt) return;
          if (!lastRemoteUpdatedAtRef.current || updatedAt > lastRemoteUpdatedAtRef.current) {
            lastRemoteUpdatedAtRef.current = updatedAt;
            applySharedState(state);
            setSyncStatus("ready");
            setSyncMessage(`房间 ${roomCode} 已更新`);
          }
        })
        .catch(() => {
          setSyncStatus("error");
          setSyncMessage("同步暂时断开");
        });
    }, 9000);
    return () => window.clearInterval(timer);
  }, [dayKey, mounted, roomCode, sharedReady]);

  useEffect(() => {
    if (!clientConfig.sync.enabled) return;
    if (!mounted || !roomCode || !myLocation) return;
    saveCoupleLocation(roomCode, myLocation).catch(() => undefined);
  }, [mounted, myLocation, roomCode]);

  useEffect(() => {
    if (!clientConfig.sync.enabled) return;
    if (!mounted || !roomCode || !deviceId) return;
    const load = () => {
      fetchCoupleLocations(roomCode)
        .then((points) => {
          const other = points.find((point) => point.deviceId !== deviceId) ?? null;
          setPartnerLocation(other);
        })
        .catch(() => undefined);
    };
    load();
    const timer = window.setInterval(load, 10000);
    return () => window.clearInterval(timer);
  }, [deviceId, mounted, roomCode]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [activeTab]);

  // Fetch weather with real location
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    function fetchWeather(
      lat: number,
      lon: number,
      city: string,
      source: WeatherData["source"],
    ) {
      if (cancelled) return;
      const params = new URLSearchParams({
        latitude: lat.toFixed(2),
        longitude: lon.toFixed(2),
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        timezone: "auto",
        forecast_days: "3",
      });
      fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: controller.signal })
        .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
        .then((d) => { setWeatherData(parseWeather(d, city, source)); setWeatherStatus("ready"); })
        .catch((e) => { if (e instanceof DOMException && e.name === "AbortError") return; setWeatherData(defaultWeather); setWeatherStatus("error"); });
    }

    function useFallbackWeather() {
      if (cancelled) return;
      const { latitude, longitude } = DEFAULT_WEATHER_COORDS;
      if (typeof latitude === "number" && typeof longitude === "number") {
        fetchWeather(latitude, longitude, clientConfig.weatherLocation.city, `${clientConfig.weatherLocation.city}天气`);
      } else {
        setWeatherStatus("error");
      }
    }

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude, "当前位置", "定位天气"),
        useFallbackWeather,
        { enableHighAccuracy: true, maximumAge: 10 * 60 * 1000, timeout: 8000 },
      );
    } else {
      useFallbackWeather();
    }

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  // Handlers
  function changeRoomCode(nextRoomCode: string) {
    setRoomCode(normalizeRoomCode(nextRoomCode));
  }
  function toggleHabit(id: string) {
    setHabits((c) => {
      const next = { ...c, [id]: !c[id] };
      setHabitsByDate((all) => ({ ...all, [dayKey]: next }));
      return next;
    });
  }
  function addHabitItem(item: HabitItem) { setHabitItems((c) => [...c, item]); }
  function deleteHabitItem(id: string) {
    setHabitItems((c) => c.filter((h) => h.id !== id));
    setHabits((c) => {
      const n = { ...c };
      delete n[id];
      setHabitsByDate((all) => {
        const nextAll = { ...all };
        Object.keys(nextAll).forEach((date) => {
          const day = { ...nextAll[date] };
          delete day[id];
          nextAll[date] = day;
        });
        return nextAll;
      });
      return n;
    });
  }
  function addTodo(e: FormEvent<HTMLFormElement>) { e.preventDefault(); const t = todoText.trim(); if (!t) return; setTodos((c) => [{ id: `todo-${Date.now()}`, title: t, completed: false, tag: todoTag }, ...c]); setTodoText(""); setTodoTag("普通"); }
  function toggleTodo(id: string) { setTodos((c) => c.map((t) => t.id === id ? { ...t, completed: !t.completed } : t)); }
  function deleteTodo(id: string) { setTodos((c) => c.filter((t) => t.id !== id)); }
  function saveMood(entry: MoodEntry) { setMoodEntries((c) => { const filtered = c.filter((m) => m.date !== entry.date); return [entry, ...filtered].slice(0, 90); }); }
  function saveDailyStatus(entry: DailyStatus) { setDailyStatuses((c) => { const filtered = c.filter((s) => s.date !== entry.date); return [entry, ...filtered].slice(0, 90); }); }
  function addAnniversary(ann: Anniversary) { setAnniversaries((c) => [...c, ann]); }
  function addWish(wish: Wish) { setWishes((c) => [...c, wish]); }
  function deleteWish(id: string) { setWishes((c) => c.filter((w) => w.id !== id)); }
  function sendWish(id: string) { setWishes((c) => c.map((w) => w.id === id ? { ...w, sent: true, sentAt: new Date().toLocaleString("zh-CN") } : w)); }
  function resetWish(id: string) { setWishes((c) => c.map((w) => w.id === id ? { ...w, sent: false, sentAt: undefined } : w)); }
  function deleteAnniversary(id: string) { setAnniversaries((c) => c.filter((a) => a.id !== id)); }
  function addNote(text: string) { setNotes((c) => [{ id: `note-${Date.now()}`, text, createdAt: new Date().toISOString() }, ...c].slice(0, 60)); }
  function deleteNote(id: string) { setNotes((c) => c.filter((n) => n.id !== id)); }
  function clearLocalData() {
    Object.keys(window.localStorage)
      .filter((key) => key.startsWith("couple-final-template:"))
      .forEach((key) => window.localStorage.removeItem(key));
    window.location.reload();
  }

  const tabBgClass =
    activeTab === "home" ? "tab-bg-home" :
    activeTab === "weather" ? "tab-bg-weather" :
    activeTab === "period" ? "tab-bg-period" :
    activeTab === "more" ? "tab-bg-more" :
    activeTab === "habits" ? "tab-bg-habits" :
    activeTab === "mood" ? "tab-bg-mood" :
    activeTab === "care" ? "tab-bg-care" :
    activeTab === "anniversary" ? "tab-bg-anniversary" :
    activeTab === "wishes" ? "tab-bg-wishes" :
    activeTab === "map" ? "tab-bg-map" :
    "tab-bg-todos";

  // Upcoming anniversaries (next 30 days)
  const upcomingAnn = anniversaries
    .map((a) => ({ ...a, ...getAnniversaryDaysLeft(a.date, a.repeat) }))
    .filter((a) => a.daysLeft >= 0 && a.daysLeft <= 30)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const cards = [
    { icon: weatherData.icon, label: "今日天气", value: weatherStatus === "loading" ? "定位中" : weatherStatus === "error" ? "未获取天气" : `${weatherData.temp}° ${weatherData.condition}`, tab: "weather" as const, tint: "from-white to-[#fff5f8]" },
    { icon: "🗓️", label: "下次经期", value: nextPeriod ? `${formatDate(nextPeriod.date)} · ${nextPeriod.daysLeft === 0 ? "今天" : nextPeriod.daysLeft + "天后"}` : "暂无数据", tab: "period" as const, tint: "from-white to-[#fff2f7]" },
    { icon: "💪", label: "今日打卡", value: `${completedHabits}/${habitItems.length}`, tab: "habits" as const, tint: "from-white to-[#fff5f8]" },
    { icon: "✅", label: "待办事项", value: `${openTodos} 项`, tab: "todos" as const, tint: "from-white to-[#fff2f7]" },
  ];

  return (
    <main className={`app-viewport app-shell theme-${theme} text-berry`}>
      <section className="app-viewport app-frame mx-auto w-full max-w-[430px] overflow-hidden shadow-2xl">


        <div className={`tab-bg relative flex h-full min-h-0 flex-col transition-all duration-500 ${tabBgClass}`}>
          <div className="app-header relative flex-shrink-0 shadow-soft" style={{paddingTop: "env(safe-area-inset-top)", minHeight: "calc(76px + env(safe-area-inset-top))"}}>
            <div className="absolute inset-0 bow-tile opacity-25" />
            <div className="relative flex flex-col items-center justify-center py-3 gap-0.5">
              <p className="text-white/80 text-xs font-semibold tracking-widest">{clientConfig.customMessage}</p>
              <div className="flex items-center gap-2 text-lg font-bold text-white">
                <span>🎀</span><span>{loveStartDate ? `恋爱 ${loveDays} 天` : "恋爱待设置"}</span><span>💗</span>
              </div>
            </div>
            <div className="app-header-notch absolute -bottom-3 left-1/2 h-6 w-16 -translate-x-1/2 rounded-b-full" />
          </div>

          <div className="app-scroll relative flex-1 px-4 pb-6 pt-7">
            <CatMark className="absolute -right-9 top-6 rotate-6 text-[78px]" />
            {clientConfig.sync.enabled && (
              <SyncRoomCard roomCode={roomCode} status={syncStatus} message={syncMessage} onChangeRoom={changeRoomCode} />
            )}
            {activeTab === "home" && (
              <HomePanel cards={cards} greeting={getGreeting()} sweetWord={sweetWord} sweetLoading={sweetLoading}
                onCardClick={setActiveTab} loveStartDate={loveStartDate} onLoveStartChange={setLoveStartDate}
                todayMood={todayMood} upcomingAnn={upcomingAnn} onGoMood={() => setActiveTab("mood")} onGoAnn={() => setActiveTab("anniversary")}
                activeTheme={theme} onThemeChange={setTheme} onClearLocalData={clearLocalData} />
            )}
            {activeTab === "weather" && <WeatherPanel status={weatherStatus} weather={weatherData} />}
            {activeTab === "period" && <PeriodPanel nextPeriod={nextPeriod} period={period} setPeriod={setPeriod} />}
            {activeTab === "more" && <MorePanel onGo={setActiveTab} />}
            {activeTab === "habits" && <HabitsPanel completedHabits={completedHabits} habitItems={habitItems} habits={habits} toggleHabit={toggleHabit} addHabitItem={addHabitItem} deleteHabitItem={deleteHabitItem} />}
            {activeTab === "todos" && <TodosPanel addTodo={addTodo} deleteTodo={deleteTodo} setTodoTag={setTodoTag} setTodoText={setTodoText} todoTag={todoTag} todos={todos} todoText={todoText} toggleTodo={toggleTodo} />}
            {activeTab === "mood" && <MoodPanel entries={moodEntries} todayMood={todayMood} onSave={saveMood} dayKey={dayKey} />}
            {activeTab === "care" && <CarePanel advice={careAdvice} currentPhase={currentPhase} dayKey={dayKey} status={todayStatus} todayMood={todayMood} onSaveStatus={saveDailyStatus} />}
            {activeTab === "anniversary" && <AnniversaryPanel anniversaries={anniversaries} onAdd={addAnniversary} onDelete={deleteAnniversary} loveStartDate={loveStartDate} />}
            {activeTab === "wishes" && <WishesPanel wishes={wishes} notes={notes} onAdd={addWish} onDelete={deleteWish} onSend={sendWish} onReset={resetWish} onAddNote={addNote} onDeleteNote={deleteNote} />}
            {activeTab === "map" && <MapPanel deviceId={deviceId} myLocation={myLocation} partnerLocation={partnerLocation} roomCode={roomCode} setMyLocation={setMyLocation} />}
          </div>

          <nav className="app-nav relative z-20 flex-shrink-0 border-t shadow-[0_-8px_24px_rgba(120,64,84,0.10)] backdrop-blur-md"
            style={{paddingBottom: "max(8px, env(safe-area-inset-bottom))"}}>
            <div className="flex overflow-x-auto hide-scrollbar px-1 pt-1" style={{gap: 0}}>
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id || (tab.id === "more" && MORE_TAB_IDS.includes(activeTab));

                return (
                  <button key={tab.id}
                    className={`flex flex-1 flex-col items-center justify-center gap-0.5 px-2 py-1.5 min-w-0 rounded-xl text-[10px] font-semibold transition ${isActive ? "text-[#e55f85]" : "text-[#9c7886]"}`}
                    onClick={() => setActiveTab(tab.id)} type="button">
                    <span className={`text-[22px] leading-none transition-transform ${isActive ? "scale-110" : ""}`}>{tab.icon}</span>
                    <span className={isActive ? "font-extrabold" : ""}>{tab.label}</span>
                    {isActive && <span className="mt-0.5 block h-0.5 w-4 rounded-full bg-[#ff7fa1]" />}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </section>
    </main>
  );
}

// ─────────────────────────────────────────────
// HomePanel
// ─────────────────────────────────────────────

function HomePanel({ cards, greeting, sweetWord, sweetLoading, onCardClick, loveStartDate, onLoveStartChange, todayMood, upcomingAnn, onGoMood, onGoAnn, activeTheme, onThemeChange, onClearLocalData }: {
  cards: Array<{ icon: string; label: string; value: string; tab: TabId; tint: string }>;
  greeting: string; sweetWord: string; sweetLoading: boolean;
  onCardClick: (tab: TabId) => void;
  loveStartDate: string; onLoveStartChange: (d: string) => void;
  todayMood?: MoodEntry;
  upcomingAnn: Array<Anniversary & { daysLeft: number; yearsCount: number | null }>;
  onGoMood: () => void; onGoAnn: () => void;
  activeTheme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
  onClearLocalData: () => void;
}) {
  const [editingDate, setEditingDate] = useState(false);

  return (
    <>
      <p className="mb-3 text-base font-medium text-[#b78396]">{greeting}</p>
      {clientConfig.features.showThemeSwitcher && (
        <ThemePicker activeTheme={activeTheme} onChange={onThemeChange} />
      )}

      <section className="home-hero relative overflow-hidden rounded-[26px] px-6 py-9 text-center shadow-soft">
        <div className="absolute left-1/2 top-3 -translate-x-1/2 text-4xl">🎀</div>
        <p className="pt-8 text-2xl font-bold leading-relaxed text-white min-h-[72px] flex items-center justify-center">
          {sweetLoading ? <span className="text-white/70 text-lg animate-pulse">生成中…</span> : sweetWord}
        </p>
      </section>

      <div className="mt-3 flex items-center justify-end">
        <button className="text-xs text-[#c49aaa] underline underline-offset-2" onClick={() => setEditingDate((v) => !v)} type="button">
          {editingDate ? "收起" : "🗓️ 修改恋爱纪念日"}
        </button>
      </div>
      {editingDate && (
        <div className="mt-2 rounded-[18px] bg-white/80 px-4 py-3 ring-1 ring-pink-100">
          <label className="block text-sm font-bold text-[#b78597]">
            恋爱开始日期
            <input className="mt-2 w-full rounded-2xl border border-pink-100 bg-[#fff8fa] px-4 py-2 text-base font-bold outline-none focus:border-[#ff7fa1]"
              type="date" value={loveStartDate} onChange={(e) => onLoveStartChange(e.target.value)} />
          </label>
        </div>
      )}

      <section className="mt-5 grid grid-cols-2 gap-4">
        {cards.map((card) => (
          <button key={card.label}
            className={`theme-card-button min-h-[126px] rounded-[18px] bg-gradient-to-br ${card.tint} px-4 py-5 text-center shadow-card ring-1 ring-pink-100/70 transition active:scale-[0.98]`}
            onClick={() => onCardClick(card.tab)} type="button">
            <div className="text-4xl">{card.icon}</div>
            <div className="mt-3 text-[15px] font-medium text-[#b78597]">{card.label}</div>
            <div className="mt-1 text-xl font-extrabold text-berry">{card.value}</div>
          </button>
        ))}
      </section>

      {/* 今日心情快捷 */}
      <button onClick={onGoMood} type="button"
        className="mt-5 w-full rounded-[20px] bg-white/70 px-5 py-4 ring-1 ring-pink-100/60 shadow-card text-left flex items-center gap-4 active:scale-[0.98] transition">
        <span className="text-4xl">{todayMood ? todayMood.emoji : "💭"}</span>
        <div>
          <p className="text-sm font-bold text-[#b78597]">今日心情</p>
          <p className="mt-0.5 text-base font-extrabold text-berry">
            {todayMood ? `${todayMood.label}${todayMood.note ? " · " + todayMood.note : ""}` : "还没记录，点击去记录 →"}
          </p>
        </div>
      </button>

      {/* 近期纪念日 */}
      {upcomingAnn.length > 0 && (
        <button onClick={onGoAnn} type="button"
          className="mt-4 w-full rounded-[20px] bg-white/70 px-5 py-4 ring-1 ring-pink-100/60 shadow-card text-left active:scale-[0.98] transition">
          <p className="text-sm font-bold text-[#b78597] mb-2">🎀 近期纪念日</p>
          {upcomingAnn.slice(0, 2).map((a) => (
            <div key={a.id} className="flex items-center justify-between py-1">
              <span className="flex items-center gap-2 text-base font-extrabold text-berry">
                <span>{a.icon}</span><span>{a.title}</span>
              </span>
              <span className="text-sm font-bold text-[#e55f85]">
                {a.daysLeft === 0 ? "就是今天 🎉" : `还有 ${a.daysLeft} 天`}
              </span>
            </div>
          ))}
        </button>
      )}

      <section className="theme-signature relative mt-6 min-h-[180px] overflow-hidden rounded-[28px] bg-white/28">
        <CatMark className="absolute left-1/2 top-4 -translate-x-1/2 text-[160px]" />
        <div className="absolute bottom-5 left-0 right-0 text-center">
          <div className="theme-signature-title text-2xl font-black text-pink-200/70">Kitty Love</div>
          <div className="mt-3 flex justify-center gap-5 text-xl opacity-70">
            <span>🎀</span><span>💕</span><span>🌸</span><span>✨</span><span>🔒</span>
          </div>
        </div>
      </section>

      <button
        className="theme-outline-button mt-4 w-full rounded-2xl border border-pink-100 bg-white/70 py-3 text-sm font-extrabold text-[#b78597] shadow-card active:scale-[0.98] transition"
        onClick={onClearLocalData}
        type="button"
      >
        清除本机数据
      </button>
    </>
  );
}

function ThemePicker({ activeTheme, onChange }: { activeTheme: AppTheme; onChange: (theme: AppTheme) => void }) {
  return (
    <section className="theme-picker mb-4 rounded-[20px] p-3 shadow-card ring-1 ring-pink-100/60">
      <div className="grid grid-cols-4 gap-2">
        {THEME_OPTIONS.map((theme) => {
          const active = activeTheme === theme.id;
          return (
            <button
              aria-pressed={active}
              className={`theme-picker-button rounded-2xl px-2 py-2 text-center text-xs font-extrabold transition active:scale-[0.98] ${active ? "is-active" : ""}`}
              key={theme.id}
              onClick={() => onChange(theme.id)}
              type="button"
            >
              <span className="block text-lg leading-none">{theme.icon}</span>
              <span className="mt-1 block">{theme.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// MorePanel
// ─────────────────────────────────────────────

function MorePanel({ onGo }: { onGo: (tab: TabId) => void }) {
  const items: Array<{ tab: TabId; icon: string; title: string; desc: string }> = [
    { tab: "habits", icon: "💪", title: "习惯打卡", desc: "每天的小目标和完成记录" },
    { tab: "todos", icon: "✅", title: "待办事项", desc: "想做、要提醒的小事情" },
    { tab: "mood", icon: "💭", title: "心情日记", desc: "记录今天的情绪和备注" },
    { tab: "anniversary", icon: "🎀", title: "纪念日", desc: "恋爱日期和重要日子" },
    { tab: "wishes", icon: "🍑", title: "心愿小纸条", desc: "愿望、留言和悄悄话" },
    { tab: "map", icon: "📍", title: "两人地图", desc: "本机位置和距离预留" },
  ];

  return (
    <div className="space-y-4">
      <SectionCard className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#c49aaa]">More</p>
            <h2 className="mt-1 text-2xl font-black text-berry">更多功能</h2>
          </div>
          <span className="rounded-2xl bg-[#fff2f7] px-3 py-2 text-2xl ring-1 ring-pink-100">☰</span>
        </div>

        <div className="mt-5 grid gap-3">
          {items.map((item) => (
            <button
              className="theme-card-button flex min-h-[74px] items-center gap-4 rounded-[18px] bg-white/72 px-4 py-3 text-left shadow-card ring-1 ring-pink-100/70 transition active:scale-[0.98]"
              key={item.tab}
              onClick={() => onGo(item.tab)}
              type="button"
            >
              <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-[#fff3f7] text-2xl ring-1 ring-pink-100">{item.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-extrabold text-berry">{item.title}</span>
                <span className="mt-0.5 block text-xs font-semibold leading-relaxed text-[#b78597]">{item.desc}</span>
              </span>
              <span className="text-lg font-black text-[#e55f85]">›</span>
            </button>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

// ─────────────────────────────────────────────
// WeatherPanel
// ─────────────────────────────────────────────

function WeatherPanel({ status, weather }: { status: "loading" | "ready" | "error"; weather: WeatherData }) {
  const ready = status === "ready";
  const reminders = ready
    ? getWeatherReminders(weather)
    : [{ emoji: "📍", text: "允许浏览器定位后刷新，即可查看当前位置的天气。" }];
  return (
    <div className="space-y-5">
      <SectionCard className="relative overflow-hidden text-center">
        <CatMark className="absolute -left-3 top-0 text-[72px]" />
        <div className="relative text-sm font-bold text-[#e67191]">
          📍 {weather.city} · {status === "loading" ? "正在定位" : status === "error" ? "未获取天气" : weather.source}
        </div>
        <div className="relative mt-4 text-6xl">{weather.icon}</div>
        <div className="relative mt-3 text-7xl font-light">{ready ? `${weather.temp}°` : "--"}</div>
        <div className="relative mt-1 text-xl text-[#b78597]">{ready ? weather.condition : status === "loading" ? "正在获取当前位置" : "请允许定位后刷新"}</div>
        {weather.updatedAt && <div className="relative mt-2 text-xs font-semibold text-[#c89aac]">更新于 {weather.updatedAt}</div>}
        <div className="mt-5 grid grid-cols-3 border-t border-pink-100 pt-4">
          {weather.forecast.map((item) => (
            <div key={item.day} className="text-center">
              <div className="text-sm text-[#b78597]">{item.day}</div>
              <div className="mt-2 text-2xl">{item.icon}</div>
              <div className="mt-1 text-sm font-semibold">{ready ? `${item.low}° ${item.high}°` : "--"}</div>
            </div>
          ))}
        </div>
      </SectionCard>
      <div className="grid grid-cols-3 gap-3">
        {[["🌡️","体感温度",`${weather.feelsLike}°`],["💧","湿度",`${weather.humidity}%`],["🌬️","风力",weather.wind]].map(([icon,label,value]) => (
          <SectionCard key={label} className="p-4 text-center">
            <div className="text-3xl">{icon}</div>
            <div className="mt-2 text-xs text-[#b78597]">{label}</div>
            <div className="mt-1 text-base font-extrabold">{ready ? value : "--"}</div>
          </SectionCard>
        ))}
      </div>
      <SectionCard className="border-l-4 border-[#ff7fa1]">
        <h2 className="text-lg font-extrabold text-[#e66086]">🌈 今日提醒</h2>
        <div className="mt-4 space-y-3 text-[15px] leading-relaxed">
          {reminders.map((r, i) => <p key={i}>{r.emoji} {r.text}</p>)}
        </div>
      </SectionCard>
    </div>
  );
}

// ─────────────────────────────────────────────
// PeriodPanel — full featured
// ─────────────────────────────────────────────

const SYMPTOM_OPTIONS = ["腹痛", "腰酸", "头痛", "乳房胀", "恶心", "疲劳", "腹胀", "失眠"];
const FLOW_OPTIONS = [{ v: "少", color: "#fda4af" }, { v: "中", color: "#fb7185" }, { v: "多", color: "#e11d48" }];
const MOOD_PERIOD_OPTIONS = ["😊 开心", "😌 平静", "😔 低落", "😤 烦躁", "🥱 疲惫", "🤒 不舒服"];

function PeriodPanel({ nextPeriod, period, setPeriod }: {
  nextPeriod: ReturnType<typeof getNextPeriod>;
  period: PeriodState;
  setPeriod: React.Dispatch<React.SetStateAction<PeriodState>>;
}) {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selectingStart, setSelectingStart] = useState<string | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [logDate, setLogDate] = useState(todayStr);

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const monthNames = ["1月","2月","3月","4月","5月","6月","7月","8月","9月","10月","11月","12月"];

  function prevMonth() { if (calMonth === 0) { setCalYear(y => y-1); setCalMonth(11); } else setCalMonth(m => m-1); }
  function nextMonthFn() { if (calMonth === 11) { setCalYear(y => y+1); setCalMonth(0); } else setCalMonth(m => m+1); }

  // Build sets of dates for rendering
  const { recordedDays, recordedStarts, recordedEnds } = useMemo(() => {
    const days = new Set<string>();
    const starts = new Set<string>();
    const ends = new Set<string>();
    (period.records || []).forEach(r => {
      starts.add(r.startDate);
      ends.add(r.endDate);
      let cur = new Date(`${r.startDate}T00:00:00`);
      const end = new Date(`${r.endDate}T00:00:00`);
      while (cur <= end) {
        days.add(cur.toISOString().slice(0,10));
        cur = addDays(cur, 1);
      }
    });
    return { recordedDays: days, recordedStarts: starts, recordedEnds: ends };
  }, [period.records]);

  // Predicted future period days
  const predictedDays = useMemo(() => {
    const set = new Set<string>();
    if (!nextPeriod) return set;
    const pDays = period.periodDays || 5;
    for (let i = 0; i < pDays; i++) {
      set.add(addDays(nextPeriod.date, i).toISOString().slice(0,10));
    }
    // Also predict 2 more cycles ahead
    if (nextPeriod.cycle) {
      for (let c = 1; c <= 2; c++) {
        for (let i = 0; i < pDays; i++) {
          set.add(addDays(nextPeriod.date, c * nextPeriod.cycle + i).toISOString().slice(0,10));
        }
      }
    }
    return set;
  }, [nextPeriod, period.periodDays]);

  // Handle day click: if no selecting, start a new record; if selecting, finish it
  function handleDayClick(ds: string) {
    if (!selectingStart) {
      // Check if clicking an existing recorded day — toggle off the whole record
      const existingRecord = (period.records || []).find(r => {
        const s = new Date(`${r.startDate}T00:00:00`);
        const e = new Date(`${r.endDate}T00:00:00`);
        const d = new Date(`${ds}T00:00:00`);
        return d >= s && d <= e;
      });
      if (existingRecord) {
        setPeriod(c => ({ ...c, records: c.records.filter(r => r.id !== existingRecord.id) }));
        return;
      }
      setSelectingStart(ds);
    } else {
      // Finish the record
      const start = selectingStart <= ds ? selectingStart : ds;
      const end = selectingStart <= ds ? ds : selectingStart;
      const newRecord: PeriodRecord = { id: `period-${Date.now()}`, startDate: start, endDate: end };
      setPeriod(c => ({ ...c, records: [...(c.records||[]), newRecord] }));
      setSelectingStart(null);
    }
  }

  // Current phase
  const phase = getCurrentPhase(period);

  // Today's log
  const todayLog = (period.dayLogs || []).find(l => l.date === logDate);

  function updateLog(updates: Partial<PeriodDayLog>) {
    setPeriod(c => {
      const existing = (c.dayLogs || []).find(l => l.date === logDate);
      const base: PeriodDayLog = existing || { date: logDate, symptoms: [], mood: "", flow: "", note: "" };
      const updated = { ...base, ...updates };
      const rest = (c.dayLogs || []).filter(l => l.date !== logDate);
      return { ...c, dayLogs: [updated, ...rest] };
    });
  }

  function toggleSymptom(s: string) {
    const cur = todayLog?.symptoms || [];
    updateLog({ symptoms: cur.includes(s) ? cur.filter(x => x !== s) : [...cur, s] });
  }

  // Auto-calc cycle
  const autoCalcCycle = useMemo(() => {
    const sorted = [...(period.records||[])].sort((a,b) => a.startDate.localeCompare(b.startDate));
    if (sorted.length < 2) return null;
    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const a = new Date(`${sorted[i-1].startDate}T00:00:00`);
      const b = new Date(`${sorted[i].startDate}T00:00:00`);
      gaps.push(Math.round((b.getTime() - a.getTime()) / 86400000));
    }
    return Math.round(gaps.reduce((s,g) => s+g, 0) / gaps.length);
  }, [period.records]);

  const displayCycle = autoCalcCycle ?? period.cycleDays;

  return (
    <div className="space-y-4">

      {/* Phase status bar */}
      <div className={`rounded-[20px] px-5 py-4 text-white`}
        style={{ background: phase ? `linear-gradient(135deg, ${phase.color}dd, ${phase.color}99)` : "linear-gradient(135deg,#f9a8d4,#fb7185)" }}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/80 text-xs font-bold">当前阶段</p>
            <p className="text-2xl font-black mt-0.5">{phase ? phase.phase : "暂无记录"}</p>
            {phase && <p className="text-white/80 text-xs mt-1">第 {phase.day} 天 · {phase.detail}</p>}
          </div>
          <div className="text-right">
            {nextPeriod && (
              <>
                <p className="text-white/80 text-xs">下次经期</p>
                <p className="text-lg font-black">{nextPeriod.daysLeft === 0 ? "今天" : `${nextPeriod.daysLeft} 天后`}</p>
                <p className="text-white/70 text-xs">{formatDate(nextPeriod.date)}</p>
              </>
            )}
          </div>
        </div>
        {nextPeriod && (
          <div className="mt-3 flex gap-4 text-xs text-white/80">
            <span>周期 {displayCycle} 天{autoCalcCycle ? " (自动)" : ""}</span>
            <span>经期 {period.periodDays || 5} 天</span>
            <span>记录 {(period.records||[]).length} 次</span>
          </div>
        )}
      </div>

      {/* Calendar */}
      <SectionCard>
        <div className="flex items-center justify-between mb-3">
          <button className="flex h-8 w-8 items-center justify-center rounded-full bg-pink-50 text-[#e66086] text-lg font-bold" onClick={prevMonth} type="button">‹</button>
          <div className="text-center">
            <h2 className="text-base font-extrabold">{calYear}年 {monthNames[calMonth]}</h2>
            {selectingStart && <p className="text-xs text-[#e66086] mt-0.5">再点一天标记结束日期</p>}
          </div>
          <button className="flex h-8 w-8 items-center justify-center rounded-full bg-pink-50 text-[#e66086] text-lg font-bold" onClick={nextMonthFn} type="button">›</button>
        </div>

        <div className="grid grid-cols-7 text-center text-xs text-[#b78597] mb-1">
          {["日","一","二","三","四","五","六"].map(d => <span key={d} className="py-1 font-bold">{d}</span>)}
        </div>

        <div className="grid grid-cols-7 gap-y-1">
          {Array.from({ length: firstDay }).map((_,i) => <span key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }, (_,i) => i+1).map(day => {
            const ds = `${calYear}-${String(calMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            const isToday = ds === todayStr;
            const isRecorded = recordedDays.has(ds);
            const isStart = recordedStarts.has(ds);
            const isEnd = recordedEnds.has(ds);
            const isPredicted = predictedDays.has(ds);
            const isSelecting = selectingStart === ds;
            const hasLog = (period.dayLogs||[]).some(l => l.date === ds);

            // Compute phase color for non-recorded future/past days
            let phaseStyle: React.CSSProperties = {};
            let phaseBg = "";
            if (!isRecorded && !isPredicted) {
              // Determine which phase this date falls in
              const sorted2 = [...(period.records||[])].sort((a,b)=>a.startDate.localeCompare(b.startDate));
              if (sorted2.length > 0) {
                const lastRec = sorted2[sorted2.length-1];
                const lastStart2 = new Date(`${lastRec.startDate}T00:00:00`);
                const thisDate = new Date(`${ds}T00:00:00`);
                let cycle2 = period.cycleDays;
                if (sorted2.length >= 2) {
                  const gaps2: number[] = [];
                  for (let ii = 1; ii < sorted2.length; ii++) {
                    const aa = new Date(`${sorted2[ii-1].startDate}T00:00:00`);
                    const bb = new Date(`${sorted2[ii].startDate}T00:00:00`);
                    gaps2.push(Math.round((bb.getTime()-aa.getTime())/86400000));
                  }
                  cycle2 = Math.round(gaps2.reduce((s,g)=>s+g,0)/gaps2.length);
                }
                const pDays2 = period.periodDays || 5;
                const daysSince = Math.floor((thisDate.getTime()-lastStart2.getTime())/86400000);
                if (daysSince >= 0) {
                  const dayInCycle2 = daysSince % cycle2;
                  if (dayInCycle2 >= pDays2 && dayInCycle2 < 13) phaseBg = "bg-purple-100 text-purple-600"; // 卵泡期
                  else if (dayInCycle2 >= 13 && dayInCycle2 < 16) phaseBg = "bg-orange-100 text-orange-500"; // 排卵期
                  else if (dayInCycle2 >= 16 && dayInCycle2 < cycle2) phaseBg = "bg-sky-100 text-sky-600"; // 黄体期
                }
              }
            }

            return (
              <button key={day} type="button" onClick={() => handleDayClick(ds)}
                className={`relative flex flex-col items-center justify-center h-9 w-full text-xs font-semibold transition active:scale-95 rounded-full
                  ${isRecorded ? (isStart || isEnd ? "bg-[#ff7fa1] text-white font-bold shadow-sm" : "bg-[#fda4af]/50 text-white") : ""}
                  ${isPredicted && !isRecorded ? "bg-pink-100 text-[#e66086]" : ""}
                  ${isToday && !isRecorded && !isPredicted ? "ring-2 ring-[#ff7fa1] text-[#e66086] font-bold" : ""}
                  ${isSelecting ? "ring-2 ring-[#ff7fa1] bg-pink-50" : ""}
                  ${!isRecorded && !isPredicted && !isToday && !isSelecting && phaseBg ? phaseBg : ""}
                  ${!isRecorded && !isPredicted && !isToday && !isSelecting && !phaseBg ? "text-berry hover:bg-pink-50" : ""}
                `}>
                {day}
                {hasLog && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#f472b6]" />}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-3 pt-3 border-t border-pink-50 flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] text-[#b78597]">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-[#ff7fa1] inline-block"/>经期</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-pink-100 inline-block"/>预测经期</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-purple-100 inline-block"/>卵泡期</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-orange-100 inline-block"/>排卵期</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-sky-100 inline-block"/>黄体期</span>
        </div>

        <p className="mt-2 text-[10px] text-[#c9a0b4]">💡 点击日期标记经期开始，再点结束日期；点击已标记日期可取消</p>
      </SectionCard>

      {/* Daily log */}
      <SectionCard>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-extrabold">📝 今日记录</h2>
          <input type="date" value={logDate} onChange={e => setLogDate(e.target.value)}
            className="text-xs text-[#b78597] border border-pink-100 rounded-xl px-2 py-1 outline-none focus:border-[#ff7fa1]" />
        </div>

        {/* Flow */}
        <div className="mb-3">
          <p className="text-xs font-bold text-[#b78597] mb-1.5">月经量</p>
          <div className="flex gap-2">
            {FLOW_OPTIONS.map(f => (
              <button key={f.v} type="button" onClick={() => updateLog({ flow: todayLog?.flow === f.v ? "" : f.v })}
                className={`flex-1 rounded-2xl py-2 text-sm font-bold border-2 transition ${todayLog?.flow === f.v ? "text-white border-transparent" : "bg-white border-pink-100 text-[#b78597]"}`}
                style={todayLog?.flow === f.v ? { background: f.color, borderColor: f.color } : {}}>
                {f.v}
              </button>
            ))}
            <button key="无" type="button" onClick={() => updateLog({ flow: todayLog?.flow === "无" ? "" : "无" })}
              className={`flex-1 rounded-2xl py-2 text-sm font-bold border-2 transition ${todayLog?.flow === "无" ? "bg-pink-200 text-white border-transparent" : "bg-white border-pink-100 text-[#b78597]"}`}>
              无
            </button>
          </div>
        </div>

        {/* Symptoms */}
        <div className="mb-3">
          <p className="text-xs font-bold text-[#b78597] mb-1.5">症状</p>
          <div className="flex flex-wrap gap-2">
            {SYMPTOM_OPTIONS.map(s => (
              <button key={s} type="button" onClick={() => toggleSymptom(s)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold border transition ${(todayLog?.symptoms||[]).includes(s) ? "bg-[#ff7fa1] text-white border-transparent" : "bg-white border-pink-100 text-[#b78597]"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Mood */}
        <div className="mb-3">
          <p className="text-xs font-bold text-[#b78597] mb-1.5">情绪</p>
          <div className="flex flex-wrap gap-2">
            {MOOD_PERIOD_OPTIONS.map(m => (
              <button key={m} type="button" onClick={() => updateLog({ mood: todayLog?.mood === m ? "" : m })}
                className={`rounded-full px-3 py-1.5 text-xs font-bold border transition ${todayLog?.mood === m ? "bg-[#f472b6] text-white border-transparent" : "bg-white border-pink-100 text-[#b78597]"}`}>
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Note */}
        <textarea value={todayLog?.note || ""} onChange={e => updateLog({ note: e.target.value })}
          placeholder="写点备注…"
          rows={2}
          className="w-full resize-none rounded-2xl border border-pink-100 bg-[#fff8fa] px-4 py-2.5 text-sm outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]" />
      </SectionCard>

      {/* Settings */}
      <SectionCard>
        <h2 className="text-base font-extrabold mb-3">⚙️ 周期设置</h2>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-bold text-[#b78597]">
            平均周期天数
            {autoCalcCycle && <span className="ml-1 text-[#f472b6]">(自动: {autoCalcCycle}天)</span>}
            <input type="number" min={18} max={45} value={period.cycleDays}
              onChange={e => setPeriod(c => ({ ...c, cycleDays: Number(e.target.value)||28 }))}
              className="mt-1.5 w-full rounded-2xl border border-pink-100 bg-[#fff8fa] px-3 py-2 text-sm font-bold outline-none focus:border-[#ff7fa1]" />
          </label>
          <label className="block text-xs font-bold text-[#b78597]">
            经期天数
            <input type="number" min={1} max={10} value={period.periodDays || 5}
              onChange={e => setPeriod(c => ({ ...c, periodDays: Number(e.target.value)||5 }))}
              className="mt-1.5 w-full rounded-2xl border border-pink-100 bg-[#fff8fa] px-3 py-2 text-sm font-bold outline-none focus:border-[#ff7fa1]" />
          </label>
        </div>
        {(period.records||[]).length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-bold text-[#b78597] mb-2">历史记录（{(period.records||[]).length} 次）</p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {[...(period.records||[])].sort((a,b)=>b.startDate.localeCompare(a.startDate)).map(r => (
                <div key={r.id} className="flex items-center justify-between rounded-xl bg-pink-50 px-3 py-2">
                  <span className="text-xs text-berry font-semibold">{r.startDate} → {r.endDate}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#b78597]">
                      {Math.round((new Date(`${r.endDate}T00:00:00`).getTime() - new Date(`${r.startDate}T00:00:00`).getTime()) / 86400000) + 1}天
                    </span>
                    <button type="button" onClick={() => setPeriod(c => ({ ...c, records: c.records.filter(x => x.id !== r.id) }))}
                      className="text-[#fda4af] text-base font-bold hover:text-[#fb7185]">×</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </SectionCard>

      {/* 经期护理指南 */}
      <SectionCard className="relative overflow-hidden">
        <CatMark className="absolute -right-4 bottom-0 text-[90px]" />
        <h2 className="relative text-base font-extrabold mb-4">🌸 经期护理指南</h2>
        <div className="relative space-y-3">

          <div className="rounded-2xl bg-[#fff0f5] px-4 py-3">
            <p className="text-sm font-extrabold text-[#e66086] mb-1.5">🍽 饮食</p>
            <p className="text-xs text-[#9c7886] leading-relaxed">多喝红糖姜茶、热牛奶，多吃含铁食物（瘦肉、菠菜、红枣、猪肝）。避免生冷、寒凉、辛辣食物，少喝咖啡和浓茶。</p>
          </div>

          <div className="rounded-2xl bg-[#fff4f0] px-4 py-3">
            <p className="text-sm font-extrabold text-[#f97316] mb-1.5">🧘 运动</p>
            <p className="text-xs text-[#9c7886] leading-relaxed">以轻度运动为主：散步、瑜伽拉伸、太极。每次 20–30 分钟即可，不要勉强。避免剧烈运动、长时间站立或久坐。</p>
          </div>

          <div className="rounded-2xl bg-[#f5f0ff] px-4 py-3">
            <p className="text-sm font-extrabold text-[#a855f7] mb-1.5">💪 身体</p>
            <p className="text-xs text-[#9c7886] leading-relaxed">注意腹部和腰部保暖，可用暖宝宝或热水袋热敷。保证 8 小时睡眠，避免熬夜。腹痛、腰酸是正常现象，热水泡脚有助缓解。</p>
          </div>

          <div className="rounded-2xl bg-[#f0f8ff] px-4 py-3">
            <p className="text-sm font-extrabold text-[#0ea5e9] mb-1.5">🧴 清洁</p>
            <p className="text-xs text-[#9c7886] leading-relaxed">经期每日温水清洗，避免盆浴，使用温和无香料的清洁产品。及时更换卫生用品，2–4 小时更换一次。</p>
          </div>

          <div className="rounded-2xl bg-[#fff8f0] px-4 py-3">
            <p className="text-sm font-extrabold text-[#f59e0b] mb-1.5">💗 情绪</p>
            <p className="text-xs text-[#9c7886] leading-relaxed">激素波动容易导致情绪低落或易怒，这是完全正常的。听舒缓音乐、看轻松剧集，给自己多一些温柔和耐心。</p>
          </div>

          <div className="rounded-2xl bg-[#fff0f0] px-4 py-3">
            <p className="text-sm font-extrabold text-[#ef4444] mb-1.5">⚠️ 避免</p>
            <p className="text-xs text-[#9c7886] leading-relaxed">冷水洗浴、吃冷饮冰淇淋、喝咖啡浓茶、剧烈运动、熬夜通宵、过度劳累、情绪大起大落。</p>
          </div>

        </div>
      </SectionCard>
    </div>
  );
}

// ─────────────────────────────────────────────
// HabitsPanel
// ─────────────────────────────────────────────

function HabitsPanel({ completedHabits, habitItems, habits, toggleHabit, addHabitItem, deleteHabitItem }: {
  completedHabits: number; habitItems: HabitItem[]; habits: Record<string, boolean>;
  toggleHabit: (id: string) => void; addHabitItem: (item: HabitItem) => void; deleteHabitItem: (id: string) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState(""); const [newHint, setNewHint] = useState(""); const [newIcon, setNewIcon] = useState("⭐");
  const [editMode, setEditMode] = useState(false);

  function handleAdd(e: FormEvent) {
    e.preventDefault(); const t = newTitle.trim(); if (!t) return;
    addHabitItem({ id: `habit-custom-${Date.now()}`, icon: newIcon, title: t, hint: newHint.trim()||"点击打卡", custom: true });
    setNewTitle(""); setNewHint(""); setNewIcon("⭐"); setShowAdd(false);
  }

  return (
    <SectionCard className="relative overflow-hidden">
      <CatMark className="absolute right-0 top-28 text-[160px]" />
      <div className="relative flex items-center justify-between">
        <h2 className="text-lg font-extrabold">今日打卡 <span className="text-[#b78597]">{formatDate(new Date())}</span></h2>
        <div className="flex items-center gap-2">
          <button className={`rounded-full px-3 py-1 text-sm font-bold transition ${editMode ? "bg-[#fff1f6] text-[#e66086]" : "bg-pink-50 text-[#b78597]"}`}
            onClick={() => setEditMode((v) => !v)} type="button">{editMode ? "完成" : "管理"}</button>
          <div className="rounded-full bg-[#ff7fa1] px-3 py-1 text-sm font-bold text-white">{completedHabits}/{habitItems.length}</div>
        </div>
      </div>
      <div className="relative mt-5 divide-y divide-pink-100">
        {habitItems.map((item) => {
          const checked = habits[item.id];
          return (
            <div
              key={item.id}
              className={`flex w-full items-center gap-2 py-3 text-left transition ${editMode ? "cursor-default" : "active:scale-[0.99]"}`}
              role="button"
              tabIndex={editMode ? -1 : 0}
              onClick={() => !editMode && toggleHabit(item.id)}
              onKeyDown={(event) => {
                if (!editMode && (event.key === "Enter" || event.key === " ")) toggleHabit(item.id);
              }}
            >
              <span className="flex flex-1 items-center gap-4">
                <span className="text-4xl">{item.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-lg font-extrabold ${checked && !editMode ? "text-[#c7a4b1] line-through" : ""}`}>{item.title}</span>
                  <span className="block text-sm text-[#b78597]">{checked && !editMode ? "已完成，今天也很棒" : item.hint}</span>
                </span>
              </span>
              {editMode ? (
                <button className="flex h-7 w-7 items-center justify-center rounded-full bg-pink-100 text-[#e66086] text-lg font-bold"
                  onClick={(event) => { event.stopPropagation(); deleteHabitItem(item.id); }} type="button" aria-label={`删除 ${item.title}`}>−</button>
              ) : (
                <span className={`pointer-events-none flex h-7 w-7 items-center justify-center rounded-full border-2 ${checked ? "border-[#ff7fa1] bg-[#ff7fa1] text-white" : "border-pink-200 bg-white"}`}>
                  {checked ? "✓" : ""}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <button className="relative mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-pink-200 py-3 text-sm font-bold text-[#c9a0b4] transition hover:border-[#ff7fa1] hover:text-[#e66086]"
        onClick={() => setShowAdd((v) => !v)} type="button">
        <span className="text-lg">{showAdd ? "−" : "+"}</span>{showAdd ? "收起" : "添加自定义习惯"}
      </button>
      {showAdd && (
        <form className="relative mt-3 space-y-3 rounded-2xl bg-pink-50/60 p-4" onSubmit={handleAdd}>
          <div>
            <p className="mb-2 text-sm font-bold text-[#b78597]">选择图标</p>
            <div className="flex flex-wrap gap-2">
              {HABIT_ICON_OPTIONS.map((ico) => (
                <button key={ico} className={`h-9 w-9 rounded-xl text-xl transition ${newIcon===ico ? "bg-[#ff7fa1] ring-2 ring-[#ff7fa1]/50" : "bg-white ring-1 ring-pink-100"}`}
                  onClick={() => setNewIcon(ico)} type="button">{ico}</button>
              ))}
            </div>
          </div>
          <input className="w-full rounded-2xl border border-pink-100 bg-white px-4 py-2 text-base font-bold outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]"
            placeholder="习惯名称（必填）" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          <input className="w-full rounded-2xl border border-pink-100 bg-white px-4 py-2 text-sm outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]"
            placeholder="提示语（选填）" value={newHint} onChange={(e) => setNewHint(e.target.value)} />
          <button className="w-full rounded-2xl bg-[#ff7fa1] py-2.5 text-sm font-extrabold text-white" type="submit">确认添加</button>
        </form>
      )}
    </SectionCard>
  );
}

// ─────────────────────────────────────────────
// TodosPanel
// ─────────────────────────────────────────────

function TodosPanel({ addTodo, deleteTodo, setTodoTag, setTodoText, todoTag, todos, todoText, toggleTodo }: {
  addTodo: (e: FormEvent<HTMLFormElement>) => void; deleteTodo: (id: string) => void;
  setTodoTag: (tag: Todo["tag"]) => void; setTodoText: (t: string) => void;
  todoTag: Todo["tag"]; todos: Todo[]; todoText: string; toggleTodo: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <SectionCard>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">待办事项</h2>
          <span className="rounded-full bg-[#ff7fa1] px-3 py-1 text-sm font-bold text-white">+</span>
        </div>
        <form className="mt-4 space-y-3" onSubmit={addTodo}>
          <input className="w-full rounded-2xl border border-pink-100 bg-[#fff8fa] px-4 py-3 text-base font-bold outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]"
            onChange={(e) => setTodoText(e.target.value)} placeholder="新增一件想照顾的小事" value={todoText} />
          <div className="flex gap-2">
            {(["普通","重要","紧急"] as const).map((tag) => (
              <button key={tag} className={`flex-1 rounded-full px-3 py-2 text-sm font-bold ${todoTag===tag ? "bg-[#ff7fa1] text-white" : "bg-[#fff1f6] text-[#b78597]"}`}
                onClick={() => setTodoTag(tag)} type="button">{tag}</button>
            ))}
          </div>
          <button className="w-full rounded-2xl bg-[#ff7fa1] py-3 text-base font-extrabold text-white shadow-soft" type="submit">添加</button>
        </form>
      </SectionCard>
      <SectionCard className="relative overflow-hidden">
        <CatMark className="absolute -right-2 bottom-2 text-[110px]" />
        <div className="relative divide-y divide-pink-100">
          {todos.length === 0 ? (
            <div className="py-10 text-center font-bold text-[#b78597]">暂无待办</div>
          ) : todos.map((todo) => (
            <div key={todo.id} className="flex items-center gap-3 py-4">
              <button aria-label={`${todo.completed?"取消完成":"完成"} ${todo.title}`}
                className={`h-8 w-8 rounded-full border-2 ${todo.completed ? "border-[#ff7fa1] bg-[#ff7fa1] text-white" : "border-pink-200 bg-white"}`}
                onClick={() => toggleTodo(todo.id)} type="button">{todo.completed?"✓":""}</button>
              <div className="min-w-0 flex-1">
                <div className={`truncate text-base font-extrabold ${todo.completed?"text-[#c7a4b1] line-through":""}`}>{todo.title}</div>
                <span className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-bold ${todo.tag==="紧急"?"bg-[#fff1bf] text-[#a27723]":todo.tag==="重要"?"bg-[#ffe0e6] text-[#d85f7e]":"bg-[#fff1f6] text-[#b78597]"}`}>{todo.tag}</span>
              </div>
              <button aria-label={`删除 ${todo.title}`} className="rounded-full px-3 py-2 text-xl font-bold text-[#b78597]" onClick={() => deleteTodo(todo.id)} type="button">×</button>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

// ─────────────────────────────────────────────
// MoodPanel — 心情记录
// ─────────────────────────────────────────────

function MoodPanel({ entries, todayMood, onSave, dayKey }: {
  entries: MoodEntry[]; todayMood?: MoodEntry; onSave: (e: MoodEntry) => void; dayKey: string;
}) {
  const [selectedEmoji, setSelectedEmoji] = useState(todayMood?.emoji ?? "");
  const [selectedLabel, setSelectedLabel] = useState(todayMood?.label ?? "");
  const [note, setNote] = useState(todayMood?.note ?? "");
  const [saved, setSaved] = useState(false);

  function handleSave() {
    if (!selectedEmoji) return;
    onSave({ date: dayKey, emoji: selectedEmoji, label: selectedLabel, note: note.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  // Last 7 days
  const last7: Array<{ date: string; entry?: MoodEntry }> = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const ds = d.toISOString().slice(0, 10);
    return { date: ds, entry: entries.find((e) => e.date === ds) };
  });

  return (
    <div className="space-y-5">
      <SectionCard>
        <h2 className="text-lg font-extrabold">💭 今日心情</h2>
        <p className="mt-1 text-sm text-[#b78597]">你今天感觉怎么样？</p>
        <div className="mt-4 grid grid-cols-4 gap-3">
          {MOOD_OPTIONS.map((m) => (
            <button key={m.emoji} type="button"
              onClick={() => { setSelectedEmoji(m.emoji); setSelectedLabel(m.label); }}
              className={`flex flex-col items-center gap-1 rounded-2xl py-3 transition active:scale-95 ${
                selectedEmoji === m.emoji
                  ? "bg-[#ff7fa1] ring-2 ring-[#ff7fa1]/50"
                  : "bg-pink-50 ring-1 ring-pink-100"
              }`}>
              <span className="text-3xl">{m.emoji}</span>
              <span className={`text-xs font-bold ${selectedEmoji === m.emoji ? "text-white" : "text-[#b78597]"}`}>{m.label}</span>
            </button>
          ))}
        </div>
        <textarea
          className="mt-4 w-full resize-none rounded-2xl border border-pink-100 bg-[#fff8fa] px-4 py-3 text-sm outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]"
          placeholder="写几句心里话（选填）…" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="button" onClick={handleSave}
          className={`mt-3 w-full rounded-2xl py-3 text-base font-extrabold text-white shadow-soft transition ${saved ? "bg-[#f9a8c0]" : "bg-[#ff7fa1]"}`}>
          {saved ? "已保存 ✓" : "保存今天的心情"}
        </button>
      </SectionCard>

      {/* 最近7天心情轨迹 */}
      <SectionCard>
        <h2 className="text-base font-extrabold mb-4">📅 最近 7 天</h2>
        <div className="grid grid-cols-7 gap-1 text-center">
          {last7.map(({ date, entry }) => {
            const d = new Date(`${date}T00:00:00`);
            const isToday = date === dayKey;
            return (
              <div key={date} className="flex flex-col items-center gap-1">
                <span className={`text-[10px] font-bold ${isToday ? "text-[#e55f85]" : "text-[#b78597]"}`}>
                  {["日","一","二","三","四","五","六"][d.getDay()]}
                </span>
                <div className={`flex h-10 w-10 items-center justify-center rounded-full text-xl ${
                  isToday ? "ring-2 ring-[#ff7fa1]" : ""
                } ${entry ? "bg-pink-50" : "bg-white ring-1 ring-pink-100"}`}>
                  {entry ? entry.emoji : <span className="text-pink-200 text-sm">·</span>}
                </div>
                <span className={`text-[9px] ${isToday ? "text-[#e55f85] font-bold" : "text-[#c9a0b4]"}`}>
                  {d.getDate()}日
                </span>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* 心情历史 */}
      {entries.length > 0 && (
        <SectionCard className="relative overflow-hidden">
          <CatMark className="absolute -right-2 bottom-2 text-[100px]" />
          <h2 className="relative text-base font-extrabold mb-3">🗒️ 心情日记</h2>
          <div className="relative space-y-3 max-h-72 overflow-y-auto hide-scrollbar">
            {entries.slice(0, 30).map((entry) => (
              <div key={entry.date} className="flex items-start gap-3 rounded-2xl bg-pink-50/60 px-4 py-3">
                <span className="text-3xl mt-0.5">{entry.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-berry">{entry.label}</span>
                    <span className="text-xs text-[#c9a0b4]">{entry.date}</span>
                  </div>
                  {entry.note && <p className="mt-1 text-sm text-[#9c7886] leading-relaxed">{entry.note}</p>}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// CarePanel — AI 恋爱管家
// ─────────────────────────────────────────────

const BODY_OPTIONS: DailyStatus["body"][] = ["舒服", "一般", "不舒服"];
const ENERGY_OPTIONS: DailyStatus["energy"][] = ["满格", "普通", "低电量"];
const STRESS_OPTIONS: DailyStatus["stress"][] = ["轻松", "有点压力", "压力很大"];
const CARE_OPTIONS: DailyStatus["care"][] = ["陪我聊天", "让我休息", "给我惊喜", "抱抱安慰", "帮我分担"];

function CarePanel({ advice, currentPhase, dayKey, status, todayMood, onSaveStatus }: {
  advice: ReturnType<typeof buildCareAdvice>;
  currentPhase: ReturnType<typeof getCurrentPhase>;
  dayKey: string;
  status?: DailyStatus;
  todayMood?: MoodEntry;
  onSaveStatus: (status: DailyStatus) => void;
}) {
  const [body, setBody] = useState<DailyStatus["body"]>(status?.body ?? "一般");
  const [energy, setEnergy] = useState<DailyStatus["energy"]>(status?.energy ?? "普通");
  const [stress, setStress] = useState<DailyStatus["stress"]>(status?.stress ?? "轻松");
  const [care, setCare] = useState<DailyStatus["care"]>(status?.care ?? "陪我聊天");
  const [note, setNote] = useState(status?.note ?? "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setBody(status?.body ?? "一般");
    setEnergy(status?.energy ?? "普通");
    setStress(status?.stress ?? "轻松");
    setCare(status?.care ?? "陪我聊天");
    setNote(status?.note ?? "");
  }, [status?.body, status?.care, status?.energy, status?.note, status?.stress]);

  function handleSave() {
    onSaveStatus({ date: dayKey, body, energy, stress, care, note: note.trim() });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  function OptionGroup<T extends string>({ label, value, options, onChange }: {
    label: string;
    value: T;
    options: T[];
    onChange: (value: T) => void;
  }) {
    return (
      <div>
        <p className="mb-2 text-sm font-bold text-[#b78597]">{label}</p>
        <div className="flex flex-wrap gap-2">
          {options.map((option) => (
            <button
              key={option}
              className={`rounded-full px-3 py-2 text-xs font-bold transition ${value === option ? "bg-[#ff7fa1] text-white shadow-soft" : "bg-[#fff1f6] text-[#b78597] ring-1 ring-pink-100"}`}
              onClick={() => onChange(option)}
              type="button"
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#ff9db7] to-[#ff7fa1] px-5 py-5 text-white shadow-soft">
        <CatMark className="absolute -right-6 -bottom-6 text-[120px] text-white/20" />
        <p className="relative text-xl font-black">💗 AI 恋爱管家</p>
        <p className="relative mt-1 text-sm leading-relaxed text-white/85">
          根据经期、每日状态和心情，自动整理今天该怎么照顾你。
        </p>
        <div className="relative mt-4 rounded-2xl bg-white/20 px-4 py-3">
          <p className="text-xs font-bold text-white/75">今日判断</p>
          <p className="mt-1 text-base font-extrabold">{advice.summary}</p>
        </div>
      </div>

      <SectionCard>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">📝 每日状态</h2>
          <span className="rounded-full bg-[#fff1f6] px-3 py-1 text-xs font-bold text-[#e66086]">
            {status ? "今天已记录" : "今天未记录"}
          </span>
        </div>
        <div className="mt-4 space-y-4">
          <OptionGroup label="身体感觉" value={body} options={BODY_OPTIONS} onChange={setBody} />
          <OptionGroup label="能量状态" value={energy} options={ENERGY_OPTIONS} onChange={setEnergy} />
          <OptionGroup label="压力程度" value={stress} options={STRESS_OPTIONS} onChange={setStress} />
          <OptionGroup label="今天想被怎么照顾" value={care} options={CARE_OPTIONS} onChange={setCare} />
          <textarea
            className="w-full resize-none rounded-2xl border border-pink-100 bg-[#fff8fa] px-4 py-3 text-sm outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]"
            placeholder="补充一句今天的状态，比如：有点累、想安静、想被哄哄…"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button
            className={`w-full rounded-2xl py-3 text-base font-extrabold text-white shadow-soft ${saved ? "bg-[#f9a8c0]" : "bg-[#ff7fa1]"}`}
            onClick={handleSave}
            type="button"
          >
            {saved ? "已保存并同步 ✓" : "保存今日状态"}
          </button>
        </div>
      </SectionCard>

      <SectionCard className="border-l-4 border-[#ff7fa1]">
        <h2 className="text-lg font-extrabold text-[#e66086]">💌 给他的今日建议</h2>
        <div className="mt-4 space-y-3">
          {advice.actions.map((item, index) => (
            <div key={item} className="flex gap-3 rounded-2xl bg-pink-50/70 px-4 py-3">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#ff7fa1] text-xs font-black text-white">{index + 1}</span>
              <p className="text-sm font-semibold leading-relaxed text-berry">{item}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard>
        <h2 className="text-base font-extrabold">🚫 今天尽量避免</h2>
        <div className="mt-3 space-y-2">
          {advice.donts.map((item) => (
            <p key={item} className="rounded-2xl bg-[#fff7ed] px-4 py-3 text-sm font-semibold leading-relaxed text-[#9c6b3d]">
              {item}
            </p>
          ))}
        </div>
      </SectionCard>

      <SectionCard>
        <h2 className="text-base font-extrabold">💬 可以这样说</h2>
        <div className="mt-3 space-y-2">
          {advice.messageIdeas.map((item) => (
            <div key={item} className="rounded-2xl bg-[#fff1f6] px-4 py-3 text-sm font-bold leading-relaxed text-[#e66086]">
              “{item}”
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-center">
          <div className="rounded-2xl bg-white/70 px-3 py-3 ring-1 ring-pink-100">
            <p className="text-xl">{todayMood?.emoji ?? "💭"}</p>
            <p className="mt-1 text-xs font-bold text-[#b78597]">{todayMood ? todayMood.label : "未记录心情"}</p>
          </div>
          <div className="rounded-2xl bg-white/70 px-3 py-3 ring-1 ring-pink-100">
            <p className="text-xl">🗓️</p>
            <p className="mt-1 text-xs font-bold text-[#b78597]">{currentPhase ? currentPhase.phase : "暂无阶段"}</p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

// ─────────────────────────────────────────────
// AnniversaryPanel — 纪念日管理
// ─────────────────────────────────────────────

function AnniversaryPanel({ anniversaries, onAdd, onDelete, loveStartDate }: {
  anniversaries: Anniversary[]; onAdd: (a: Anniversary) => void; onDelete: (id: string) => void; loveStartDate: string;
}) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [icon, setIcon] = useState("💗");
  const [repeat, setRepeat] = useState<"once" | "yearly">("yearly");

  function handleAdd(e: FormEvent) {
    e.preventDefault(); const t = title.trim(); if (!t || !date) return;
    onAdd({ id: `ann-${Date.now()}`, title: t, date, icon, repeat });
    setTitle(""); setDate(""); setIcon("💗"); setRepeat("yearly"); setShowForm(false);
  }

  const sorted = anniversaries
    .map((a) => ({ ...a, ...getAnniversaryDaysLeft(a.date, a.repeat) }))
    .sort((a, b) => {
      const da = a.daysLeft < 0 ? 9999 : a.daysLeft;
      const db = b.daysLeft < 0 ? 9999 : b.daysLeft;
      return da - db;
    });

  return (
    <div className="space-y-5">
      {/* 在一起多少天 */}
      <SectionCard className="text-center relative overflow-hidden">
        <CatMark className="absolute left-1/2 top-0 -translate-x-1/2 text-[100px]" />
        <div className="relative">
          <div className="text-5xl mb-2">💗</div>
          <p className="text-sm text-[#b78597]">我们在一起</p>
          <p className="text-5xl font-black text-[#ff7fa1] my-2">{getLoveDays(loveStartDate)}</p>
          <p className="text-sm text-[#b78597]">天了</p>
          <p className="mt-2 text-xs text-[#c9a0b4]">从 {formatDateFull(loveStartDate)} 开始</p>
        </div>
      </SectionCard>

      {/* 纪念日列表 */}
      <SectionCard>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold">🎀 纪念日</h2>
          <button className="rounded-full bg-[#ff7fa1] px-3 py-1 text-sm font-bold text-white"
            onClick={() => setShowForm((v) => !v)} type="button">{showForm ? "收起" : "+ 添加"}</button>
        </div>

        {showForm && (
          <form className="mb-5 space-y-3 rounded-2xl bg-pink-50/60 p-4" onSubmit={handleAdd}>
            <div>
              <p className="mb-2 text-sm font-bold text-[#b78597]">选择图标</p>
              <div className="flex flex-wrap gap-2">
                {ANNIVERSARY_ICON_OPTIONS.map((ico) => (
                  <button key={ico} type="button"
                    className={`h-9 w-9 rounded-xl text-xl transition ${icon===ico ? "bg-[#ff7fa1] ring-2 ring-[#ff7fa1]/50" : "bg-white ring-1 ring-pink-100"}`}
                    onClick={() => setIcon(ico)}>{ico}</button>
                ))}
              </div>
            </div>
            <input className="w-full rounded-2xl border border-pink-100 bg-white px-4 py-2 text-base font-bold outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]"
              placeholder="纪念日名称（必填）" value={title} onChange={(e) => setTitle(e.target.value)} />
            <input className="w-full rounded-2xl border border-pink-100 bg-white px-4 py-2 text-base font-bold outline-none focus:border-[#ff7fa1]"
              type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <div className="flex gap-2">
              {(["yearly","once"] as const).map((r) => (
                <button key={r} type="button"
                  className={`flex-1 rounded-full px-3 py-2 text-sm font-bold ${repeat===r ? "bg-[#ff7fa1] text-white" : "bg-white ring-1 ring-pink-100 text-[#b78597]"}`}
                  onClick={() => setRepeat(r)}>{r==="yearly" ? "🔁 每年重复" : "📍 仅一次"}</button>
              ))}
            </div>
            <button className="w-full rounded-2xl bg-[#ff7fa1] py-2.5 text-sm font-extrabold text-white" type="submit">确认添加</button>
          </form>
        )}

        <div className="space-y-3">
          {sorted.map((ann) => {
            const isToday = ann.daysLeft === 0;
            const isPast = ann.daysLeft < 0;
            return (
              <div key={ann.id} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${isToday ? "bg-[#fff0f5] ring-2 ring-[#ff7fa1]/40" : "bg-pink-50/60"}`}>
                <span className="text-3xl">{ann.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-berry truncate">{ann.title}</p>
                  <p className="text-xs text-[#c9a0b4] mt-0.5">
                    {formatDateFull(ann.date)}
                    {ann.repeat === "yearly" && ann.yearsCount !== null && ann.yearsCount > 0 && ` · 第 ${ann.yearsCount} 年`}
                    {ann.repeat === "yearly" && <span className="ml-1 text-[#f9a8c0]">🔁</span>}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  {isToday ? (
                    <span className="rounded-full bg-[#ff7fa1] px-3 py-1 text-xs font-bold text-white">🎉 今天</span>
                  ) : isPast ? (
                    <span className="text-xs text-[#c9a0b4]">{Math.abs(ann.daysLeft)}天前</span>
                  ) : (
                    <span className="text-sm font-bold text-[#e55f85]">还有{ann.daysLeft}天</span>
                  )}
                  <button className="ml-2 text-[#c9a0b4] text-lg" onClick={() => onDelete(ann.id)} type="button" aria-label="删除">×</button>
                </div>
              </div>
            );
          })}
          {sorted.length === 0 && <p className="py-8 text-center text-sm text-[#b78597]">还没有纪念日，点击添加一个吧 🎀</p>}
        </div>
      </SectionCard>
    </div>
  );
}

// ─────────────────────────────────────────────
// WishesPanel — 小心愿
// ─────────────────────────────────────────────

const WISH_EMOJI_OPTIONS = ["🍑","🧋","🥺","🤗","🍜","🎬","🌸","💝","🍰","🛍️","💆","🎮","🍕","🥗","🍣","🌙","🎁","💌","🏖️","🎠"];

function WishesPanel({ wishes, notes, onAdd, onDelete, onSend, onReset, onAddNote, onDeleteNote }: {
  wishes: Wish[]; notes: LoveNote[];
  onAdd: (w: Wish) => void; onDelete: (id: string) => void;
  onSend: (id: string) => void; onReset: (id: string) => void;
  onAddNote: (text: string) => void; onDeleteNote: (id: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [newText, setNewText] = useState("");
  const [newEmoji, setNewEmoji] = useState("🥺");
  const [noteText, setNoteText] = useState("");
  const [justSent, setJustSent] = useState<string | null>(null);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const t = newText.trim();
    if (!t) return;
    onAdd({ id: `wish-${Date.now()}`, emoji: newEmoji, text: t, sent: false });
    setNewText(""); setNewEmoji("🥺"); setShowForm(false);
  }

  function handleSend(id: string) {
    onSend(id);
    setJustSent(id);
    setTimeout(() => setJustSent(null), 2000);
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    const text = noteText.trim();
    if (!text) return;
    onAddNote(text);
    setNoteText("");
  }

  const pending = wishes.filter(w => !w.sent);
  const sent = wishes.filter(w => w.sent);

  return (
    <div className="space-y-4">

      {/* Header card */}
      <div className="rounded-[20px] bg-gradient-to-br from-[#ffabc0] to-[#ff7fa1] px-5 py-5 text-white relative overflow-hidden">
        <CatMark className="absolute -right-6 -bottom-4 text-[100px] text-white/20" />
        <p className="text-lg font-black">💌 我想对你说</p>
        <p className="text-white/80 text-xs mt-1">把想说的话、想要的东西发给他，让他知道你的小心思 💕</p>
      </div>

      <SectionCard>
        <h2 className="text-base font-extrabold">💌 悄悄话小纸条</h2>
        <form className="mt-3 flex gap-2" onSubmit={handleAddNote}>
          <input
            className="min-w-0 flex-1 rounded-2xl border border-pink-100 bg-[#fff8fa] px-4 py-3 text-sm outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]"
            placeholder="写一句想让他看到的话"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            maxLength={80}
          />
          <button className="rounded-2xl bg-[#ff7fa1] px-4 text-sm font-extrabold text-white" type="submit">发送</button>
        </form>
        <div className="mt-4 space-y-2">
          {notes.length === 0 ? (
            <p className="py-4 text-center text-sm text-[#b78597]">还没有小纸条，先写一张吧～</p>
          ) : notes.slice(0, 8).map((note) => (
            <div key={note.id} className="flex items-start gap-3 rounded-2xl bg-pink-50/60 px-4 py-3">
              <span className="text-2xl">💌</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-relaxed text-berry">{note.text}</p>
                <p className="mt-1 text-[10px] font-semibold text-[#c9a0b4]">{new Date(note.createdAt).toLocaleString("zh-CN")}</p>
              </div>
              <button className="text-lg font-bold text-[#fda4af]" onClick={() => onDeleteNote(note.id)} type="button">×</button>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Pending wishes */}
      <SectionCard>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-extrabold">🥺 我的小心愿</h2>
          <button type="button" onClick={() => setShowForm(v => !v)}
            className="rounded-full bg-[#ff7fa1] px-3 py-1 text-sm font-bold text-white">
            {showForm ? "收起" : "+ 添加"}
          </button>
        </div>

        {/* Add form */}
        {showForm && (
          <form onSubmit={handleAdd} className="mb-4 rounded-2xl bg-pink-50/60 p-4 space-y-3">
            <div>
              <p className="text-xs font-bold text-[#b78597] mb-2">选个表情</p>
              <div className="flex flex-wrap gap-2">
                {WISH_EMOJI_OPTIONS.map(e => (
                  <button key={e} type="button" onClick={() => setNewEmoji(e)}
                    className={`h-9 w-9 rounded-xl text-xl transition ${newEmoji === e ? "bg-[#ff7fa1] ring-2 ring-[#ff7fa1]/50" : "bg-white ring-1 ring-pink-100"}`}>
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <input
              className="w-full rounded-2xl border border-pink-100 bg-white px-4 py-2.5 text-sm outline-none placeholder:text-[#d9a6b7] focus:border-[#ff7fa1]"
              placeholder="写下你想说的话…"
              value={newText}
              onChange={e => setNewText(e.target.value)}
              maxLength={50}
            />
            <button type="submit" className="w-full rounded-2xl bg-[#ff7fa1] py-2.5 text-sm font-extrabold text-white">
              添加心愿
            </button>
          </form>
        )}

        {/* Wish list */}
        {pending.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#b78597]">还没有心愿，添加一个吧～</p>
        ) : (
          <div className="space-y-2">
            {pending.map(w => (
              <div key={w.id} className="flex items-center gap-3 rounded-2xl bg-pink-50/60 px-4 py-3">
                <span className="text-3xl flex-shrink-0">{w.emoji}</span>
                <p className="flex-1 text-sm font-semibold text-berry min-w-0">{w.text}</p>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button type="button" onClick={() => handleSend(w.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${justSent === w.id ? "bg-green-400 text-white" : "bg-[#ff7fa1] text-white active:scale-95"}`}>
                    {justSent === w.id ? "已发 ✓" : "发送 💌"}
                  </button>
                  <button type="button" onClick={() => onDelete(w.id)}
                    className="text-[#fda4af] text-lg font-bold">×</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* Sent wishes */}
      {sent.length > 0 && (
        <SectionCard>
          <h2 className="text-base font-extrabold mb-3">✅ 已发出的心愿</h2>
          <div className="space-y-2">
            {sent.map(w => (
              <div key={w.id} className="flex items-center gap-3 rounded-2xl bg-green-50 px-4 py-3">
                <span className="text-3xl flex-shrink-0">{w.emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#9c7886] line-through">{w.text}</p>
                  {w.sentAt && <p className="text-[10px] text-[#c9a0b4] mt-0.5">发送于 {w.sentAt}</p>}
                </div>
                <button type="button" onClick={() => onReset(w.id)}
                  className="text-xs text-[#c9a0b4] font-bold flex-shrink-0">撤回</button>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* Sweet reminder */}
      <div className="rounded-[18px] bg-white/60 ring-1 ring-pink-100 px-5 py-4 text-center">
        <p className="text-2xl mb-1">💗</p>
        <p className="text-sm font-bold text-[#b78597]">勇敢说出你的小心思</p>
        <p className="text-xs text-[#c9a0b4] mt-1">他会很开心知道你在想什么的～</p>
      </div>

    </div>
  );
}

// ─────────────────────────────────────────────
// MapPanel — 位置与距离
// ─────────────────────────────────────────────

function MapPanel({
  deviceId,
  myLocation,
  partnerLocation,
  roomCode,
  setMyLocation,
}: {
  deviceId: string;
  myLocation: LocationPoint | null;
  partnerLocation: LocationPoint | null;
  roomCode: string;
  setMyLocation: React.Dispatch<React.SetStateAction<LocationPoint | null>>;
}) {
  const [watching, setWatching] = useState(false);
  const [message, setMessage] = useState("");
  const watchIdRef = useRef<number | null>(null);
  const distance = myLocation && partnerLocation ? getDistanceKm(myLocation, partnerLocation) : null;
  const center = myLocation ?? partnerLocation;
  const mapSrc = center
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${center.longitude - 0.03}%2C${center.latitude - 0.02}%2C${center.longitude + 0.03}%2C${center.latitude + 0.02}&layer=mapnik&marker=${center.latitude}%2C${center.longitude}`
    : "";

  function stopWatching() {
    if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    watchIdRef.current = null;
    setWatching(false);
  }

  function startWatching() {
    if (!("geolocation" in navigator)) {
      setMessage("这个浏览器不支持定位");
      return;
    }
    setMessage("正在获取定位");
    const label = clientConfig.girlName || clientConfig.appName;
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setMyLocation({
          deviceId: deviceId || "local-device",
          label,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          updatedAt: new Date().toISOString(),
        });
        setWatching(true);
        setMessage(clientConfig.sync.enabled ? "位置同步中" : "已显示本机位置");
      },
      () => {
        setMessage("定位失败，请检查浏览器定位权限");
        setWatching(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 },
    );
  }

  useEffect(() => () => stopWatching(), []);

  return (
    <div className="space-y-5">
      <SectionCard>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">📍 两人位置</h2>
            <p className="mt-1 text-sm font-semibold text-[#b78597]">
              {clientConfig.sync.enabled ? `房间 ${roomCode} · 实时同步` : "当前只显示本机位置"}
            </p>
          </div>
          <button
            className={`rounded-2xl px-4 py-2 text-sm font-extrabold text-white shadow-soft ${watching ? "bg-[#9c7886]" : "bg-[#ff7fa1]"}`}
            onClick={watching ? stopWatching : startWatching}
            type="button"
          >
            {watching ? "停止定位" : "开启定位"}
          </button>
        </div>
        {message && <p className="mt-3 rounded-2xl bg-pink-50 px-4 py-2 text-xs font-bold text-[#b78597]">{message}</p>}
        {!clientConfig.sync.enabled && (
          <p className="mt-3 rounded-2xl bg-[#fff7ed] px-4 py-3 text-xs font-semibold leading-relaxed text-[#9c6b3d]">
            云同步未开启，位置不会发送到双人房间。开启定位后，地图服务会接收展示地图所需的位置。
          </p>
        )}
      </SectionCard>

      <SectionCard className="overflow-hidden p-0">
        {center ? (
          <iframe
            className="h-72 w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer"
            src={mapSrc}
            title="位置地图"
          />
        ) : (
          <div className="flex h-72 flex-col items-center justify-center bg-pink-50/70 px-6 text-center">
            <div className="text-5xl">🗺️</div>
            <p className="mt-3 text-sm font-bold text-[#b78597]">开启定位后显示地图</p>
          </div>
        )}
      </SectionCard>

      <div className="grid grid-cols-2 gap-3">
        <LocationCard title="我的位置" point={myLocation} fallback="未开启定位" />
        <LocationCard title="对方位置" point={partnerLocation} fallback={clientConfig.sync.enabled ? "等待对方上线" : "云同步未开启"} />
      </div>

      <SectionCard className="text-center">
        <p className="text-sm font-bold text-[#b78597]">当前距离</p>
        <p className="mt-2 text-3xl font-black text-[#ff7fa1]">
          {distance === null ? "暂无数据" : formatDistance(distance)}
        </p>
      </SectionCard>
    </div>
  );
}

function LocationCard({ title, point, fallback }: { title: string; point: LocationPoint | null; fallback: string }) {
  return (
    <SectionCard className="p-4">
      <p className="text-xs font-bold text-[#b78597]">{title}</p>
      {point ? (
        <>
          <p className="mt-1 text-sm font-extrabold text-berry">{point.label}</p>
          <p className="mt-1 text-[10px] font-semibold text-[#c9a0b4]">
            {point.latitude.toFixed(4)}, {point.longitude.toFixed(4)}
          </p>
          <p className="mt-1 text-[10px] font-semibold text-[#c9a0b4]">
            {new Date(point.updatedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm font-bold text-[#c9a0b4]">{fallback}</p>
      )}
    </SectionCard>
  );
}
