import "server-only";
import { prisma } from "@/lib/db";
import { conflict, forbidden, notFound } from "@/lib/api/errors";
import type { Prisma } from "@/lib/generated/prisma/client";
import type {
  CreateInstitutionInput,
  ListInstitutionsQuery,
  UpdateInstitutionInput,
} from "@/lib/validations/institution";

const institutionSelect = {
  id: true,
  title: true,
  icon: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.InstitutionSelect;

type InstitutionRow = Prisma.InstitutionGetPayload<{ select: typeof institutionSelect }>;

/** Hide the owner id; expose whether the entry is global or the user's own. */
function toDto({ userId, ...rest }: InstitutionRow) {
  return { ...rest, isGlobal: userId === null };
}

const visibleTo = (userId: string): Prisma.InstitutionWhereInput => ({ OR: [{ userId: null }, { userId }] });

export async function listInstitutions(userId: string, query: ListInstitutionsQuery) {
  const rows = await prisma.institution.findMany({
    where: {
      AND: [
        query.mine ? { userId } : visibleTo(userId),
        query.search ? { title: { contains: query.search, mode: "insensitive" } } : {},
      ],
    },
    select: institutionSelect,
    orderBy: [{ userId: { sort: "asc", nulls: "first" } }, { title: "asc" }],
  });
  return rows.map(toDto);
}

export async function getInstitution(userId: string, id: string) {
  const row = await prisma.institution.findFirst({
    where: { id, ...visibleTo(userId) },
    select: institutionSelect,
  });
  if (!row) throw notFound("Institution");
  return toDto(row);
}

/** Loads an institution the user may modify. Global entries are read-only. */
async function getOwned(userId: string, id: string) {
  const row = await prisma.institution.findFirst({ where: { id, ...visibleTo(userId) }, select: { userId: true } });
  if (!row) throw notFound("Institution");
  if (row.userId !== userId) throw forbidden("Global institutions can't be modified");
}

async function assertTitleAvailable(userId: string, title: string, excludeId?: string) {
  const clash = await prisma.institution.findFirst({
    where: {
      ...visibleTo(userId),
      title: { equals: title, mode: "insensitive" },
      ...(excludeId && { id: { not: excludeId } }),
    },
    select: { id: true },
  });
  if (clash) throw conflict(`An institution named "${title}" already exists`);
}

export async function createInstitution(userId: string, input: CreateInstitutionInput) {
  await assertTitleAvailable(userId, input.title);
  const row = await prisma.institution.create({
    data: { userId, title: input.title, icon: input.icon ?? null },
    select: institutionSelect,
  });
  return toDto(row);
}

export async function updateInstitution(userId: string, id: string, input: UpdateInstitutionInput) {
  await getOwned(userId, id);
  if (input.title) await assertTitleAvailable(userId, input.title, id);
  const row = await prisma.institution.update({ where: { id }, data: input, select: institutionSelect });
  return toDto(row);
}

/** Accounts using it keep existing; their `institutionId` becomes null (schema: `onDelete: SetNull`). */
export async function deleteInstitution(userId: string, id: string) {
  await getOwned(userId, id);
  await prisma.institution.delete({ where: { id } });
}
