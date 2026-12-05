import { Types } from "mongoose";
import Profession, { IProfession } from "../../models/professionModel";
import Interest, { IInterest } from "../../models/interestModel";
import {
  DEFAULT_INTERESTS,
  DEFAULT_PROFESSIONS,
  findDefinition,
  normalizeKey,
} from "./catalogDefinitions";

/** Inserts the built-in catalog entries that don't exist yet (never overwrites admin edits). */
export async function seedOnboardingCatalogs(): Promise<void> {
  await Promise.all([
    ...DEFAULT_PROFESSIONS.map((definition, index) =>
      Profession.updateOne(
        { key: definition.key },
        {
          $setOnInsert: {
            key: definition.key,
            label: definition.label,
            aliases: definition.aliases ?? [],
            isCustom: false,
            isActive: true,
            sortOrder: index,
          },
        },
        { upsert: true }
      )
    ),
    ...DEFAULT_INTERESTS.map((definition, index) =>
      Interest.updateOne(
        { key: definition.key },
        {
          $setOnInsert: {
            key: definition.key,
            label: definition.label,
            aliases: definition.aliases ?? [],
            isActive: true,
            sortOrder: index,
          },
        },
        { upsert: true }
      )
    ),
  ]);
}

/** Finds or creates the profession for free text (built-in match, else a custom entry). */
export async function resolveProfession(input?: string): Promise<IProfession | null> {
  const label = input?.trim();
  if (!label) return null;

  const definition = findDefinition(DEFAULT_PROFESSIONS, label);
  const key = definition?.key || `custom_${normalizeKey(label) || "profession"}`;
  const update = definition
    ? {
        $setOnInsert: {
          key,
          label: definition.label,
          aliases: definition.aliases ?? [],
          isCustom: false,
          isActive: true,
          sortOrder: DEFAULT_PROFESSIONS.indexOf(definition),
        },
      }
    : {
        $set: { label, isActive: true },
        $setOnInsert: { key, aliases: [], isCustom: true, sortOrder: DEFAULT_PROFESSIONS.length },
      };

  const profession = await Profession.findOneAndUpdate({ key }, update, {
    new: true,
    upsert: true,
  }).lean();

  return profession as unknown as IProfession | null;
}

/** Finds or creates each interest, de-duplicated by id. */
export async function resolveInterests(inputs: string[]): Promise<IInterest[]> {
  const uniqueInputs = Array.from(new Set(inputs.map((input) => input.trim()).filter(Boolean)));

  const resolved = await Promise.all(
    uniqueInputs.map(async (input) => {
      const definition = findDefinition(DEFAULT_INTERESTS, input);
      const key = definition?.key || `custom_${normalizeKey(input) || "interest"}`;
      const update = definition
        ? {
            $setOnInsert: {
              key,
              label: definition.label,
              aliases: definition.aliases ?? [],
              isActive: true,
              sortOrder: DEFAULT_INTERESTS.indexOf(definition),
            },
          }
        : {
            $set: { label: input, isActive: true },
            $setOnInsert: { key, aliases: [], sortOrder: DEFAULT_INTERESTS.length },
          };

      return Interest.findOneAndUpdate({ key }, update, { new: true, upsert: true }).lean();
    })
  );

  const byId = new Map<string, IInterest>();
  resolved.forEach((interest) => {
    if (interest) {
      byId.set((interest._id as Types.ObjectId).toString(), interest as unknown as IInterest);
    }
  });

  return Array.from(byId.values());
}
