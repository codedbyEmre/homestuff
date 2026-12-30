import { apiUrl } from "@/lib/api-url";
import { refreshCatalog } from "@/lib/catalog-server";

const passedOn = ["content-type", "cookie", "origin", "x-forwarded-for", "x-forwarded-host", "x-forwarded-proto"];
// Visitors who come back from Google or Apple are sent on to a page of the shop, with "location".
const passedBack = ["content-type", "location", "retry-after"];

const problem = (status: number, code: string, detail: string) =>
  Response.json({ status, code, detail }, { status });

/** Passes requests from the browser on to the .NET API, so cookies stay on the shop's own address. */
async function forward(request: Request, { params }: RouteContext<"/api/[...path]">) {
  const { path } = await params;
  const target = new URL(`/api/${path.map(encodeURIComponent).join("/")}`, apiUrl());
  // Dots in the path must not lead out of the public part of the API.
  if (!target.pathname.startsWith("/api/")) return problem(404, "not_found", "There is nothing here.");
  target.search = new URL(request.url).search;

  const headers = new Headers();
  for (const name of passedOn) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  let answer: Response;
  try {
    answer = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
    });
  } catch (error) {
    console.error(`The HomeStuff API does not answer at ${target.origin}.`, error);
    return problem(502, "unreachable", "The shop cannot be reached right now. Try again in a moment.");
  }

  // Orders and payments change the stock. A refusal means the visitor saw an outdated price or stock.
  const movesStock = request.method === "POST" && /^\/api\/(orders|payments)(\/|$)/.test(target.pathname);
  if (movesStock && (answer.ok || answer.status === 409)) await refreshCatalog();

  const back = new Headers({ "cache-control": "no-store" });
  for (const name of passedBack) {
    const value = answer.headers.get(name);
    if (value) back.set(name, value);
  }
  for (const cookie of answer.headers.getSetCookie()) back.append("set-cookie", cookie);
  return new Response(answer.body, { status: answer.status, headers: back });
}

export { forward as GET, forward as POST, forward as PUT };
