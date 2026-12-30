
export type Review = { author: string; rating: number; date: string; title: string; body: string };

/** Sample reviews. Each product shows the set for its category. */
export const reviewsByCategory: Record<string, Review[] | undefined> = {
  "home-living": [
    {
      author: "Maya R.",
      rating: 5,
      date: "December 12, 2026",
      title: "Better in person",
      body: "The color is softer than on screen, and it feels more solid than the price suggests. It has not moved from its spot since I unpacked it.",
    },
    {
      author: "Jonas K.",
      rating: 5,
      date: "November 28, 2026",
      title: "Bought a second one",
      body: "Got one for us and one as a gift. Both arrived well packed, with no plastic inside the box.",
    },
    {
      author: "Priya S.",
      rating: 4,
      date: "November 9, 2026",
      title: "Lovely, a bit smaller than I pictured",
      body: "Check the measurements before you order. I expected something larger, but it suits the shelf well.",
    },
  ],
  electronics: [
    {
      author: "Daniel O.",
      rating: 5,
      date: "December 15, 2026",
      title: "Set up in five minutes",
      body: "Charged it, paired it, done. A month in, I have not had to reconnect it once.",
    },
    {
      author: "Lena F.",
      rating: 4,
      date: "December 2, 2026",
      title: "Does what it says",
      body: "Battery life matches the description. I would have liked a longer cable in the box.",
    },
    {
      author: "Chris T.",
      rating: 5,
      date: "November 17, 2026",
      title: "Replaced a pricier one",
      body: "I came from something twice the price and do not miss it.",
    },
  ],
  "phone-accessories": [
    {
      author: "Sofia M.",
      rating: 5,
      date: "December 18, 2026",
      title: "Use it every day",
      body: "Sturdy, tidy and works with my case on. Exactly what I needed for the kitchen counter.",
    },
    {
      author: "Ben A.",
      rating: 4,
      date: "December 4, 2026",
      title: "Good value",
      body: "Well made for the price. Shipping took three days.",
    },
    {
      author: "Hana Y.",
      rating: 5,
      date: "November 21, 2026",
      title: "Finally one that lasts",
      body: "My last two from other shops gave up within a year. This one still looks new after eight months.",
    },
  ],
  "audio-music": [
    {
      author: "Marcus L.",
      rating: 5,
      date: "December 16, 2026",
      title: "Clear sound, no fuss",
      body: "Voices are easy to follow and the bass does not take over. Pairing worked the first time.",
    },
    {
      author: "Elif D.",
      rating: 5,
      date: "December 1, 2026",
      title: "Comfortable for hours",
      body: "I work with music on all day and forget it is there. The battery outlasts my week.",
    },
    {
      author: "Tom W.",
      rating: 4,
      date: "November 13, 2026",
      title: "Great, but read the manual",
      body: "Some of the controls are not obvious at first. Once you know them, it is excellent.",
    },
  ],
  "smart-home": [
    {
      author: "Nadia B.",
      rating: 5,
      date: "December 19, 2026",
      title: "Even my parents use it",
      body: "Setup took one evening for the whole flat. The app is plain and does not push you to buy more.",
    },
    {
      author: "Oliver G.",
      rating: 4,
      date: "December 6, 2026",
      title: "Reliable after the first day",
      body: "It dropped off the Wi-Fi once on day one. After an update it has been solid for two months.",
    },
    {
      author: "Carla V.",
      rating: 5,
      date: "November 24, 2026",
      title: "Quiet and useful",
      body: "I was not sure I needed one. Now it runs every morning and I barely notice it.",
    },
  ],
  "storage-organization": [
    {
      author: "Ingrid H.",
      rating: 5,
      date: "December 11, 2026",
      title: "The hallway is calm again",
      body: "It looks good enough to leave out, which means people actually use it.",
    },
    {
      author: "Rafael C.",
      rating: 5,
      date: "November 30, 2026",
      title: "Solid material",
      body: "Heavier than I expected, in a good way. No smell, no rough edges.",
    },
    {
      author: "Amy P.",
      rating: 4,
      date: "November 15, 2026",
      title: "Nice, measure first",
      body: "Fits our shelf with half an inch to spare. The listed size is accurate.",
    },
  ],
};
