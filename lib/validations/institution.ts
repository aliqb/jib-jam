import { z } from "zod";
import { NON_EMPTY_MESSAGE, nonEmpty, queryBoolean, title } from "@/lib/validations/common";

/** A logo URL (absolute http(s) or a site-relative path like "/icons/x.svg") or an icon key. */
const icon = z
  .string()
  .trim()
  .max(500)
  .refine((v) => !/^\s*(javascript|data|vbscript):/i.test(v), "Unsupported icon URL scheme");

export const createInstitutionSchema = z.strictObject({
  title,
  icon: icon.nullish(),
});

export const updateInstitutionSchema = z
  .strictObject({
    title: title.optional(),
    icon: icon.nullable().optional(),
  })
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

export const listInstitutionsQuery = z.strictObject({
  /** Only the user's custom institutions (exclude global ones). */
  mine: queryBoolean.optional(),
  search: z.string().trim().max(100).optional(),
});

export type CreateInstitutionInput = z.output<typeof createInstitutionSchema>;
export type UpdateInstitutionInput = z.output<typeof updateInstitutionSchema>;
export type ListInstitutionsQuery = z.output<typeof listInstitutionsQuery>;
