import { z } from "zod";
import { AccountType } from "@/lib/generated/prisma/enums";
import {
  currency,
  description,
  id,
  money,
  NON_EMPTY_MESSAGE,
  nonEmpty,
  queryArray,
  queryBoolean,
  rate,
  title,
} from "@/lib/validations/common";

const accountType = z.enum(AccountType);

export const createAccountSchema = z.strictObject({
  name: title,
  type: accountType.default("BANK"),
  institutionId: id.nullish(),
  /** Defaults to the user's base currency. */
  currency: currency.optional(),
  initialBalance: money.default("0"),
  rate: rate.default("1"),
  description: description.nullish(),
});

export const updateAccountSchema = z
  .strictObject({
    name: title.optional(),
    type: accountType.optional(),
    institutionId: id.nullable().optional(),
    currency: currency.optional(),
    initialBalance: money.optional(),
    rate: rate.optional(),
    description: description.nullable().optional(),
    /** Accounts are archived, never deleted. */
    isArchived: z.boolean().optional(),
  })
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

export const listAccountsQuery = z.strictObject({
  includeArchived: queryBoolean.optional(),
  type: queryArray(accountType).optional(),
});

export type CreateAccountInput = z.output<typeof createAccountSchema>;
export type UpdateAccountInput = z.output<typeof updateAccountSchema>;
export type ListAccountsQuery = z.output<typeof listAccountsQuery>;
