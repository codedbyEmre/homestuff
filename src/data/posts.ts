import type { PhotoName } from "./photos";

export type Post = {
  slug: string;
  title: string;
  date: string;
  minutes: number;
  topic: string;
  photo: PhotoName;
  focus?: readonly [number, number];
  summary: string;
  sections: { heading?: string; paragraphs?: string[]; list?: string[] }[];
  products: string[];
};

export const posts: Post[] = [
  {
    slug: "light-a-room-without-the-big-light",
    title: "How to light a room without the big light",
    date: "December 18, 2026",
    minutes: 4,
    topic: "Living room",
    photo: "lampEvening",
    summary: "Three small lamps beat one bright ceiling light. Here is where to put them.",
    sections: [
      {
        paragraphs: [
          "A ceiling light does one job well: it helps you find the remote. For everything else, it flattens the room and makes evenings feel like an office.",
          "The fix is several small sources at different heights. You do not need to rewire anything, and you can start with one.",
        ],
      },
      {
        heading: "Start at seat height",
        paragraphs: [
          "Put the first lamp where the shade sits just below your eyes when you are on the sofa. You get light on the page and none in your face.",
          "A bedside-sized lamp on a side table is usually right. Tall floor lamps work too, as long as the shade hides the bulb.",
        ],
      },
      {
        heading: "Add one low, one far",
        paragraphs: [
          "Place a second light low, on a shelf or a stool, and a third in the corner farthest from the first. The far corner matters most, because a dark corner makes a room look smaller.",
        ],
      },
      {
        heading: "Pick warm bulbs",
        list: [
          "2700 K for living rooms and bedrooms",
          "3000 K for kitchens and hallways",
          "4000 K only where you work with your hands",
        ],
      },
    ],
    products: ["block-table-lamp", "smart-led-bulb", "smart-plug-wifi", "amber-candle-set"],
  },
  {
    slug: "a-desk-that-stays-tidy",
    title: "A desk that stays tidy after Tuesday",
    date: "December 9, 2026",
    minutes: 5,
    topic: "Workspace",
    photo: "deskFlat",
    summary: "Tidying is easy. Keeping it that way takes a home for every small thing.",
    sections: [
      {
        paragraphs: [
          "Most desks are clean on Monday. By Wednesday there are two cups, a cable to nothing and a small pile of receipts. The problem is rarely discipline. Small things simply have nowhere to go.",
        ],
      },
      {
        heading: "Empty it completely",
        paragraphs: [
          "Take everything off, wipe it down, and put back only what you touched this week. Everything else goes in a drawer or out of the room.",
        ],
      },
      {
        heading: "Give the small things a tray",
        paragraphs: [
          "Keys, pens, earbuds and the phone need one shared place within reach. A tray with compartments works better than a box, because you can see what is missing.",
        ],
      },
      {
        heading: "Lose three cables",
        paragraphs: [
          "Keyboard, mouse and phone charger are the easy ones. Going wireless with those three clears more space than any shelf.",
        ],
      },
    ],
    products: ["desk-organizer", "wireless-keyboard", "silent-wireless-mouse", "wireless-charging-stand"],
  },
  {
    slug: "smart-home-where-to-start",
    title: "Smart home: what to buy first, and what to skip",
    date: "November 27, 2026",
    minutes: 6,
    topic: "Smart home",
    photo: "phoneCamera",
    summary: "Start with the chores you repeat every day. Skip anything that needs its own app.",
    sections: [
      {
        paragraphs: [
          "The best smart devices are boring. They do something you were already doing, at the time you were already doing it, and you stop thinking about it.",
        ],
      },
      {
        heading: "Buy first",
        list: [
          "A thermostat, because heating is usually the largest part of the bill",
          "A few bulbs in the rooms you use at night",
          "A plug or two for lamps and the coffee maker",
        ],
      },
      {
        heading: "Buy later",
        paragraphs: [
          "Robot vacuums save the most time but work best once the floor is clear. Sort out storage first, then let it loose.",
          "Cameras make sense if you travel. If you are home most days, a door sensor tells you nearly as much.",
        ],
      },
      {
        heading: "Before you order",
        paragraphs: [
          "Check that your Wi-Fi reaches the room, and that the device works with the assistant you already use. Those two questions prevent most returns.",
        ],
      },
    ],
    products: ["learning-thermostat", "smart-led-bulb", "smart-plug-wifi", "robot-vacuum-cleaner"],
  },
  {
    slug: "open-shelves-that-work",
    title: "Open kitchen shelves that work on a weekday",
    date: "November 14, 2026",
    minutes: 4,
    topic: "Kitchen",
    photo: "kitchenShelf",
    summary: "Keep daily things low, pretty things high, and dry goods in glass.",
    sections: [
      {
        paragraphs: [
          "Open shelves have a bad reputation because people load them like cupboards. Treat them as a counter that happens to be on the wall and they earn their place.",
        ],
      },
      {
        heading: "Sort by how often you reach",
        paragraphs: [
          "Mugs, bowls and breakfast go on the lowest shelf. The serving dish you use at New Year goes on the top one. The middle is for things you use a few times a week.",
        ],
      },
      {
        heading: "Decant the dry goods",
        paragraphs: [
          "Packaging is what makes a shelf look busy. Moving pasta, oats and rice into glass takes ten minutes, and you can see at a glance when you are running out.",
        ],
      },
      {
        heading: "Leave a third empty",
        paragraphs: [
          "It is the hardest rule and the one that matters. Empty space makes it look planned, and it gives you somewhere to put the groceries down.",
        ],
      },
    ],
    products: ["airtight-glass-jars", "oak-floating-shelf", "stoneware-mug", "gooseneck-kettle"],
  },
  {
    slug: "plants-that-survive-winter",
    title: "Houseplants that get through winter",
    date: "November 3, 2026",
    minutes: 3,
    topic: "Plants",
    photo: "monstera",
    summary: "Less water, more light, and nowhere near the radiator.",
    sections: [
      {
        paragraphs: [
          "Most houseplants that die in winter are overwatered. They grow slowly in low light, so they drink less, but we keep pouring on the summer schedule.",
        ],
      },
      {
        heading: "Halve the water",
        paragraphs: [
          "Push a finger an inch into the soil. If it feels damp, wait. A self-watering pot takes the guessing out of it.",
        ],
      },
      {
        heading: "Move them, do not mist them",
        paragraphs: [
          "A spot near a south-facing window does more than any spray bottle. Keep leaves off cold glass, and keep pots away from the radiator, where the air is driest.",
          "If the air in the whole room is dry, a small humidifier helps you as much as the plants.",
        ],
      },
    ],
    products: ["self-watering-planter", "woven-plant-basket", "tabletop-humidifier", "ring-vase"],
  },
  {
    slug: "a-bedroom-without-screens",
    title: "One month without a phone by the bed",
    date: "October 20, 2026",
    minutes: 5,
    topic: "Bedroom",
    photo: "bedroom",
    summary: "What we replaced it with, what we missed, and what we kept.",
    sections: [
      {
        paragraphs: [
          "Four of us on the team moved our phones out of the bedroom for a month. Two gave up in the first week. The other two still do it.",
        ],
      },
      {
        heading: "What made it stick",
        paragraphs: [
          "The two who lasted had put a charger somewhere else first. If the phone has a proper place in the hallway, leaving it there is easy. If it does not, it follows you to bed.",
        ],
      },
      {
        heading: "What filled the gap",
        list: [
          "A clock on the wall, since that was the most common reason to reach for the phone",
          "A lamp dim enough to read by without waking up",
          "A diffuser on a one-hour timer",
        ],
      },
      {
        heading: "What we missed",
        paragraphs: [
          "Mostly podcasts. One of us now uses a small speaker with a sleep timer, and says it is better than earbuds.",
        ],
      },
    ],
    products: ["wireless-charging-pad", "classic-wall-clock", "block-table-lamp", "aroma-diffuser"],
  },
];
