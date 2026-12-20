import "server-only";
import { prisma } from "@/lib/db";
import { badRequest, conflict, notFound } from "@/lib/api/errors";
import type { Prisma } from "@/lib/generated/prisma/client";
import { requireCategory } from "@/lib/services/guards";
import type {
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateCategoryInput,
} from "@/lib/validations/category";

const categorySelect = {
  id: true,
  title: true,
  type: true,
  parentId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CategorySelect;

type CategoryRow = Prisma.CategoryGetPayload<{ select: typeof categorySelect }>;
type CategoryNode = CategoryRow & { children: CategoryNode[] };

function buildTree(rows: CategoryRow[]): CategoryNode[] {
  const nodes = new Map(rows.map((r) => [r.id, { ...r, children: [] as CategoryNode[] }]));
  const roots: CategoryNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    (parent ? parent.children : roots).push(node);
  }
  return roots;
}

/** Ids of the category and all of its descendants (any depth). */
export async function getCategorySubtreeIds(userId: string, rootId: string) {
  const all = await prisma.category.findMany({ where: { userId }, select: { id: true, parentId: true } });
  const childrenOf = new Map<string, string[]>();
  for (const c of all) {
    if (c.parentId) childrenOf.set(c.parentId, [...(childrenOf.get(c.parentId) ?? []), c.id]);
  }

  const ids: string[] = [];
  const stack = [rootId];
  while (stack.length) {
    const id = stack.pop()!;
    ids.push(id);
    stack.push(...(childrenOf.get(id) ?? []));
  }
  return ids;
}

export async function listCategories(userId: string, query: ListCategoriesQuery) {
  const rows = await prisma.category.findMany({
    where: { userId, ...(query.type && { OR: [{ type: query.type }, { type: null }] }) },
    select: categorySelect,
    orderBy: { title: "asc" },
  });
  return query.view === "tree" ? buildTree(rows) : rows;
}

export async function getCategory(userId: string, id: string) {
  const row = await prisma.category.findFirst({
    where: { id, userId },
    select: {
      ...categorySelect,
      parent: { select: { id: true, title: true } },
      children: { select: { id: true, title: true }, orderBy: { title: "asc" } },
      _count: { select: { transactions: true } },
    },
  });
  if (!row) throw notFound("Category");
  const { _count, ...rest } = row;
  return { ...rest, transactionCount: _count.transactions };
}

/**
 * The DB unique key is (userId, parentId, title), but Postgres treats NULL
 * parentIds as distinct, so root duplicates must be checked here.
 */
async function assertTitleAvailable(userId: string, parentId: string | null, title: string, excludeId?: string) {
  const clash = await prisma.category.findFirst({
    where: {
      userId,
      parentId,
      title: { equals: title, mode: "insensitive" },
      ...(excludeId && { id: { not: excludeId } }),
    },
    select: { id: true },
  });
  if (clash) throw conflict(`A category named "${title}" already exists at this level`);
}

export async function createCategory(userId: string, input: CreateCategoryInput) {
  const parentId = input.parentId ?? null;
  let type = input.type ?? null;

  if (parentId) {
    const parent = await requireCategory(userId, parentId, "parentId");
    if (parent.type) {
      if (type && type !== parent.type) {
        throw badRequest("A subcategory must have the same type as its parent", [
          { path: "type", message: `Parent is ${parent.type}` },
        ]);
      }
      type = parent.type;
    }
  }

  await assertTitleAvailable(userId, parentId, input.title);
  return prisma.category.create({
    data: { userId, title: input.title, type, parentId },
    select: categorySelect,
  });
}

export async function updateCategory(userId: string, id: string, input: UpdateCategoryInput) {
  const existing = await prisma.category.findFirst({ where: { id, userId }, select: categorySelect });
  if (!existing) throw notFound("Category");

  const parentId = input.parentId === undefined ? existing.parentId : input.parentId;

  if (input.parentId) {
    const parent = await requireCategory(userId, input.parentId, "parentId");
    // A null-typed (both) parent accepts any child; a typed one only the same type.
    if (parent.type && parent.type !== existing.type) {
      throw badRequest("A subcategory must have the same type as its parent", [
        { path: "parentId", message: `Parent is ${parent.type}` },
      ]);
    }
    // Moving under itself or one of its descendants would create a cycle.
    const subtree = await getCategorySubtreeIds(userId, id);
    if (subtree.includes(input.parentId)) {
      throw badRequest("A category can't be moved under itself or its subcategories", [
        { path: "parentId", message: "Would create a cycle" },
      ]);
    }
  }

  if (input.title !== undefined || input.parentId !== undefined) {
    await assertTitleAvailable(userId, parentId, input.title ?? existing.title, id);
  }

  return prisma.category.update({
    where: { id },
    data: { title: input.title, parentId },
    select: categorySelect,
  });
}

export async function deleteCategory(userId: string, id: string) {
  const existing = await prisma.category.findFirst({
    where: { id, userId },
    select: { _count: { select: { children: true, transactions: true } } },
  });
  if (!existing) throw notFound("Category");

  if (existing._count.children > 0) {
    throw conflict("Delete or move its subcategories first");
  }
  if (existing._count.transactions > 0) {
    throw conflict(`Category is used by ${existing._count.transactions} transaction(s); recategorize them first`);
  }

  await prisma.category.delete({ where: { id } });
}
