import { authedRoute, created, ok } from "@/lib/api/handler";
import { parseBody, parseQuery } from "@/lib/api/validation";
import { createAccount, listAccounts } from "@/lib/services/accounts";
import { createAccountSchema, listAccountsQuery } from "@/lib/validations/account";

/** GET /api/accounts?includeArchived=true&type=BANK — accounts with current balances. */
export const GET = authedRoute(async ({ request, user }) => {
  const query = parseQuery(request, listAccountsQuery);
  return ok(await listAccounts(user.id, query));
});

/** POST /api/accounts */
export const POST = authedRoute(async ({ request, user }) => {
  const input = await parseBody(request, createAccountSchema);
  return created(await createAccount(user.id, user.baseCurrency, input));
});
