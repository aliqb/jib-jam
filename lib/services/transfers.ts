import "server-only";
import { prisma } from "@/lib/db";
import { badRequest, notFound } from "@/lib/api/errors";
import { Prisma } from "@/lib/generated/prisma/client";
import { requireActiveAccount, requireTags } from "@/lib/services/guards";
import type { CreateTransferInput, UpdateTransferInput } from "@/lib/validations/transfer";

/**
 * A transfer is two Transaction rows created and deleted together:
 * the TRANSFER_OUT leg (source account) whose `transferPeerId` points at the
 * TRANSFER_IN leg (destination account). The transfer's id is the OUT leg's id,
 * but either leg's id is accepted to look it up.
 */

const legInclude = {
  account: { select: { id: true, name: true, currency: true } },
  tags: { select: { id: true, title: true }, orderBy: { title: "asc" } },
} satisfies Prisma.TransactionInclude;

type Leg = Prisma.TransactionGetPayload<{ include: typeof legInclude }>;

function toDto(out: Leg, into: Leg) {
  return {
    id: out.id,
    fromAccount: out.account,
    toAccount: into.account,
    amount: out.amount,
    toAmount: into.amount,
    occurredAt: out.occurredAt,
    description: out.description,
    tags: out.tags,
    outTransactionId: out.id,
    inTransactionId: into.id,
    createdAt: out.createdAt,
    updatedAt: out.updatedAt,
  };
}

/** Resolves both legs from either leg's id, scoped to the user. */
async function findLegs(userId: string, id: string) {
  const leg = await prisma.transaction.findFirst({
    where: { id, account: { userId }, type: { in: ["TRANSFER_IN", "TRANSFER_OUT"] } },
    select: { id: true, type: true, transferPeerId: true, transferPeerOf: { select: { id: true } } },
  });
  if (!leg) throw notFound("Transfer");

  const outId = leg.type === "TRANSFER_OUT" ? leg.id : leg.transferPeerOf?.id;
  const inId = leg.type === "TRANSFER_OUT" ? leg.transferPeerId : leg.id;
  if (!outId || !inId) throw notFound("Transfer"); // orphaned leg; shouldn't happen

  const [out, into] = await Promise.all([
    prisma.transaction.findUniqueOrThrow({ where: { id: outId }, include: legInclude }),
    prisma.transaction.findUniqueOrThrow({ where: { id: inId }, include: legInclude }),
  ]);
  return { out, into };
}

/**
 * Same currency: the destination receives exactly `amount` (a different `toAmount` is rejected).
 * Different currencies: `toAmount` is required, unless `fallback` (the existing value) applies.
 */
function resolveToAmount(
  fromCurrency: string,
  toCurrency: string,
  amount: string,
  toAmount: string | undefined,
  fallback?: string,
) {
  if (fromCurrency === toCurrency) {
    if (toAmount !== undefined && !new Prisma.Decimal(toAmount).equals(amount)) {
      throw badRequest("Both accounts use the same currency, so toAmount must equal amount", [
        { path: "toAmount", message: "Must equal amount" },
      ]);
    }
    return amount;
  }
  const resolved = toAmount ?? fallback;
  if (resolved === undefined) {
    throw badRequest(`toAmount is required when transferring from ${fromCurrency} to ${toCurrency}`, [
      { path: "toAmount", message: "Required" },
    ]);
  }
  return resolved;
}

export async function getTransfer(userId: string, id: string) {
  const { out, into } = await findLegs(userId, id);
  return toDto(out, into);
}

export async function createTransfer(userId: string, input: CreateTransferInput) {
  const [from, to] = await Promise.all([
    requireActiveAccount(userId, input.fromAccountId, "fromAccountId"),
    requireActiveAccount(userId, input.toAccountId, "toAccountId"),
  ]);
  await requireTags(userId, input.tagIds);

  const toAmount = resolveToAmount(from.currency, to.currency, input.amount, input.toAmount);
  const shared = {
    occurredAt: input.occurredAt ?? new Date(),
    description: input.description ?? null,
    tags: { connect: input.tagIds.map((id) => ({ id })) },
  };

  // A nested create runs both inserts in one DB transaction.
  const out = await prisma.transaction.create({
    data: {
      ...shared,
      account: { connect: { id: from.id } },
      type: "TRANSFER_OUT",
      amount: input.amount,
      transferPeer: {
        create: { ...shared, account: { connect: { id: to.id } }, type: "TRANSFER_IN", amount: toAmount },
      },
    },
    select: { id: true },
  });
  return getTransfer(userId, out.id);
}

export async function updateTransfer(userId: string, id: string, input: UpdateTransferInput) {
  const { out, into } = await findLegs(userId, id);

  const accountsChanged =
    (input.fromAccountId !== undefined && input.fromAccountId !== out.accountId) ||
    (input.toAccountId !== undefined && input.toAccountId !== into.accountId);

  const [from, to] = await Promise.all([
    input.fromAccountId && input.fromAccountId !== out.accountId
      ? requireActiveAccount(userId, input.fromAccountId, "fromAccountId")
      : out.account,
    input.toAccountId && input.toAccountId !== into.accountId
      ? requireActiveAccount(userId, input.toAccountId, "toAccountId")
      : into.account,
  ]);
  if (from.id === to.id) {
    throw badRequest("Source and destination accounts must differ", [
      { path: "toAccountId", message: "Must differ from fromAccountId" },
    ]);
  }
  if (input.tagIds) await requireTags(userId, input.tagIds);

  const amount = input.amount ?? out.amount.toString();
  // If an account changed, the old exchange amount no longer applies.
  const toAmount = resolveToAmount(
    from.currency,
    to.currency,
    amount,
    input.toAmount,
    accountsChanged ? undefined : into.amount.toString(),
  );

  const shared = {
    occurredAt: input.occurredAt,
    description: input.description,
    ...(input.tagIds && { tags: { set: input.tagIds.map((tagId) => ({ id: tagId })) } }),
  };

  await prisma.$transaction([
    prisma.transaction.update({ where: { id: out.id }, data: { ...shared, accountId: from.id, amount } }),
    prisma.transaction.update({ where: { id: into.id }, data: { ...shared, accountId: to.id, amount: toAmount } }),
  ]);
  return getTransfer(userId, out.id);
}

export async function deleteTransfer(userId: string, id: string) {
  const { out, into } = await findLegs(userId, id);
  await prisma.transaction.deleteMany({ where: { id: { in: [out.id, into.id] } } });
}
