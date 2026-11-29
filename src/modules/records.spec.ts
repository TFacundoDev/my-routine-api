import { describe, expect, it } from "vitest";
import { routineRecordSchema } from "./gym/domain/records";
import { bodyWeightRecordSchema } from "./progress/domain/records";
import { settingsRecordSchema } from "./settings/domain/records";

const base = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  createdAt: "2026-11-30T08:00:00.000Z",
  updatedAt: "2026-11-30T08:00:00.000Z",
  deletedAt: null,
};

describe("reglas que valida la API por módulo", () => {
  it("peso corporal entre 30 y 250 kg", () => {
    expect(bodyWeightRecordSchema.safeParse({ ...base, weekStart: "2026-11-30", kg: 71.3 }).success).toBe(true);
    expect(bodyWeightRecordSchema.safeParse({ ...base, weekStart: "2026-11-30", kg: 10 }).success).toBe(false);
  });

  it("en la rutina el mínimo de repeticiones no supera al máximo", () => {
    const day = (min: number, max: number) => ({
      ...base,
      days: [
        {
          weekday: 0,
          label: "Lun",
          name: "Lunes",
          focus: "Pecho",
          exercises: [{ key: "k", name: "Press", sets: 4, min, max, measure: "reps", increment: 2, alternatives: [] }],
        },
      ],
    });
    expect(routineRecordSchema.safeParse(day(6, 8)).success).toBe(true);
    expect(routineRecordSchema.safeParse(day(12, 8)).success).toBe(false);
  });

  it("la etapa activa tiene que existir, y los campos que la app agrega antes que la API no se rechazan", () => {
    const stage = {
      id: "vac",
      name: "Vacaciones",
      perDay: false,
      blocks: [{ id: "b", time: "7:00", end: "7:30", title: "Desayuno", kind: "meal" }],
      week: [[], [], [], [], [], []],
    };
    const settings = (activeStageId: string) => ({
      ...base,
      theme: "auto",
      goals: { proteinGrams: 140, englishMinutes: 60, restSeconds: 90, runKm: 2 },
      schedules: { weekend: [] },
      stages: [stage],
      activeStageId,
      calendar: { milestones: [] },
      hiddenFoods: [],
      backupReminder: true,
      campoNuevo: "de una versión futura de la app",
    });
    const valid = settingsRecordSchema.safeParse(settings("vac"));
    expect(valid.success).toBe(true);
    expect(valid.data).toMatchObject({ campoNuevo: "de una versión futura de la app" });
    expect(settingsRecordSchema.safeParse(settings("borrada")).success).toBe(false);
  });
});
