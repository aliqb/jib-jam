import { authedRoute, noContent, ok } from "@/lib/api/handler";
import { parseBody } from "@/lib/api/validation";
import { deleteTransfer, getTransfer, updateTransfer } from "@/lib/services/transfers";
import { updateTransferSchema } from "@/lib/validations/transfer";

type Params = { id: string };

/** GET /api/transfers/:id — `id` may be either leg's transaction id. */
export const GET = authedRoute<Params>(async ({ params, user }) => ok(await getTransfer(user.id, params.id)));

/** PATCH /api/transfers/:id — updates both legs atomically. */
export const PATCH = authedRoute<Params>(async ({ request, params, user }) => {
  const input = await parseBody(request, updateTransferSchema);
  return ok(await updateTransfer(user.id, params.id, input));
});

/** DELETE /api/transfers/:id — deletes both legs. */
export const DELETE = authedRoute<Params>(async ({ params, user }) => {
  await deleteTransfer(user.id, params.id);
  return noContent();
});
