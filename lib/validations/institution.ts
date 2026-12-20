import { z } from "zod";
import { AccountType } from "@/lib/generated/prisma/enums";
import { NON_EMPTY_MESSAGE, nonEmpty, queryArray, queryBoolean, title } from "@/lib/validations/common";

const institutionType = z.enum(AccountType);

/**
 * Institution types that can hold an account of the given type; `null` means any.
 * An institution has one type, but a bank account can be at a bank or a neo bank,
 * and both issue credit cards. OTHER accounts can be anywhere.
 */
export function institutionTypesFor(accountType: AccountType): AccountType[] | null {
  switch (accountType) {
    case "OTHER":
      return null;
    case "BANK":
      return ["BANK", "NEO_BANK"];
    case "CREDIT_CARD":
      return ["CREDIT_CARD", "BANK", "NEO_BANK"];
    default:
      return [accountType];
  }
}

export function canHoldAccount(institutionType: AccountType, accountType: AccountType) {
  return institutionTypesFor(accountType)?.includes(institutionType) ?? true;
}

/** A logo URL (absolute http(s) or a site-relative path like "/icons/x.svg") or an icon key. */
const icon = z
  .string()
  .trim()
  .max(500)
  .refine((v) => !/^\s*(javascript|data|vbscript):/i.test(v), "Unsupported icon URL scheme");

export const createInstitutionSchema = z.strictObject({
  title,
  type: institutionType.default("BANK"),
  icon: icon.nullish(),
});

export const updateInstitutionSchema = z
  .strictObject({
    title: title.optional(),
    type: institutionType.optional(),
    icon: icon.nullable().optional(),
  })
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

export const listInstitutionsQuery = z.strictObject({
  /** Only the user's custom institutions (exclude global ones). */
  mine: queryBoolean.optional(),
  search: z.string().trim().max(100).optional(),
  type: queryArray(institutionType).optional(),
  /** Institutions that can hold an account of this type (see `institutionTypesFor`). */
  accountType: institutionType.optional(),
});

export type CreateInstitutionInput = z.output<typeof createInstitutionSchema>;
export type UpdateInstitutionInput = z.output<typeof updateInstitutionSchema>;
export type ListInstitutionsQuery = z.output<typeof listInstitutionsQuery>;
