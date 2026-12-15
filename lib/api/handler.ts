import "server-only";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { ApiError, unauthorized } from "@/lib/api/errors";
import { Prisma } from "@/lib/generated/prisma/client";

export type AuthUser = { id: string; baseCurrency: string };

type HandlerArgs<P> = { request: NextRequest; params: P; user: AuthUser };
type Handler<P> = (args: HandlerArgs<P>) => Promise<Response>;

/**
 * Wraps a Route Handler with session auth (cookie or `Authorization: Bearer`)
 * and uniform error handling. Every handler receives the session user, whose
 * `id` must scope every query.
 *
 * Usage: `export const GET = authedRoute<{ id: string }>(async ({ params, user }) => …)`
 */
export function authedRoute<P extends Record<string, string> = Record<string, never>>(handler: Handler<P>) {
  return async (request: NextRequest, context: { params: Promise<P> }): Promise<Response> => {
    try {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) throw unauthorized();

      const params = await context.params;
      return await handler({
        request,
        params,
        user: { id: session.user.id, baseCurrency: session.user.baseCurrency ?? "USD" },
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export const ok = <T>(data: T, init?: ResponseInit) => Response.json({ data }, init);
export const created = <T>(data: T) => Response.json({ data }, { status: 201 });
export const noContent = () => new Response(null, { status: 204 });

function errorBody(code: string, message: string, details?: unknown) {
  return { error: { code, message, ...(details !== undefined && { details }) } };
}

function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json(errorBody(error.code, error.message, error.details), { status: error.status });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002": // unique constraint
        return Response.json(
          errorBody("CONFLICT", "A record with these values already exists", { fields: error.meta?.target }),
          { status: 409 },
        );
      case "P2003": // foreign key (Restrict) violation
        return Response.json(errorBody("CONFLICT", "This record is still referenced by other records"), {
          status: 409,
        });
      case "P2025": // record to update/delete not found
        return Response.json(errorBody("NOT_FOUND", "Resource not found"), { status: 404 });
    }
  }

  console.error("[api] Unhandled error", error);
  return Response.json(errorBody("INTERNAL_ERROR", "Something went wrong"), { status: 500 });
}
