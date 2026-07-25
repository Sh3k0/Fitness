import { describe, expect, it } from "vitest";

import { weighInSchema } from "./validation";

const base = { date: "2026-07-24", weightKg: "80" };

describe("weighInSchema", () => {
  it("acepta la coma decimal que escribe el usuario", () => {
    const r = weighInSchema.parse({ ...base, weightKg: "82,5" });
    expect(r.weightKg).toBe(82.5);
  });

  it("acepta también el punto", () => {
    expect(weighInSchema.parse({ ...base, weightKg: "82.5" }).weightKg).toBe(
      82.5,
    );
  });

  it("trata el campo opcional vacío como ausente, no como cero", () => {
    // Anotar 0 % de grasa y no haberlo anotado no son lo mismo.
    const r = weighInSchema.parse({ ...base, bodyFatPct: "" });
    expect(r.bodyFatPct).toBeUndefined();
  });

  it("guarda la fecha a mediodía UTC para que no salte de día", () => {
    const r = weighInSchema.parse(base);
    expect(r.date.toISOString()).toBe("2026-07-24T12:00:00.000Z");
  });

  it("exige el peso", () => {
    expect(weighInSchema.safeParse({ date: "2026-07-24" }).success).toBe(false);
  });

  it("rechaza un peso de cero o negativo", () => {
    expect(
      weighInSchema.safeParse({ ...base, weightKg: "0" }).success,
    ).toBe(false);
    expect(
      weighInSchema.safeParse({ ...base, weightKg: "-5" }).success,
    ).toBe(false);
  });

  it("rechaza texto donde va un número", () => {
    const r = weighInSchema.safeParse({ ...base, weightKg: "ochenta" });
    expect(r.success).toBe(false);
  });

  it("rechaza un porcentaje por encima de 100", () => {
    expect(
      weighInSchema.safeParse({ ...base, bodyFatPct: "120" }).success,
    ).toBe(false);
  });

  it("acepta un peso alto pero posible", () => {
    // Los rangos rechazan lo imposible, no lo improbable.
    expect(weighInSchema.safeParse({ ...base, weightKg: "180" }).success).toBe(
      true,
    );
  });

  it("exige entero en metabolismo basal y edad metabólica", () => {
    expect(weighInSchema.safeParse({ ...base, bmr: "1750,5" }).success).toBe(
      false,
    );
    expect(weighInSchema.safeParse({ ...base, bmr: "1750" }).success).toBe(true);
  });

  it("acepta el pesaje completo de la báscula", () => {
    const r = weighInSchema.parse({
      date: "2026-07-24",
      weightKg: "82,4",
      bodyFatPct: "18,3",
      muscleMassKg: "63,1",
      boneMassKg: "3,2",
      waterPct: "55,8",
      visceralFat: "7",
      bmr: "1780",
      bmi: "24,1",
      proteinPct: "19,2",
      metabolicAge: "29",
      note: "en ayunas",
    });
    expect(r.weightKg).toBe(82.4);
    expect(r.bmr).toBe(1780);
    expect(r.note).toBe("en ayunas");
  });

  it("descarta una nota en blanco", () => {
    expect(weighInSchema.parse({ ...base, note: "   " }).note).toBeUndefined();
  });
});
