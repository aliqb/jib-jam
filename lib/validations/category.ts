import { z } from "zod";
import { CategoryType } from "@/lib/generated/prisma/enums";
import { id, NON_EMPTY_MESSAGE, nonEmpty, title } from "@/lib/validations/common";

const categoryType = z.enum(CategoryType);

export const createCategorySchema = z
  .strictObject({
    title,
    /** Required for a root category. A child inherits its parent's type (if given, it must match). */
    type: categoryType.optional(),
    parentId: id.nullish(),
  })
  .refine((v) => v.parentId || v.type, { message: "Required for a root category", path: ["type"] });

/** `type` can't change after creation: it would silently re-class existing transactions. */
export const updateCategorySchema = z
  .strictObject({
    title: title.optional(),
    /** Move under another category of the same type, or `null` to make it a root. */
    parentId: id.nullable().optional(),
  })
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

export const listCategoriesQuery = z.strictObject({
  type: categoryType.optional(),
  /** `flat` (default): a list with `parentId`. `tree`: roots with nested `children`. */
  view: z.enum(["flat", "tree"]).default("flat"),
});

export type CreateCategoryInput = z.output<typeof createCategorySchema>;
export type UpdateCategoryInput = z.output<typeof updateCategorySchema>;
export type ListCategoriesQuery = z.output<typeof listCategoriesQuery>;
