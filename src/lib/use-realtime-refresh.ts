import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type RealtimeStatus = "connecting" | "live" | "offline";

/**
 * Subscribes to Postgres change events for the given tables and invalidates the
 * matching React Query keys, so screens reflect channel activity as it happens
 * instead of waiting for the next poll. The poll intervals stay in place as a
 * fallback for when the websocket cannot connect.
 */
export function useRealtimeRefresh(
  channelName: string,
  tables: readonly string[],
  queryKeys: readonly (readonly string[])[],
): RealtimeStatus {
  const qc = useQueryClient();
  const [status, setStatus] = useState<RealtimeStatus>("connecting");
  const tablesKey = tables.join("|");
  const keysKey = queryKeys.map((key) => key.join("/")).join("|");

  useEffect(() => {
    if (typeof window === "undefined") return;
    setStatus("connecting");
    const channel = supabase.channel(`live:${channelName}`);

    for (const table of tables) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, () => {
        for (const key of queryKeys) void qc.invalidateQueries({ queryKey: key });
      });
    }

    channel.subscribe((s) => {
      setStatus(s === "SUBSCRIBED" ? "live" : s === "CHANNEL_ERROR" || s === "TIMED_OUT" ? "offline" : "connecting");
    });

    return () => {
      void supabase.removeChannel(channel);
    };
    // tables/queryKeys are re-created per render; their contents drive the keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelName, tablesKey, keysKey, qc]);

  return status;
}
