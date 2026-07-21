import { RailName } from "../types";
import { RailAdapter } from "./rail.interface";
import { MtnMomoAdapter } from "./mtn-momo/mtn-momo.adapter";
import { ZainMgurushAdapter } from "./zain-mgurush/zain.adapter";
import { EcobankAdapter } from "./ecobank/ecobank.adapter";
import { StanbicAdapter } from "./stanbic/stanbic.adapter";
import { EquityAdapter } from "./equity/equity.adapter";
import { AfrilandAdapter } from "./afriland/afriland.adapter";

/**
 * Single source of truth for "which rails exist". To add a new rail:
 *   1. Write a class in src/rails/<rail-name>/ implementing RailAdapter.
 *   2. Instantiate and register it here.
 * Nothing in orchestration/ or webhooks/ needs to change.
 */
export const railRegistry: Record<RailName, RailAdapter> = {
  mtn_momo: new MtnMomoAdapter(),
  zain_mgurush: new ZainMgurushAdapter(),
  ecobank: new EcobankAdapter(),
  stanbic: new StanbicAdapter(),
  equity: new EquityAdapter(),
  afriland: new AfrilandAdapter(),
};

export function getRail(name: RailName): RailAdapter {
  return railRegistry[name];
}

export function listAvailableRails(): RailAdapter[] {
  return Object.values(railRegistry).filter((rail) => rail.isAvailable());
}
