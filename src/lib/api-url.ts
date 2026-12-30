import "server-only";

/** Address of the .NET API. Only the Next.js server talks to it, never the browser. */
export function apiUrl() {
  const url = process.env.API_URL;
  if (!url) throw new Error("Set API_URL to the address of the HomeStuff API, such as http://localhost:5080.");
  return url;
}
