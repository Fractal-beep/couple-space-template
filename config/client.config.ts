// ─────────────────────────────────────────────────────────────
// client.config.ts — customer-facing template settings
// ─────────────────────────────────────────────────────────────
// For each customer copy of the template, edit this file first.
// Theme options: "kitty", "kuromi", "korean", "minimal".

export type AppTheme = "kitty" | "kuromi" | "korean" | "minimal";

type SeedTodo = {
  id: string;
  title: string;
  completed: boolean;
  tag: "重要" | "紧急" | "普通";
};

type SeedAnniversary = {
  id: string;
  title: string;
  date: string;
  icon: string;
  repeat: "yearly" | "once";
};

type SeedHabit = {
  id: string;
  icon: string;
  title: string;
  hint: string;
};

type SeedWish = {
  id: string;
  emoji: string;
  text: string;
  sent: boolean;
};

export type ClientConfig = {
  theme: AppTheme;
  appName: string;
  appTitle: string;
  appDescription: string;
  girlName: string;
  boyName: string;
  anniversaryDate: string;
  customMessage: string;
  avatar: string;
  assets: {
    appIcon: string;
    backgrounds: {
      home: string;
      weather: string;
      period: string;
      tasks: string;
      todos: string;
      anniversary: string;
      map: string;
    };
  };
  pet: {
    enabled: boolean;
    name: string;
    color: string;
    floatingDefault: boolean;
  };
  weatherLocation: {
    city: string;
    latitude: number;
    longitude: number;
  };
  sync: {
    enabled: boolean;
    supabaseUrl: string;
    supabaseAnonKey: string;
    roomCode: string;
  };
  defaults: {
    todos: SeedTodo[];
    anniversaries: SeedAnniversary[];
    habits: SeedHabit[];
    wishes: SeedWish[];
  };
};

export const clientConfig: ClientConfig = {
  theme: "kitty",
  appName: "小红空间",
  appTitle: "小红空间",
  appDescription: "粉色 INS 风情侣关怀网页 App 模板",
  girlName: "小明",
  boyName: "小红",
  anniversaryDate: "",
  customMessage: "今天也要好好爱你",
  avatar: "/icons/white-icon-192.png",
  assets: {
    appIcon: "/icons/white-icon-192.png",
    backgrounds: {
      home: "",
      weather: "",
      period: "",
      tasks: "",
      todos: "",
      anniversary: "",
      map: "",
    },
  },
  pet: {
    enabled: true,
    name: "小猫",
    color: "#fff3e8",
    floatingDefault: false,
  },
  weatherLocation: {
    city: "实时定位",
    latitude: 0,
    longitude: 0,
  },
  sync: {
    enabled: false,
    supabaseUrl: "",
    supabaseAnonKey: "",
    roomCode: "",
  },
  defaults: {
    todos: [
      { id: "todo-1", title: "买一束粉色小花", completed: false, tag: "重要" },
      { id: "todo-2", title: "晚上发一句晚安", completed: false, tag: "普通" },
    ],
    anniversaries: [],
    habits: [
      { id: "water", icon: "💧", title: "喝水", hint: "今天也要认真补水" },
      { id: "fruit", icon: "🍎", title: "吃水果", hint: "给身体一点甜甜能量" },
      { id: "sleep", icon: "😴", title: "睡觉时间", hint: "晚上早点休息" },
      { id: "skin", icon: "🧴", title: "认真护肤", hint: "温柔照顾自己" },
      { id: "chores", icon: "🏠", title: "做家务", hint: "小步整理也很棒" },
      { id: "stretch", icon: "🧘", title: "拉伸放松", hint: "舒展肩颈和腰背" },
      { id: "vitamin", icon: "💊", title: "补充维C", hint: "记得按需补充" },
      { id: "walk", icon: "🚶", title: "散步", hint: "出去走走换个心情" },
      { id: "read", icon: "📖", title: "阅读", hint: "留一点安静时间" },
    ],
    wishes: [
      { id: "w1", emoji: "🍑", text: "想吃甜甜的小蛋糕～", sent: false },
      { id: "w2", emoji: "🧋", text: "想喝奶茶了，给我点一杯嘛～", sent: false },
      { id: "w3", emoji: "🥺", text: "想你了，快来陪我～", sent: false },
      { id: "w4", emoji: "🤗", text: "想抱抱你，快点回来～", sent: false },
      { id: "w5", emoji: "🍜", text: "想吃好吃的，带我出去嘛～", sent: false },
      { id: "w6", emoji: "🎬", text: "想看电影，陪我去嘛～", sent: false },
    ],
  },
};
