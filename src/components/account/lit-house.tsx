import type { CSSProperties } from "react";
import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/data/photos";
import type { Crop } from "@/lib/photo";

/** The drawing is 520 wide and 640 high. Everything in it is placed in these units and scales along. */
const WIDTH = 520;
const HEIGHT = 640;

type Box = { x: number; y: number; w: number; h: number };

const place = ({ x, y, w, h }: Box): CSSProperties => ({
  left: `${(x / WIDTH) * 100}%`,
  top: `${(y / HEIGHT) * 100}%`,
  width: `${(w / WIDTH) * 100}%`,
  height: `${(h / HEIGHT) * 100}%`,
});

const door: Box = { x: 350, y: 444, w: 130, h: 196 };

/** In the order in which their lights come on. */
const rooms: { photo: PhotoName; box: Box; crop: Crop; shape?: string }[] = [
  { photo: "livingThrow", box: { x: 40, y: 444, w: 298, h: 196 }, crop: { ratio: "3:2", focus: [0.4, 0.66] }, shape: "rounded-t-[2.6cqw]" },
  { photo: "kitchenOpen", box: { x: 222, y: 244, w: 258, h: 188 }, crop: { ratio: "4:3", focus: [0.55, 0.4] } },
  { photo: "bedroom", box: { x: 0, y: 0, w: 520, h: 232 }, crop: { ratio: "9:4", focus: [0.62, 0.6] }, shape: "[clip-path:url(#attic)]" },
  { photo: "lampEvening", box: { x: 40, y: 244, w: 170, h: 188 }, crop: { ratio: "1:1", focus: [0.55, 0.5] } },
];

/**
 * The house from the logo, cut open: a photo in every room, and a front door that opens while a visitor
 * is on the way to Google or Apple. Only decoration, so screen readers skip it. globals.css has the motion.
 */
export function LitHouse({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className} style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}>
      <svg className="absolute size-0">
        {/* The roof with round corners, in the units of its own box. */}
        <clipPath id="attic" clipPathUnits="objectBoundingBox">
          <path d="M.0564 .8871.4667 .0666A.05 .1121 0 0 1 .5333 .0666L.9436 .8871A.0288 .0647 0 0 1 .9243 1H.0757A.0288 .0647 0 0 1 .0564 .8871Z" />
        </clipPath>
      </svg>
      <div className="relative size-full [container-type:inline-size]">
        {rooms.map(({ photo, box, crop, shape = "rounded-[2.6cqw]" }, index) => (
          <div
            key={photo}
            className={`absolute overflow-hidden ${shape}`}
            style={place(box)}
          >
            <Photo
              name={photo}
              alt=""
              eager
              sizes={`(min-width: 64rem) ${box.w}px, ${Math.round((box.w / WIDTH) * 70)}vw`}
              className={`room-light room-light-${index + 1}`}
              {...crop}
            />
          </div>
        ))}
        <div className="absolute overflow-hidden rounded-t-[2.6cqw] bg-[#ffe7b0] perspective-[120cqw]" style={place(door)}>
          <div className="front-door absolute inset-0 rounded-t-[2.6cqw] bg-star">
            <span className="absolute left-1/2 top-[14%] aspect-square w-[46%] -translate-x-1/2 rounded-full bg-[#ffe7b0]" />
            <span className="absolute right-[10%] top-[56%] aspect-square w-[9%] rounded-full bg-forest-deep" />
          </div>
        </div>
      </div>
    </div>
  );
}
