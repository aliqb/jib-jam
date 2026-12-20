import "server-only";
import { prisma } from "@/lib/db";
import { badRequest, notFound } from "@/lib/api/errors";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { TransactionType } from "@/lib/generated/prisma/enums";
import { getCategorySubtreeIds } from "@/lib/services/categories";
import { requireActiveAccount, requireCategory, requireTags } from "@/lib/services/guards";
import { deleteTransfer } from "@/lib/services/transfers";
import type {
  CreateTransactionInput,
  ListTransactionsQuery,
  UpdateTransactionInput,
} from "@/lib/validations/transaction";

export const transactionInclude = {
  account: { select: { id: true, name: true, currency: true } },
  category: { select: { id: true, title: true, type: true, parentId: true } },
  tags: { select: { id: true, title: true }, orderBy: { title: "asc" } },
  transferPeer: { select: { id: true, accountId: true } },
  transferPeerOf: { select: { id: true, accountId: true } },
} satisfies Prisma.TransactionInclude;

type TransactionRow = Prisma.TransactionGetPayload<{ include: typeof transactionInclude }>;

export const isTransferType = (type: TransactionType) => type === "TRANSFER_IN" || type === "TRANSFER_OUT";

/** Flattens the two self-relations into one `transfer` field; `transfer.id` addresses `/api/transfers/{id}`. */
export function toTransactionDto(row: TransactionRow) {
  const { transferPeer, transferPeerOf, ...rest } = row;
  const peer = transferPeer ?? transferPeerOf;
  return {
    ...rest,
    transfer: peer
      ? {
          id: row.type === "TRANSFER_OUT" ? row.id : peer.id,
          peerTransactionId: peer.id,
          peerAccountId: peer.accountId,
        }
      : null,
  };
}

export async function listTransactions(userId: string, query: ListTransactionsQuery) {
  const categoryIds = query.categoryId ? await getCategorySubtreeIds(userId, query.categoryId) : undefined;

  const where: Prisma.TransactionWhereInput = {
    account: { userId },
    ...(query.accountId && { accountId: { in: query.accountId } }),
    ...(query.type && { type: { in: query.type } }),
    ...(categoryIds && { categoryId: { in: categoryIds } }),
    ...(query.tagId && { tags: { some: { id: { in: query.tagId } } } }),
    ...((query.from || query.to) && { occurredAt: { gte: query.from, lte: query.to } }),
    ...(query.search && { description: { contains: query.search, mode: "insensitive" } }),
  };

  const rows = await prisma.transaction.findMany({
    where,
    include: transactionInclude,
    orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
    take: query.limit + 1, // one extra row tells us whether there's a next page
    ...(query.cursor && { cursor: { id: query.cursor }, skip: 1 }),
  });

  const hasMore = rows.length > query.limit;
  const page = hasMore ? rows.slice(0, query.limit) : rows;
  return {
    items: page.map(toTransactionDto),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
}

async function findOwned(userId: string, id: string) {
  const row = await prisma.transaction.findFirst({ where: { id, account: { userId } }, include: transactionInclude });
  if (!row) throw notFound("Transaction");
  return row;
}

export async function getTransaction(userId: string, id: string) {
  return toTransactionDto(await findOwned(userId, id));
}

async function requireMatchingCategory(userId: string, categoryId: string, type: "INCOME" | "EXPENSE") {
  const category = await requireCategory(userId, categoryId);
  // A category with no type is usable for both income and expense.
  if (category.type && category.type !== type) {
    throw badRequest(`Category type doesn't match the transaction type`, [
      { path: "categoryId", message: `Pick a ${type} category` },
    ]);
  }
}

export async function createTransaction(userId: string, input: CreateTransactionInput) {
  await requireActiveAccount(userId, input.accountId);
  await requireMatchingCategory(userId, input.categoryId, input.type);
  await requireTags(userId, input.tagIds);

  const row = await prisma.transaction.create({
    data: {
      accountId: input.accountId,
      type: input.type,
      amount: input.amount,
      categoryId: input.categoryId,
      occurredAt: input.occurredAt,
      description: input.description ?? null,
      tags: { connect: input.tagIds.map((id) => ({ id })) },
    },
    include: transactionInclude,
  });
  return toTransactionDto(row);
}

export async function updateTransaction(userId: string, id: string, input: UpdateTransactionInput) {
  const existing = await findOwned(userId, id);
  if (isTransferType(existing.type)) {
    throw badRequest("This is a transfer leg; update it via /api/transfers/{id}", {
      transferId: toTransactionDto(existing).transfer?.id,
    });
  }

  if (input.accountId && input.accountId !== existing.accountId) {
    await requireActiveAccount(userId, input.accountId);
  }

  const type = input.type ?? (existing.type as "INCOME" | "EXPENSE");
  const categoryId = input.categoryId ?? existing.categoryId;
  if (input.type || input.categoryId) {
    if (!categoryId) throw badRequest("categoryId is required");
    await requireMatchingCategory(userId, categoryId, type);
  }

  if (input.tagIds) await requireTags(userId, input.tagIds);

  const { tagIds, ...fields } = input;
  const row = await prisma.transaction.update({
    where: { id },
    data: {
      ...fields,
      ...(tagIds && { tags: { set: tagIds.map((tagId) => ({ id: tagId })) } }),
    },
    include: transactionInclude,
  });
  return toTransactionDto(row);
}

/** Deleting either leg of a transfer deletes the whole transfer. */
export async function deleteTransaction(userId: string, id: string) {
  const existing = await findOwned(userId, id);
  if (isTransferType(existing.type)) return deleteTransfer(userId, id);
  await prisma.transaction.delete({ where: { id } });
}
