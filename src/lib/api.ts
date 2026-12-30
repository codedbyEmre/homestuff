"use client";

export class ApiError extends Error {
  constructor(
    message: string,
    /** A stable name for the problem, such as "out_of_stock". */
    readonly code: string,
  ) {
    super(message);
  }
}

const byStatus: Record<number, string> = {
  400: "Some details were not accepted. Check them and try again.",
  401: "You are signed out. Sign in and try again.",
  429: "That was a lot of tries. Wait a minute and try again.",
};

/** Calls the shop's API. Every failure becomes an ApiError whose message can be shown as it is. */
export async function api<T = void>(
  path: string,
  { method = "GET", body }: { method?: "GET" | "POST" | "PUT"; body?: unknown } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      // Lets a save finish when the visitor leaves the page right after a change.
      keepalive: method === "PUT",
      ...(body !== undefined && {
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
  } catch {
    throw new ApiError("The shop cannot be reached. Check your connection and try again.", "unreachable");
  }
  if (response.status === 204) return undefined as T;
  if (response.ok) return (await response.json()) as T;

  const problem = (await response.json().catch(() => null)) as { code?: string; detail?: string } | null;
  const known = problem?.code && problem.detail;
  throw new ApiError(
    known || (byStatus[response.status] ?? "Something went wrong on our side. Try again in a moment."),
    problem?.code ?? String(response.status),
  );
}

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Try again in a moment.";
