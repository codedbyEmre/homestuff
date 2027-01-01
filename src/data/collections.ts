import type { PhotoName } from "./photos";

export type Collection = {
  slug: string;
  name: string;
  photo: PhotoName;
  focus?: readonly [number, number];
  summary: string;
  intro: string;
  products: string[];
};

export const collections: Collection[] = [
  {
    slug: "slow-living-room",
    name: "The Slow Living Room",
    photo: "livingThrow",
    summary: "Soft light, heavy knits and a speaker that stays out of the way.",
    intro:
      "Everything here is meant for the hours after dinner. Start with one warm lamp at seat height, add a throw you can actually get under, and leave the big light off.",
    products: [
      "cable-knit-throw",
      "block-table-lamp",
      "linen-cushion-set",
      "ring-vase",
      "amber-candle-set",
      "smart-speaker",
      "belt-drive-turntable",
      "woven-plant-basket",
    ],
  },
  {
    slug: "clear-desk",
    name: "The Clear Desk",
    photo: "deskSetup",
    summary: "Fewer cables, quieter keys and a place for everything small.",
    intro:
      "A desk gets messy because small things have nowhere to go. These pieces give them a home, and take a few cables away while they are at it.",
    products: [
      "pen-and-key-tray",
      "wireless-keyboard",
      "silent-wireless-mouse",
      "upright-charger",
      "adjustable-phone-stand",
      "desk-microphone",
      "over-ear-headphones",
      "braided-usb-c-cable",
    ],
  },
  {
    slug: "kitchen-in-order",
    name: "Kitchen in Order",
    photo: "kitchenJars",
    summary: "Jars you can see into, one good kettle and mugs that stack.",
    intro:
      "Open shelves only work when what is on them is worth looking at. Decant the dry goods, keep the kettle out, and let the rest live in a drawer.",
    products: [
      "airtight-glass-jars",
      "gooseneck-kettle",
      "stoneware-mug",
      "oak-floating-shelf",
      "smart-display-10",
      "classic-wall-clock",
    ],
  },
  {
    slug: "first-smart-home",
    name: "Your First Smart Home",
    photo: "cameraWindow",
    summary: "The devices worth starting with, all set up from one app.",
    intro:
      "You do not need a smart fridge. A few well-chosen devices handle heating, lights and cleaning, and every one of these works without a separate hub.",
    products: [
      "smart-home-starter-kit",
      "dimmable-bulb",
      "timer-plug",
      "learning-thermostat",
      "shelf-camera",
      "robot-vacuum",
      "smart-speaker",
    ],
  },
  {
    slug: "calm-bedroom",
    name: "The Calm Bedroom",
    photo: "bedroom",
    summary: "Low light, clean air and a phone that charges out of sight.",
    intro:
      "Good sleep is mostly about what you take out of the room. Start with the bright screens and the pile on the chair, then add a little mist and a low lamp.",
    products: [
      "block-table-lamp",
      "mist-diffuser",
      "tabletop-humidifier",
      "wireless-charging-pad",
      "open-garment-rack",
      "slim-hangers",
      "laundry-basket",
      "linen-cushion-set",
    ],
  },
  {
    slug: "weekend-away",
    name: "Weekend Away",
    photo: "livingSun",
    summary: "Small, tough and charged. Everything fits in one bag.",
    intro:
      "Pack less and choose things that do two jobs. Every item here fits in a daypack with room to spare for a sweater.",
    products: [
      "strap-speaker",
      "round-travel-speaker",
      "pocket-power-bank",
      "instant-camera",
      "pocket-phone-tripod",
      "pocket-earbuds",
      "smartwatch-active",
    ],
  },
];
