import { z } from "zod";
import { currency, NON_EMPTY_MESSAGE, nonEmpty } from "@/lib/validations/common";

const namePart = z.string().trim().min(1, "Required").max(50);

/** Profile fields owned by this API. Email, username and password go through Better Auth (`/api/auth/*`). */
export const updateProfileSchema = z
  .strictObject({
    firstName: namePart.optional(),
    lastName: namePart.optional(),
    baseCurrency: currency.optional(),
  })
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

export type UpdateProfileInput = z.output<typeof updateProfileSchema>;
