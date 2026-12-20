import "server-only";
import { prisma } from "@/lib/db";
import { badRequest, conflict } from "@/lib/api/errors";
import type { AccountType } from "@/lib/generated/prisma/enums";
import { canHoldAccount } from "@/lib/validations/institution";

/**
 * Lookups that validate ids coming *inside a request body* belong to the user.
 * A foreign or unknown id is a 400 on the referencing field (not a 404 on the
 * resource itself), and never reveals whether the id exists for someone else.
 */

export async function requireAccount(userId: string, accountId: string, field = "accountId") {
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId },
    select: { id: true, name: true, currency: true, isArchived: true },
  });
  if (!account) throw badRequest("Account not found", [{ path: field, message: "Unknown account" }]);
  return account;
}

/** Same as `requireAccount`, but archived accounts can't receive new money movements. */
export async function requireActiveAccount(userId: string, accountId: string, field = "accountId") {
  const account = await requireAccount(userId, accountId, field);
  if (account.isArchived) {
    throw conflict("Account is archived", [{ path: field, message: "Unarchive the account first" }]);
  }
  return account;
}

export async function requireCategory(userId: string, categoryId: string, field = "categoryId") {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    select: { id: true, type: true, parentId: true },
  });
  if (!category) throw badRequest("Category not found", [{ path: field, message: "Unknown category" }]);
  return category;
}

export async function requireTags(userId: string, tagIds: string[], field = "tagIds") {
  if (tagIds.length === 0) return;
  const count = await prisma.tag.count({ where: { id: { in: tagIds }, userId } });
  if (count !== tagIds.length) {
    throw badRequest("One or more tags not found", [{ path: field, message: "Unknown tag id" }]);
  }
}

/**
 * Global institutions (`userId = null`) and the user's own are usable, and only
 * for account types they can hold (`canHoldAccount`).
 */
export async function requireVisibleInstitution(
  userId: string,
  institutionId: string,
  accountType: AccountType,
  field = "institutionId",
) {
  const institution = await prisma.institution.findFirst({
    where: { id: institutionId, OR: [{ userId: null }, { userId }] },
    select: { id: true, type: true },
  });
  if (!institution) throw badRequest("Institution not found", [{ path: field, message: "Unknown institution" }]);
  if (!canHoldAccount(institution.type, accountType)) {
    throw badRequest("Institution doesn't offer this account type", [
      { path: field, message: `A ${institution.type} institution can't hold a ${accountType} account` },
    ]);
  }
  return institution;
}
