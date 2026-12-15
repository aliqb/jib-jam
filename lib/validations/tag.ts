import { z } from "zod";
import { title } from "@/lib/validations/common";

const tagTitle = title.max(50);

export const createTagSchema = z.strictObject({ title: tagTitle });

export const updateTagSchema = z.strictObject({ title: tagTitle });

export const listTagsQuery = z.strictObject({
  search: z.string().trim().max(50).optional(),
});

export type CreateTagInput = z.output<typeof createTagSchema>;
export type UpdateTagInput = z.output<typeof updateTagSchema>;
export type ListTagsQuery = z.output<typeof listTagsQuery>;
