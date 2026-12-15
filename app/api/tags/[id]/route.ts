import { authedRoute, noContent, ok } from "@/lib/api/handler";
import { parseBody } from "@/lib/api/validation";
import { deleteTag, getTag, updateTag } from "@/lib/services/tags";
import { updateTagSchema } from "@/lib/validations/tag";

type Params = { id: string };

/** GET /api/tags/:id */
export const GET = authedRoute<Params>(async ({ params, user }) => ok(await getTag(user.id, params.id)));

/** PATCH /api/tags/:id */
export const PATCH = authedRoute<Params>(async ({ request, params, user }) => {
  const input = await parseBody(request, updateTagSchema);
  return ok(await updateTag(user.id, params.id, input));
});

/** DELETE /api/tags/:id — also removes it from its transactions. */
export const DELETE = authedRoute<Params>(async ({ params, user }) => {
  await deleteTag(user.id, params.id);
  return noContent();
});
