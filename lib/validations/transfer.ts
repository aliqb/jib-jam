import { z } from "zod";
import { description, id, idList, NON_EMPTY_MESSAGE, nonEmpty, positiveMoney } from "@/lib/validations/common";

const occurredAt = z.coerce.date({ error: "Must be a valid date" });

export const createTransferSchema = z
  .strictObject({
    fromAccountId: id,
    toAccountId: id,
    /** Amount leaving the source account, in its currency. */
    amount: positiveMoney,
    /** Amount arriving in the destination account, in its currency. Required when currencies differ; defaults to `amount`. */
    toAmount: positiveMoney.optional(),
    occurredAt: occurredAt.optional(),
    tagIds: idList.default([]),
    description: description.nullish(),
  })
  .refine((v) => v.fromAccountId !== v.toAccountId, {
    message: "Source and destination accounts must differ",
    path: ["toAccountId"],
  });

export const updateTransferSchema = z
  .strictObject({
    fromAccountId: id.optional(),
    toAccountId: id.optional(),
    amount: positiveMoney.optional(),
    toAmount: positiveMoney.optional(),
    occurredAt: occurredAt.optional(),
    tagIds: idList.optional(),
    description: description.nullable().optional(),
  })
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

export type CreateTransferInput = z.output<typeof createTransferSchema>;
export type UpdateTransferInput = z.output<typeof updateTransferSchema>;
