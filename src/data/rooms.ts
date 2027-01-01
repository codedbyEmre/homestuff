import type { PhotoName } from "./photos";

/** Left, top, width and height. */
export type Box = readonly [number, number, number, number];

export type Room = {
  /** The same id as the category in the database. */
  id: string;
  name: string;
  /** One line for the top of the room's own page and for the home page. */
  line: string;
  /** Where it lies in the wide plan, in units of WIDE. */
  wide: Box;
  /** Where it lies in the upright plan for phones, in units of TALL. */
  tall: Box;
  photo?: PhotoName;
  focus?: readonly [number, number];
};

export const WIDE = [1200, 620] as const;
export const TALL = [360, 430] as const;

/** The flat this shop is arranged in. Every category of products is one of its rooms. */
export const rooms: Room[] = [
  {
    id: "living-room",
    name: "Living room",
    line: "For the hours after dinner: low light, a record, something warm to get under.",
    wide: [0, 0, 430, 380],
    tall: [0, 0, 220, 170],
    photo: "livingThrow",
    focus: [0.42, 0.6],
  },
  {
    id: "kitchen",
    name: "Kitchen",
    line: "Things that can stay out on the counter because you use them every day.",
    wide: [430, 0, 400, 220],
    tall: [220, 0, 140, 170],
    photo: "kitchenOpen",
    focus: [0.55, 0.4],
  },
  {
    id: "study",
    name: "Study",
    line: "Quiet keys, fewer cables and a place for the pen you keep losing.",
    wide: [830, 0, 370, 220],
    tall: [130, 244, 115, 186],
    photo: "deskSetup",
    focus: [0.45, 0.5],
  },
  {
    id: "bedroom",
    name: "Bedroom",
    line: "Soft light, clean air and somewhere to hang tomorrow's clothes.",
    wide: [0, 380, 430, 240],
    tall: [0, 244, 130, 186],
    photo: "bedroom",
    focus: [0.6, 0.62],
  },
  {
    id: "balcony",
    name: "Balcony",
    line: "Made for outside, and light enough to take further than that.",
    wide: [960, 220, 240, 400],
    tall: [245, 244, 115, 186],
    photo: "livingSun",
    focus: [0.24, 0.5],
  },
  {
    id: "hall",
    name: "Hall",
    line: "What you grab on the way out, and what looks after the place until you are back.",
    wide: [430, 220, 530, 400],
    tall: [0, 170, 360, 74],
  },
];

export const findRoom = (id: string | undefined) => rooms.find((room) => room.id === id);
export const roomHref = (id: string) => `/shop?room=${id}`;

/** The ways through the shop that are not a room. */
export const moreLinks = [
  { name: "All rooms", href: "/shop" },
  { name: "Sets", href: "/collections" },
  { name: "Reduced", href: "/deals" },
  { name: "Notes", href: "/blog" },
];
