import { authedRoute, created } from "@/lib/api/handler";
import { parseBody } from "@/lib/api/validation";
import { createTransfer } from "@/lib/services/transfers";
import { createTransferSchema } from "@/lib/validations/transfer";

/**
 * POST /api/transfers — moves money between two of the user's accounts.
 * Creates the TRANSFER_OUT and TRANSFER_IN legs atomically.
 * List transfers with GET /api/transactions?type=TRANSFER_OUT.
 */
export const POST = authedRoute(async ({ request, user }) => {
  const input = await parseBody(request, createTransferSchema);
  return created(await createTransfer(user.id, input));
});
