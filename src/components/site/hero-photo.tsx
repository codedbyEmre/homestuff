import { getImageProps } from "next/image";
import { photoUrl } from "@/lib/photo";

/**
 * The large photo at the top of the home page. It fills its parent.
 *
 * Phones show only an upright slice of this wide photo. They get that slice already cut out, which is
 * less than half the download and looks the same.
 */
export function HeroPhoto() {
  const shared = { alt: "", fill: true, loading: "eager", fetchPriority: "high" } as const;
  const phone = getImageProps({
    ...shared,
    src: photoUrl("livingBright", { mirror: true, ratio: "2:3", focus: [0.33, 1] }),
    // Half the real width, so that sharp screens take the 640 pixel file. More detail is not visible here.
    sizes: "48vw",
  }).props;
  const wide = getImageProps({
    ...shared,
    src: photoUrl("livingBright", { mirror: true }),
    // Below 640 pixels the photo is cropped at the sides, so it is drawn wider than the screen.
    sizes: "(max-width: 639px) 260vw, 100vw",
  }).props;
  return (
    <picture>
      <source media="(width < 30rem)" srcSet={phone.srcSet} sizes={phone.sizes} />
      <img {...wide} alt="" className="object-cover object-[78%_100%] sm:object-[50%_78%]" />
    </picture>
  );
}
