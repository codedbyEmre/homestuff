import Image from "next/image";
import type { PhotoName } from "@/data/photos";
import { cx } from "@/lib/format";
import { photoUrl, type Crop, type PhotoId } from "@/lib/photo";

type Props = Crop & {
  /** A name from data/photos.ts, or the id a product comes with. */
  name: PhotoName | PhotoId;
  alt: string;
  sizes: string;
  className?: string;
  /** Loads right away. Use for photos visible before scrolling. */
  eager?: boolean;
};

/** Fills its parent, which must be positioned and have a size. */
export function Photo({ name, alt, sizes, className, eager, ...crop }: Props) {
  return (
    <Image
      src={photoUrl(name, crop)}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      className={cx("object-cover", className)}
    />
  );
}
