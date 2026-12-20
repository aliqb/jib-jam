import "server-only";
import { prisma } from "@/lib/db";
import { conflict, notFound } from "@/lib/api/errors";
import { Prisma } from "@/lib/generated/prisma/client";
import { requireVisibleInstitution } from "@/lib/services/guards";
import type { CreateAccountInput, ListAccountsQuery, UpdateAccountInput } from "@/lib/validations/account";

const { Decimal } = Prisma;

const accountSelect = {
  id: true,
  name: true,
  type: true,
  currency: true,
  initialBalance: true,
  rate: true,
  description: true,
  isArchived: true,
  createdAt: true,
  updatedAt: true,
  institution: { select: { id: true, title: true, type: true, icon: true } },
} satisfies Prisma.AccountSelect;

type AccountRow = Prisma.AccountGetPayload<{ select: typeof accountSelect }>;

/**
 * Balance per account = initialBalance + (INCOME + TRANSFER_IN) − (EXPENSE + TRANSFER_OUT).
 * Done with one grouped query instead of loading transactions.
 */
async function sumMovements(accountIds: string[]) {
  const net = new Map<string, Prisma.Decimal>();
  if (accountIds.length === 0) return net;

  const groups = await prisma.transaction.groupBy({
    by: ["accountId", "type"],
    where: { accountId: { in: accountIds } },
    _sum: { amount: true },
  });

  for (const g of groups) {
    const sum = g._sum.amount ?? new Decimal(0);
    const signed = g.type === "INCOME" || g.type === "TRANSFER_IN" ? sum : sum.negated();
    net.set(g.accountId, (net.get(g.accountId) ?? new Decimal(0)).plus(signed));
  }
  return net;
}

async function withBalances(rows: AccountRow[]) {
  const net = await sumMovements(rows.map((r) => r.id));
  return rows.map((row) => {
    const balance = row.initialBalance.plus(net.get(row.id) ?? 0);
    return {
      ...row,
      balance: balance.toFixed(2),
      balanceInBaseCurrency: balance.times(row.rate).toFixed(2),
    };
  });
}

export type AccountWithBalance = Awaited<ReturnType<typeof withBalances>>[number];

export async function listAccounts(userId: string, query: ListAccountsQuery) {
  const rows = await prisma.account.findMany({
    where: {
      userId,
      ...(!query.includeArchived && { isArchived: false }),
      ...(query.type && { type: { in: query.type } }),
    },
    select: accountSelect,
    orderBy: [{ isArchived: "asc" }, { createdAt: "asc" }],
  });
  return withBalances(rows);
}

export async function getAccount(userId: string, id: string) {
  const row = await prisma.account.findFirst({ where: { id, userId }, select: accountSelect });
  if (!row) throw notFound("Account");
  const [account] = await withBalances([row]);
  return account;
}

async function assertNameAvailable(userId: string, name: string, excludeId?: string) {
  const clash = await prisma.account.findFirst({
    where: { userId, name: { equals: name, mode: "insensitive" }, ...(excludeId && { id: { not: excludeId } }) },
    select: { id: true },
  });
  if (clash) throw conflict(`An account named "${name}" already exists`);
}

export async function createAccount(userId: string, baseCurrency: string, input: CreateAccountInput) {
  await assertNameAvailable(userId, input.name);
  if (input.institutionId) await requireVisibleInstitution(userId, input.institutionId, input.type);

  const row = await prisma.account.create({
    data: {
      ...input,
      userId,
      currency: input.currency ?? baseCurrency,
      institutionId: input.institutionId ?? null,
      description: input.description ?? null,
    },
    select: accountSelect,
  });
  const [account] = await withBalances([row]);
  return account;
}

export async function updateAccount(userId: string, id: string, input: UpdateAccountInput) {
  const existing = await prisma.account.findFirst({
    where: { id, userId },
    select: { currency: true, type: true, institutionId: true, _count: { select: { transactions: true } } },
  });
  if (!existing) throw notFound("Account");

  if (input.name) await assertNameAvailable(userId, input.name, id);
  // Re-check when either side changes: the type alone can make the current institution invalid.
  const institutionId = input.institutionId === undefined ? existing.institutionId : input.institutionId;
  if (institutionId && (input.institutionId !== undefined || input.type !== undefined)) {
    await requireVisibleInstitution(userId, institutionId, input.type ?? existing.type);
  }

  // Changing currency would silently reinterpret every recorded amount.
  if (input.currency && input.currency !== existing.currency && existing._count.transactions > 0) {
    throw conflict("Can't change the currency of an account that has transactions");
  }

  await prisma.account.update({ where: { id }, data: input });
  return getAccount(userId, id);
}

/** Total across accounts, converted with each account's `rate` into the user's base currency. */
export async function getBalanceSummary(userId: string, baseCurrency: string, includeArchived = false) {
  const accounts = await listAccounts(userId, { includeArchived });
  const total = accounts.reduce((sum, a) => sum.plus(a.balanceInBaseCurrency), new Decimal(0));

  return {
    baseCurrency,
    total: total.toFixed(2),
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      currency: a.currency,
      rate: a.rate,
      isArchived: a.isArchived,
      balance: a.balance,
      balanceInBaseCurrency: a.balanceInBaseCurrency,
    })),
  };
}
