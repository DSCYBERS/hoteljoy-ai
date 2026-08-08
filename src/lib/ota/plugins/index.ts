// Plugin auto-discovery. Any file matching src/lib/ota/plugins/*.plugin.ts that
// exports `connector` is registered automatically — no core file has to change
// when a new partner is added.
import type { OtaConnector } from "../connector-types";

const modules = import.meta.glob<{ connector: OtaConnector }>("./*.plugin.ts", { eager: true });

export const pluginConnectors: Record<string, OtaConnector> = Object.fromEntries(
  Object.values(modules)
    .map((m) => m.connector)
    .filter((c): c is OtaConnector => Boolean(c?.slug))
    .map((c) => [c.slug, c]),
);

export function pluginSlugs() {
  return Object.keys(pluginConnectors);
}
