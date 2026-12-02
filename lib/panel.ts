import "server-only";
import { getDb } from "./db";
import { isDbConfigured } from "./env";
import { PANEL_EMPTY, parsePanel, type PanelSettings } from "./panel-css";

type PanelDoc = PanelSettings & { _id: string; updatedAt: Date; updatedBy: string };

// Read on every page (root layout), so keep a short per-instance cache.
// A failed read is cached too, so a down database doesn't slow every page by the 6 s timeout.
const TTL = 30_000;
const g = globalThis as unknown as { _rcPanel?: { at: number; value: PanelSettings } };

export async function getPanelSettings(): Promise<PanelSettings> {
  if (g._rcPanel && Date.now() - g._rcPanel.at < TTL) return g._rcPanel.value;
  let value = PANEL_EMPTY;
  if (isDbConfigured()) {
    try {
      const doc = await (await getDb()).collection<PanelDoc>("panel_settings").findOne({ _id: "panel" });
      const parsed = parsePanel(doc ?? {});
      value = parsed.ok ? parsed.value : PANEL_EMPTY;
    } catch (err) {
      console.error("[panel] read failed:", (err as Error).message);
    }
  }
  g._rcPanel = { at: Date.now(), value };
  return value;
}

export async function savePanelSettings(value: PanelSettings, by: string) {
  await (await getDb())
    .collection<PanelDoc>("panel_settings")
    .updateOne({ _id: "panel" }, { $set: { ...value, updatedAt: new Date(), updatedBy: by } }, { upsert: true });
  g._rcPanel = { at: Date.now(), value };
}
