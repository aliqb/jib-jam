import { z } from "zod";
import { authedRoute, ok } from "@/lib/api/handler";
import { parseQuery } from "@/lib/api/validation";
import { getBalanceSummary } from "@/lib/services/accounts";
import { queryBoolean } from "@/lib/validations/common";

const querySchema = z.strictObject({ includeArchived: queryBoolean.optional() });

/** GET /api/balance — total balance in the base currency, with a per-account breakdown. */
export const GET = authedRoute(async ({ request, user }) => {
  const { includeArchived } = parseQuery(request, querySchema);
  return ok(await getBalanceSummary(user.id, user.baseCurrency, includeArchived));
});
