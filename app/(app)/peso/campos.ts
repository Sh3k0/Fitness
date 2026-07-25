/**
 * Los campos de la báscula, en el orden en que la Xiaomi los muestra en su
 * pantalla. El orden importa: se rellenan de arriba abajo copiando lo que pone
 * la báscula, y cualquier reordenación obliga a saltar de un lado a otro.
 */
/** Las métricas que guarda la báscula, tal como se llaman en el modelo. */
export type MetricaNombre =
  | "weightKg"
  | "bodyFatPct"
  | "muscleMassKg"
  | "boneMassKg"
  | "waterPct"
  | "visceralFat"
  | "bmr"
  | "bmi"
  | "proteinPct"
  | "metabolicAge";

export type Campo = {
  nombre: MetricaNombre;
  etiqueta: string;
  unidad?: string;
  /** Los enteros piden teclado numérico sin coma. */
  entero?: boolean;
};

export const CAMPO_PESO: Campo = {
  nombre: "weightKg",
  etiqueta: "Peso",
  unidad: "kg",
};

/** Los diez opcionales. Solo el peso es obligatorio. */
export const CAMPOS_OPCIONALES: Campo[] = [
  { nombre: "bodyFatPct", etiqueta: "Grasa corporal", unidad: "%" },
  { nombre: "muscleMassKg", etiqueta: "Masa muscular", unidad: "kg" },
  { nombre: "boneMassKg", etiqueta: "Masa ósea", unidad: "kg" },
  { nombre: "waterPct", etiqueta: "Agua", unidad: "%" },
  { nombre: "visceralFat", etiqueta: "Grasa visceral" },
  { nombre: "bmr", etiqueta: "Metabolismo basal", unidad: "kcal", entero: true },
  { nombre: "bmi", etiqueta: "IMC" },
  { nombre: "proteinPct", etiqueta: "Proteína", unidad: "%" },
  { nombre: "metabolicAge", etiqueta: "Edad metabólica", unidad: "años", entero: true },
];

/** Todas las métricas graficables, para el selector de la evolución. */
export const METRICAS: Campo[] = [CAMPO_PESO, ...CAMPOS_OPCIONALES];
