import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { bearer, username } from "better-auth/plugins";
import { prisma } from "@/lib/db";
import { DEFAULT_CATEGORIES } from "@/lib/default-categories";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      firstName: { type: "string", required: true },
      lastName: { type: "string", required: true },
      baseCurrency: { type: "string", required: false, defaultValue: "USD" },
    },
  },
  // Better Auth's credential table is renamed so it doesn't clash with our money `Account`.
  account: { modelName: "authAccount" },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          for (const c of DEFAULT_CATEGORIES) {
            await prisma.category.create({
              data: {
                userId: user.id,
                title: c.title,
                type: c.type,
                children: c.children && {
                  create: c.children.map((title) => ({ userId: user.id, title, type: c.type })),
                },
              },
            });
          }
        },
      },
    },
  },
  plugins: [
    username(), // sign in with username or email
    bearer(), // allow `Authorization: Bearer <token>` for non-browser REST clients
    nextCookies(), // must be last
  ],
});

export type Session = typeof auth.$Infer.Session;
