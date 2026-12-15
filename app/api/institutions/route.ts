import { authedRoute, created, ok } from "@/lib/api/handler";
import { parseBody, parseQuery } from "@/lib/api/validation";
import { createInstitution, listInstitutions } from "@/lib/services/institutions";
import { createInstitutionSchema, listInstitutionsQuery } from "@/lib/validations/institution";

/** GET /api/institutions?mine=true&search=… — global institutions plus the user's own. */
export const GET = authedRoute(async ({ request, user }) => {
  const query = parseQuery(request, listInstitutionsQuery);
  return ok(await listInstitutions(user.id, query));
});

/** POST /api/institutions — add a custom institution. */
export const POST = authedRoute(async ({ request, user }) => {
  const input = await parseBody(request, createInstitutionSchema);
  return created(await createInstitution(user.id, input));
});
