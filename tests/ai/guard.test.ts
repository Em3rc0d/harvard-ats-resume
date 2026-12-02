import { describe, expect, it } from "vitest";
import { introducesNewFacts } from "@/lib/ai/guard";

describe("introducesNewFacts", () => {
  it("allows rewording and recapitalizing existing words", () => {
    expect(introducesNewFacts("hacía dashboards en power bi para el área comercial", "Diseñé dashboards en Power BI para el área comercial.")).toBe(false);
  });
  it("flags a new percentage", () => {
    expect(introducesNewFacts("hacía dashboards", "Diseñé dashboards que aumentaron ventas en 40%.")).toBe(true);
  });
  it("flags a new proper noun", () => {
    expect(introducesNewFacts("hacía dashboards", "Diseñé dashboards en Google.")).toBe(true);
  });
  it("flags a new year", () => {
    expect(introducesNewFacts("hacía dashboards", "Desde 2023 diseñé dashboards.")).toBe(true);
  });
  it("keeps numbers that were already there", () => {
    expect(introducesNewFacts("atendí soporte para 3 tiendas", "Resolví incidencias de soporte para 3 tiendas.")).toBe(false);
  });
  it("ignores accents when comparing", () => {
    expect(introducesNewFacts("trabaje en peru con sql", "Trabajé en Perú con SQL.")).toBe(false);
  });
});
