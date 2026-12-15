import { authedRoute, noContent, ok } from "@/lib/api/handler";
import { parseBody } from "@/lib/api/validation";
import { deleteInstitution, getInstitution, updateInstitution } from "@/lib/services/institutions";
import { updateInstitutionSchema } from "@/lib/validations/institution";

type Params = { id: string };

/** GET /api/institutions/:id */
export const GET = authedRoute<Params>(async ({ params, user }) => ok(await getInstitution(user.id, params.id)));

/** PATCH /api/institutions/:id — only the user's own (global entries are read-only). */
export const PATCH = authedRoute<Params>(async ({ request, params, user }) => {
  const input = await parseBody(request, updateInstitutionSchema);
  return ok(await updateInstitution(user.id, params.id, input));
});

/** DELETE /api/institutions/:id — only the user's own; linked accounts are kept and unlinked. */
export const DELETE = authedRoute<Params>(async ({ params, user }) => {
  await deleteInstitution(user.id, params.id);
  return noContent();
});
