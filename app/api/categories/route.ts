import { authedRoute, created, ok } from "@/lib/api/handler";
import { parseBody, parseQuery } from "@/lib/api/validation";
import { createCategory, listCategories } from "@/lib/services/categories";
import { createCategorySchema, listCategoriesQuery } from "@/lib/validations/category";

/** GET /api/categories?type=EXPENSE&view=tree */
export const GET = authedRoute(async ({ request, user }) => {
  const query = parseQuery(request, listCategoriesQuery);
  return ok(await listCategories(user.id, query));
});

/** POST /api/categories — pass `parentId` to create a subcategory. */
export const POST = authedRoute(async ({ request, user }) => {
  const input = await parseBody(request, createCategorySchema);
  return created(await createCategory(user.id, input));
});
