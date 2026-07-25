import { describe, expect, it } from "vitest";

import {
  filtrarPorRango,
  groupByMonth,
  movingAverage,
  withDeltas,
} from "./weighins";

/** Atajo: un pesaje en la fecha dada, a mediodía UTC como los guarda la app. */
const p = (fecha: string, weightKg: number) => ({
  date: new Date(`${fecha}T12:00:00.000Z`),
  weightKg,
});

describe("movingAverage", () => {
  it("no calcula media con un solo punto en la ventana", () => {
    // Un punto suelto no tiene media: devolver su propio peso lo haría pasar
    // por tendencia.
    expect(movingAverage([p("2026-07-01", 80)])[0].media).toBeNull();
  });

  it("promedia los pesajes que caen dentro de la ventana", () => {
    const r = movingAverage([
      p("2026-07-01", 80),
      p("2026-07-03", 82),
      p("2026-07-05", 84),
    ]);
    expect(r[0].media).toBeNull();
    expect(r[1].media).toBe(81);
    expect(r[2].media).toBe(82);
  });

  it("deja hueco cuando el salto supera la ventana", () => {
    // Con 2–3 pesajes por semana, un viaje o una semana floja produce esto de
    // verdad: la media debe interrumpirse, no inventar continuidad.
    const r = movingAverage([p("2026-07-01", 80), p("2026-08-15", 78)]);
    expect(r[0].media).toBeNull();
    expect(r[1].media).toBeNull();
  });

  it("incluye el borde exacto de la ventana", () => {
    const r = movingAverage([p("2026-07-01", 80), p("2026-07-08", 82)]);
    expect(r[1].media).toBe(81);
  });

  it("excluye lo que queda justo fuera de la ventana", () => {
    const r = movingAverage([p("2026-07-01", 80), p("2026-07-09", 82)]);
    expect(r[1].media).toBeNull();
  });

  it("ordena la entrada desordenada antes de calcular", () => {
    const r = movingAverage([p("2026-07-05", 84), p("2026-07-01", 80)]);
    expect(r.map((x) => x.weightKg)).toEqual([80, 84]);
    expect(r[1].media).toBe(82);
  });

  it("no muta la lista recibida", () => {
    const entrada = [p("2026-07-05", 84), p("2026-07-01", 80)];
    movingAverage(entrada);
    expect(entrada[0].weightKg).toBe(84);
  });

  it("con lista vacía devuelve lista vacía", () => {
    expect(movingAverage([])).toEqual([]);
  });
});

describe("withDeltas", () => {
  it("el pesaje más antiguo no tiene variación", () => {
    expect(withDeltas([p("2026-07-01", 80)])[0].delta).toBeNull();
  });

  it("calcula la variación respecto al anterior", () => {
    const r = withDeltas([
      p("2026-07-01", 80),
      p("2026-07-03", 81.5),
      p("2026-07-05", 80.5),
    ]);
    expect(r[0].delta).toBeNull();
    expect(r[1].delta).toBeCloseTo(1.5);
    expect(r[2].delta).toBeCloseTo(-1);
  });
});

describe("groupByMonth", () => {
  it("agrupa por mes, lo más reciente primero", () => {
    const r = groupByMonth([
      p("2026-06-28", 80),
      p("2026-07-02", 81),
      p("2026-07-20", 82),
    ]);
    expect(r.map((g) => g.clave)).toEqual(["2026-07", "2026-06"]);
    expect(r[0].pesajes.map((x) => x.weightKg)).toEqual([82, 81]);
  });

  it("separa el mismo mes de años distintos", () => {
    const r = groupByMonth([p("2025-07-01", 80), p("2026-07-01", 81)]);
    expect(r.map((g) => g.clave)).toEqual(["2026-07", "2025-07"]);
  });

  it("con lista vacía devuelve lista vacía", () => {
    expect(groupByMonth([])).toEqual([]);
  });
});

describe("filtrarPorRango", () => {
  const ahora = new Date("2026-07-24T12:00:00.000Z");

  it("recorta a los últimos 30 días", () => {
    const r = filtrarPorRango(
      [p("2026-05-01", 80), p("2026-07-20", 82)],
      "30d",
      ahora,
    );
    expect(r.map((x) => x.weightKg)).toEqual([82]);
  });

  it("'todo' no recorta nada", () => {
    const r = filtrarPorRango(
      [p("2020-01-01", 80), p("2026-07-20", 82)],
      "todo",
      ahora,
    );
    expect(r).toHaveLength(2);
  });
});
