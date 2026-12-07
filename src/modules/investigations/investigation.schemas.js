import { z } from "zod";
import { METHODS, MOTIVES } from "../../domain/detective/case-data.js";

// The rules for what each request is allowed to contain.

export const idParams = z.object({
  id: z.uuid("Not a valid investigation id"),
});

export const searchBody = z.object({
  locationId: z.uuid("Not a valid room id"),
});

export const interrogateBody = z.object({
  characterId: z.uuid("Not a valid suspect id"),
  question: z
    .string()
    .trim()
    .min(1, "Please type a question")
    .max(500, "Questions can be at most 500 characters"),
});

export const accuseBody = z.object({
  characterId: z.uuid("Not a valid suspect id"),
  motive: z.enum(Object.keys(MOTIVES)),
  method: z.enum(Object.keys(METHODS)),
});
