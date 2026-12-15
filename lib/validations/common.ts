import { z } from "zod";

/** Database ids are opaque strings (cuid); bound the length to reject garbage early. */
export const id = z.string().trim().min(1, "Required").max(64);

export const title = z.string().trim().min(1, "Required").max(100);

export const description = z.string().trim().max(2000);

/** 3-letter currency code, normalized to upper case (e.g. "usd" → "USD"). */
export const currency = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Must be a 3-letter currency code");

/**
 * A decimal accepted as a string ("12.50") or number (12.5) and returned as a
 * normalized string, so it goes to Prisma's `Decimal` without float rounding.
 * Prefer sending strings from clients.
 */
function decimal({ integerDigits, fractionDigits }: { integerDigits: number; fractionDigits: number }) {
  const pattern = new RegExp(`^-?\\d{1,${integerDigits}}(\\.\\d{1,${fractionDigits}})?$`);
  return z
    .union([z.string().trim(), z.number().finite()])
    .transform((v) => String(v))
    .pipe(
      z
        .string()
        .regex(pattern, `Must be a number with at most ${integerDigits} digits and ${fractionDigits} decimal places`),
    );
}

const isPositive = (v: string) => Number(v) > 0;

/** Matches `Decimal(20, 2)`. Any sign. */
export const money = decimal({ integerDigits: 18, fractionDigits: 2 });

/** Transaction amounts are always strictly positive; `type` carries the direction. */
export const positiveMoney = money.refine(isPositive, "Must be greater than 0");

/** Matches `Decimal(20, 8)`. */
export const rate = decimal({ integerDigits: 12, fractionDigits: 8 }).refine(isPositive, "Must be greater than 0");

/** Query-string boolean: accepts "true"/"false"/"1"/"0". */
export const queryBoolean = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1");

/** A value that may appear once or repeated in the query string (`?tagId=a&tagId=b`). */
export const queryArray = <T extends z.ZodType>(item: T) =>
  z.union([item, z.array(item)]).transform((v) => (Array.isArray(v) ? v : [v]) as z.output<T>[]);

/** De-duplicated id list, e.g. tag ids on a transaction. */
export const idList = z
  .array(id)
  .max(50)
  .transform((ids) => [...new Set(ids)]);

/** Rejects PATCH bodies that contain no fields. */
export const nonEmpty = <T extends Record<string, unknown>>(value: T) =>
  Object.values(value).some((v) => v !== undefined);
export const NON_EMPTY_MESSAGE = "Provide at least one field to update";
