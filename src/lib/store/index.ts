import { servicesMode } from "../env";
import { createMemoryStores } from "./memory";
import { createSupabaseStores } from "./supabase";
import type { Stores } from "./types";

const globalStores = globalThis as unknown as { __cvengineStores?: Stores; __cvengineMode?: string };

/** One shared store per process; in-memory in mock mode (survives Next dev hot reloads via globalThis). */
export function getStores(): Stores {
  const mode = servicesMode();
  if (!globalStores.__cvengineStores || globalStores.__cvengineMode !== mode) {
    globalStores.__cvengineStores = mode === "mock" ? createMemoryStores() : createSupabaseStores();
    globalStores.__cvengineMode = mode;
  }
  return globalStores.__cvengineStores;
}
