import "server-only";
import { z } from "zod";
import { badRequest } from "@/lib/api/errors";

/** Converts zod issues into a compact, client-friendly list. */
export function formatIssues(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

/** Parses and validates a JSON request body. Throws a 400 ApiError on failure. */
export async function parseBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw badRequest("Request body must be valid JSON");
  }

  const result = schema.safeParse(json);
  if (!result.success) throw badRequest("Invalid request body", formatIssues(result.error));
  return result.data;
}

/** Validates URL search params. Repeated keys become arrays. Throws a 400 ApiError on failure. */
export function parseQuery<T extends z.ZodType>(request: Request, schema: T): z.output<T> {
  const params = new URL(request.url).searchParams;
  const raw: Record<string, string | string[]> = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    raw[key] = values.length > 1 ? values : values[0];
  }

  const result = schema.safeParse(raw);
  if (!result.success) throw badRequest("Invalid query parameters", formatIssues(result.error));
  return result.data;
}
