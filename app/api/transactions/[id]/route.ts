import { authedRoute, noContent, ok } from "@/lib/api/handler";
import { parseBody } from "@/lib/api/validation";
import { deleteTransaction, getTransaction, updateTransaction } from "@/lib/services/transactions";
import { updateTransactionSchema } from "@/lib/validations/transaction";

type Params = { id: string };

/** GET /api/transactions/:id — any transaction, including transfer legs. */
export const GET = authedRoute<Params>(async ({ params, user }) => ok(await getTransaction(user.id, params.id)));

/** PATCH /api/transactions/:id — income/expense only; transfer legs are edited via /api/transfers/:id. */
export const PATCH = authedRoute<Params>(async ({ request, params, user }) => {
  const input = await parseBody(request, updateTransactionSchema);
  return ok(await updateTransaction(user.id, params.id, input));
});

/** DELETE /api/transactions/:id — deleting a transfer leg deletes both legs. */
export const DELETE = authedRoute<Params>(async ({ params, user }) => {
  await deleteTransaction(user.id, params.id);
  return noContent();
});
