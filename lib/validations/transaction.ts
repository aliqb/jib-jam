import { z } from "zod";
import { TransactionType } from "@/lib/generated/prisma/enums";
import {
  description,
  id,
  idList,
  NON_EMPTY_MESSAGE,
  nonEmpty,
  positiveMoney,
  queryArray,
} from "@/lib/validations/common";

/** Transactions created directly are income or expense. Transfers use `/api/transfers`. */
const incomeOrExpense = z.enum(["INCOME", "EXPENSE"]);

const occurredAt = z.coerce.date({ error: "Must be a valid date" });

export const createTransactionSchema = z.strictObject({
  accountId: id,
  type: incomeOrExpense,
  amount: positiveMoney,
  categoryId: id,
  occurredAt: occurredAt.optional(),
  tagIds: idList.default([]),
  description: description.nullish(),
});

export const updateTransactionSchema = z
  .strictObject({
    accountId: id.optional(),
    type: incomeOrExpense.optional(),
    amount: positiveMoney.optional(),
    categoryId: id.optional(),
    occurredAt: occurredAt.optional(),
    /** Replaces the full tag set. */
    tagIds: idList.optional(),
    description: description.nullable().optional(),
  })
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

export const listTransactionsQuery = z
  .strictObject({
    accountId: queryArray(id).optional(),
    type: queryArray(z.enum(TransactionType)).optional(),
    /** Matches the category and all of its descendants. */
    categoryId: id.optional(),
    /** Transactions having any of these tags. */
    tagId: queryArray(id).optional(),
    from: occurredAt.optional(),
    to: occurredAt.optional(),
    search: z.string().trim().min(1).max(100).optional(),
    limit: z.coerce.number().int().min(1).max(200).default(50),
    /** The `nextCursor` value from the previous page. */
    cursor: id.optional(),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, { message: "`from` must be before `to`", path: ["from"] });

export type CreateTransactionInput = z.output<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.output<typeof updateTransactionSchema>;
export type ListTransactionsQuery = z.output<typeof listTransactionsQuery>;
