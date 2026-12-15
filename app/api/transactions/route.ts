import { authedRoute, created } from "@/lib/api/handler";
import { parseBody, parseQuery } from "@/lib/api/validation";
import { createTransaction, listTransactions } from "@/lib/services/transactions";
import { createTransactionSchema, listTransactionsQuery } from "@/lib/validations/transaction";

/**
 * GET /api/transactions — newest first, cursor-paginated.
 * Filters: accountId, type, categoryId (includes subcategories), tagId, from, to, search, limit, cursor.
 * Response: `{ data: [...], nextCursor }`.
 */
export const GET = authedRoute(async ({ request, user }) => {
  const query = parseQuery(request, listTransactionsQuery);
  const { items, nextCursor } = await listTransactions(user.id, query);
  return Response.json({ data: items, nextCursor });
});

/** POST /api/transactions — income or expense. Use /api/transfers for transfers. */
export const POST = authedRoute(async ({ request, user }) => {
  const input = await parseBody(request, createTransactionSchema);
  return created(await createTransaction(user.id, input));
});
