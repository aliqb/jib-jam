import "server-only";
import { prisma } from "@/lib/db";
import { notFound } from "@/lib/api/errors";
import type { UpdateProfileInput } from "@/lib/validations/user";

const profileSelect = {
  id: true,
  name: true,
  firstName: true,
  lastName: true,
  username: true,
  displayUsername: true,
  email: true,
  emailVerified: true,
  image: true,
  baseCurrency: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: profileSelect });
  if (!user) throw notFound("User");
  return user;
}

/**
 * Note: changing `baseCurrency` doesn't touch each account's `rate`; the client
 * should prompt the user to update rates for accounts in other currencies.
 */
export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const current = await getProfile(userId);
  const firstName = input.firstName ?? current.firstName;
  const lastName = input.lastName ?? current.lastName;

  return prisma.user.update({
    where: { id: userId },
    data: {
      ...input,
      // Better Auth's required `name` mirrors "first last".
      name: `${firstName} ${lastName}`,
    },
    select: profileSelect,
  });
}
