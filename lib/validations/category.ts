import { z } from "zod";
import { CategoryType } from "@/lib/generated/prisma/enums";
import { id, NON_EMPTY_MESSAGE, nonEmpty, title } from "@/lib/validations/common";

const categoryType = z.enum(CategoryType);

export const createCategorySchema = z.strictObject({
  title,
  /**
   * Omitted or `null` → usable for both income and expense. Under a typed parent the
   * child inherits the parent's type (if given, it must match); under a null-typed
   * parent it can be anything.
   */
  type: categoryType.nullish(),
  parentId: id.nullish(),
});

/** `type` can't change after creation: it would silently re-class existing transactions. */
export const updateCategorySchema = z
  .strictObject({
    title: title.optional(),
    /** Move under another category of the same type, or `null` to make it a root. */
    parentId: id.nullable().optional(),
  })
  .refine(nonEmpty, NON_EMPTY_MESSAGE);

export const listCategoriesQuery = z.strictObject({
  /** Categories usable for this type: that type plus the ones with no type (both). */
  type: categoryType.optional(),
  /** `flat` (default): a list with `parentId`. `tree`: roots with nested `children`. */
  view: z.enum(["flat", "tree"]).default("flat"),
});

export type CreateCategoryInput = z.output<typeof createCategorySchema>;
export type UpdateCategoryInput = z.output<typeof updateCategorySchema>;
export type ListCategoriesQuery = z.output<typeof listCategoriesQuery>;
