import { authedRoute, created, ok } from "@/lib/api/handler";
import { parseBody, parseQuery } from "@/lib/api/validation";
import { createTag, listTags } from "@/lib/services/tags";
import { createTagSchema, listTagsQuery } from "@/lib/validations/tag";

/** GET /api/tags?search=… */
export const GET = authedRoute(async ({ request, user }) => {
  const query = parseQuery(request, listTagsQuery);
  return ok(await listTags(user.id, query));
});

/** POST /api/tags */
export const POST = authedRoute(async ({ request, user }) => {
  const input = await parseBody(request, createTagSchema);
  return created(await createTag(user.id, input));
});
