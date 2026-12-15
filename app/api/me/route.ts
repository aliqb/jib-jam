import { authedRoute, ok } from "@/lib/api/handler";
import { parseBody } from "@/lib/api/validation";
import { getProfile, updateProfile } from "@/lib/services/users";
import { updateProfileSchema } from "@/lib/validations/user";

/** GET /api/me — the signed-in user's profile. */
export const GET = authedRoute(async ({ user }) => ok(await getProfile(user.id)));

/** PATCH /api/me — update first/last name and base currency. */
export const PATCH = authedRoute(async ({ request, user }) => {
  const input = await parseBody(request, updateProfileSchema);
  return ok(await updateProfile(user.id, input));
});
