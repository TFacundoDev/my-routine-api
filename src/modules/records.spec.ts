import { describe, expect, it } from "vitest";
import { englishActivityRecordSchema } from "./english/domain/records";
import { dayLogRecordSchema } from "./today/domain/records";
import { routineRecordSchema } from "./gym/domain/records";
import { learningNoteRecordSchema, studyLogKey, studyLogRecordSchema, topicRecordSchema } from "./learning/domain/records";
import { ownMealRecordSchema } from "./nutrition/domain/records";
import { bodyWeightRecordSchema } from "./progress/domain/records";
import { settingsRecordSchema } from "./settings/domain/records";

const base = {
  id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  createdAt: "2026-11-30T08:00:00.000Z",
  updatedAt: "2026-11-30T08:00:00.000Z",
  deletedAt: null,
};

describe("reglas que valida la API por módulo", () => {
  it("un bloque agregado a un día guarda a cuál reemplaza", () => {
    const day = {
      ...base,
      date: "2026-12-21",
      doneBlockIds: [],
      skippedBlockIds: ["ingles"],
      extraBlocks: [{ id: "x", time: "9:00", end: "10:00", title: "Turno médico", replaces: "ingles" }],
      summary: null,
    };
    const parsed = dayLogRecordSchema.parse(day);
    expect(parsed.extraBlocks[0]?.replaces).toBe("ingles");
  });

  it("un tema puede no tener categoría, y una nota del día no puede estar vacía", () => {
    expect(topicRecordSchema.safeParse({ ...base, name: "Docker", notes: "", position: 0 }).success).toBe(true);
    expect(topicRecordSchema.safeParse({ ...base, name: "Docker", notes: "", position: 0, categoryId: null }).success).toBe(true);
    expect(topicRecordSchema.safeParse({ ...base, name: "Docker", notes: "", position: 0, categoryId: "backend" }).success).toBe(false);
    expect(learningNoteRecordSchema.safeParse({ ...base, date: "2026-12-21", text: "" }).success).toBe(false);
  });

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

  it("se conservan la comida de cada bloque, la hora de las fechas y los campos nuevos dentro de un bloque", () => {
    const parsed = settingsRecordSchema.parse({
      ...base,
      theme: "auto",
      goals: { proteinGrams: 140, englishMinutes: 60, restSeconds: 90, runKm: 2 },
      schedules: { weekend: [] },
      stages: [
        {
          id: "vac",
          name: "Vacaciones",
          perDay: false,
          blocks: [{ id: "b", time: "21:00", title: "Cena", kind: "meal", meal: "dinner", futuro: 1 }],
          week: [[], [], [], [], [], []],
        },
      ],
      activeStageId: "vac",
      calendar: { milestones: [{ date: "2026-12-17", time: "9:30", label: "Final" }] },
      hiddenFoods: [],
      backupReminder: true,
      stagesRevision: 2,
    });
    expect(parsed.stages[0]?.blocks[0]).toMatchObject({ meal: "dinner", futuro: 1 });
    expect(parsed.calendar.milestones[0]).toMatchObject({ time: "9:30" });
    expect(parsed).toMatchObject({ stagesRevision: 2 });
  });

  it("lo hecho en aprendizaje es de un tema o de un proyecto, y las actividades de inglés tienen minutos positivos", () => {
    const log = (target: string) => ({ ...base, date: "2026-12-16", target, refId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" });
    expect(studyLogRecordSchema.safeParse(log("project")).success).toBe(true);
    expect(studyLogRecordSchema.safeParse(log("otra-cosa")).success).toBe(false);
    const activity = (minutes: number, category = "listening") => ({
      ...base,
      key: "series",
      category,
      title: "Serie",
      minutes,
      how: "",
      why: "",
      position: 0,
    });
    expect(englishActivityRecordSchema.safeParse(activity(25)).success).toBe(true);
    expect(englishActivityRecordSchema.safeParse(activity(0)).success).toBe(false);
    expect(englishActivityRecordSchema.safeParse(activity(25, "writing")).success).toBe(true);
    expect(englishActivityRecordSchema.safeParse(activity(25, "otro-tipo")).success).toBe(false);
  });

  it("una comida propia lleva nombre y una comida del día; la proteína puede no saberse", () => {
    const own = (changes: Record<string, unknown>) => ({ ...base, meal: "breakfast", name: "Chipá", protein: 12, ...changes });
    expect(ownMealRecordSchema.safeParse(own({})).success).toBe(true);
    expect(ownMealRecordSchema.safeParse(own({ protein: null })).success).toBe(true);
    expect(ownMealRecordSchema.safeParse(own({ protein: -1 })).success).toBe(false);
    expect(ownMealRecordSchema.safeParse(own({ name: "" })).success).toBe(false);
    expect(ownMealRecordSchema.safeParse(own({ meal: "brunch" })).success).toBe(false);
  });

  it("en un día se pueden hacer varias ideas del mismo proyecto; lo anotado sin idea conserva su clave", () => {
    const log = { ...base, date: "2026-12-26", target: "project", refId: "cva" };
    expect(studyLogKey(log)).toBe("2026-12-26|project|cva");
    expect(studyLogKey({ ...log, blockId: "tarde" })).toBe("2026-12-26|project|cva|tarde");
    expect(studyLogKey({ ...log, blockId: "tarde", taskId: "a" })).not.toBe(studyLogKey({ ...log, blockId: "tarde", taskId: "b" }));
  });
});
