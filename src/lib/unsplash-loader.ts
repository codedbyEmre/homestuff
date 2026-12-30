type LoaderArgs = { src: string; width: number; quality?: number };

/** next/image loader: asks the Unsplash CDN for the exact width the browser picked. */
export default function unsplashLoader({ src, width, quality }: LoaderArgs) {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality ?? 75));
  url.searchParams.set("auto", "format");
  return url.toString();
}
