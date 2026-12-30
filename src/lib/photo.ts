import { photos, type PhotoName } from "@/data/photos";

/** The id of a photo on images.unsplash.com. Products store it like this in the database. */
export type PhotoId = `photo-${string}`;

export type Crop = {
  /** Aspect ratio as "width:height". The CDN crops, so no wasted pixels are sent. */
  ratio?: string;
  /** Focal point, 0 to 1 from the top left. */
  focus?: readonly [number, number] | null;
  /** 1 is the full photo, 2 shows half of it, and so on. */
  zoom?: number | null;
  /** Mirrors the photo left to right. */
  mirror?: boolean;
};

const isId = (name: PhotoName | PhotoId): name is PhotoId => name.startsWith("photo-");

export function photoUrl(name: PhotoName | PhotoId, { ratio, focus, zoom, mirror }: Crop = {}) {
  const url = new URL(`https://images.unsplash.com/${isId(name) ? name : photos[name]}`);
  if (ratio) {
    url.searchParams.set("ar", ratio);
    url.searchParams.set("fit", "crop");
  }
  if (focus || zoom) {
    const [x, y] = focus ?? [0.5, 0.5];
    url.searchParams.set("crop", "focalpoint");
    url.searchParams.set("fp-x", String(x));
    url.searchParams.set("fp-y", String(y));
    if (zoom) url.searchParams.set("fp-z", String(zoom));
  }
  if (mirror) url.searchParams.set("flip", "h");
  return url.toString();
}
