"use client";

import { createClient } from "@supabase/supabase-js";
import { clientConfig } from "@/config/client.config";

export type RoomMessage =
  | { type: "join"; userId: string }
  | { type: "hello"; userId: string; isHost: boolean }
  | { type: "state"; userId: string; state: unknown }
  | { type: "answer"; userId: string; role: "A" | "B"; value: string }
  | { type: "next"; userId: string; state: unknown }
  | { type: "judge"; userId: string; state: unknown }
  | { type: "request_state"; userId: string };

let supabaseClient: ReturnType<typeof createClient> | null = null;

function getSupabase() {
  if (!supabaseClient) {
    supabaseClient = createClient(clientConfig.sync.supabaseUrl, clientConfig.sync.supabaseAnonKey);
  }
  return supabaseClient;
}

export function createRoom(coupleId: string, onMessage: (payload: RoomMessage) => void) {
  const supabase = getSupabase();
  const channel = supabase.channel(`couple:${coupleId}`, {
    config: { broadcast: { self: false } },
  });

  channel.on("broadcast", { event: "game" }, ({ payload }) => onMessage(payload as RoomMessage));
  channel.subscribe();

  return {
    send: (payload: RoomMessage) => channel.send({ type: "broadcast", event: "game", payload }),
    leave: () => {
      supabase.removeChannel(channel);
    },
  };
}
