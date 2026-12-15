import { authedRoute, ok } from "@/lib/api/handler";
import { parseBody } from "@/lib/api/validation";
import { getAccount, updateAccount } from "@/lib/services/accounts";
import { updateAccountSchema } from "@/lib/validations/account";

type Params = { id: string };

/** GET /api/accounts/:id */
export const GET = authedRoute<Params>(async ({ params, user }) => ok(await getAccount(user.id, params.id)));

/**
 * PATCH /api/accounts/:id — also archives/unarchives via `{ "isArchived": true }`.
 * There's no DELETE: accounts are archived so their history stays intact.
 */
export const PATCH = authedRoute<Params>(async ({ request, params, user }) => {
  const input = await parseBody(request, updateAccountSchema);
  return ok(await updateAccount(user.id, params.id, input));
});
