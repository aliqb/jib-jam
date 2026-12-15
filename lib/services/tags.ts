import "server-only";
import { prisma } from "@/lib/db";
import { conflict, notFound } from "@/lib/api/errors";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { CreateTagInput, ListTagsQuery, UpdateTagInput } from "@/lib/validations/tag";

const tagSelect = {
  id: true,
  title: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { transactions: true } },
} satisfies Prisma.TagSelect;

type TagRow = Prisma.TagGetPayload<{ select: typeof tagSelect }>;

const toDto = ({ _count, ...rest }: TagRow) => ({ ...rest, transactionCount: _count.transactions });

export async function listTags(userId: string, query: ListTagsQuery) {
  const rows = await prisma.tag.findMany({
    where: { userId, ...(query.search && { title: { contains: query.search, mode: "insensitive" } }) },
    select: tagSelect,
    orderBy: { title: "asc" },
  });
  return rows.map(toDto);
}

export async function getTag(userId: string, id: string) {
  const row = await prisma.tag.findFirst({ where: { id, userId }, select: tagSelect });
  if (!row) throw notFound("Tag");
  return toDto(row);
}

async function assertTitleAvailable(userId: string, title: string, excludeId?: string) {
  const clash = await prisma.tag.findFirst({
    where: { userId, title: { equals: title, mode: "insensitive" }, ...(excludeId && { id: { not: excludeId } }) },
    select: { id: true },
  });
  if (clash) throw conflict(`A tag named "${title}" already exists`);
}

export async function createTag(userId: string, input: CreateTagInput) {
  await assertTitleAvailable(userId, input.title);
  return toDto(await prisma.tag.create({ data: { userId, title: input.title }, select: tagSelect }));
}

export async function updateTag(userId: string, id: string, input: UpdateTagInput) {
  await getTag(userId, id);
  await assertTitleAvailable(userId, input.title, id);
  return toDto(await prisma.tag.update({ where: { id }, data: { title: input.title }, select: tagSelect }));
}

/** Removes the tag from its transactions too (implicit many-to-many join rows). */
export async function deleteTag(userId: string, id: string) {
  await getTag(userId, id);
  await prisma.tag.delete({ where: { id } });
}
