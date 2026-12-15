import { authedRoute, noContent, ok } from "@/lib/api/handler";
import { parseBody } from "@/lib/api/validation";
import { deleteCategory, getCategory, updateCategory } from "@/lib/services/categories";
import { updateCategorySchema } from "@/lib/validations/category";

type Params = { id: string };

/** GET /api/categories/:id — includes parent, direct children and usage count. */
export const GET = authedRoute<Params>(async ({ params, user }) => ok(await getCategory(user.id, params.id)));

/** PATCH /api/categories/:id — rename or move (`parentId`). */
export const PATCH = authedRoute<Params>(async ({ request, params, user }) => {
  const input = await parseBody(request, updateCategorySchema);
  return ok(await updateCategory(user.id, params.id, input));
});

/** DELETE /api/categories/:id — 409 while it has subcategories or transactions. */
export const DELETE = authedRoute<Params>(async ({ params, user }) => {
  await deleteCategory(user.id, params.id);
  return noContent();
});
