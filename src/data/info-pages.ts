export type InfoPage = {
  slug: string;
  title: string;
  intro: string;
  sections: { heading: string; paragraphs?: string[]; list?: string[] }[];
};

export const helpPages: InfoPage[] = [
  {
    slug: "shipping",
    title: "Shipping",
    intro: "Orders placed before 2 pm on a business day leave the warehouse the same day.",
    sections: [
      {
        heading: "Options and prices",
        list: [
          "Standard: 3 to 5 business days, $5.90. Free on orders of $50 or more",
          "Express: next business day, $12.90",
        ],
      },
      {
        heading: "Tracking",
        paragraphs: [
          "The status of every order is under Orders in your account. If you ordered as a guest, contact us with your order number.",
        ],
      },
      {
        heading: "If something goes wrong",
        paragraphs: [
          "If a parcel has not moved for three business days, or arrives damaged, contact us with your order number. We send a replacement and deal with the carrier ourselves.",
        ],
      },
    ],
  },
  {
    slug: "returns",
    title: "Returns",
    intro: "You have 30 days to change your mind, and returning is free.",
    sections: [
      {
        heading: "How to return something",
        list: [
          "Contact us with your order number and the item you want to send back",
          "Print the label we email you, or show the code at a drop-off point",
          "Pack it in any box. The original one is not required",
        ],
      },
      {
        heading: "Refunds",
        paragraphs: [
          "We refund the original payment method within five business days of receiving the parcel. Your bank may take a few days longer to show it.",
        ],
      },
      {
        heading: "What we cannot take back",
        paragraphs: ["Earbuds with opened tips and candles that have been lit, for hygiene and safety reasons. Faulty items are always covered by the warranty."],
      },
    ],
  },
];

export const legalPages: InfoPage[] = [
  {
    slug: "terms",
    title: "Terms of Service",
    intro: "Placeholder text for this demo store. Replace it with terms reviewed by a lawyer before launch.",
    sections: [
      { heading: "Orders", paragraphs: ["An order is an offer to buy. The contract is made when we confirm that the order has shipped."] },
      { heading: "Prices", paragraphs: ["Prices are in US dollars and include tax. If a price is clearly wrong, we contact you before charging anything."] },
      { heading: "Warranty", paragraphs: ["Every product has a two-year warranty against faults in materials and workmanship. Your legal rights are not affected."] },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    intro: "Placeholder text for this demo store. Replace it with a policy that matches your real data handling before launch.",
    sections: [
      { heading: "What we save", paragraphs: ["Orders with your name, email and delivery address. Messages from the contact form and newsletter sign-ups. With an account, also your cart, your saved things and a protected form of your password that nobody can read back."] },
      { heading: "What stays in your browser", paragraphs: ["Without an account, your cart and saved things never leave this browser. Copies of your orders are kept here as well, until you sign out or clear your site data."] },
      { heading: "Who else is involved", paragraphs: ["Photos load directly from Unsplash, which sees your IP address like any website you visit."] },
      { heading: "Signing in with Google or Apple", paragraphs: ["Only if you choose it. They learn that you sign in here, and tell us your name, your email address and a number that stands for your account with them. We never see your password there. With Apple you can hide your email address."] },
      { heading: "Card payments", paragraphs: ["You enter your card on the page of iyzico, our payment provider, so we never see it. For the payment we send iyzico your name, email, phone number, address and IP address, and what you order. We do not save the phone number."] },
    ],
  },
  {
    slug: "cookies",
    title: "Cookies",
    intro: "We only use cookies when you sign in.",
    sections: [
      { heading: "The sign-in cookie", paragraphs: ["It is called antre and keeps you signed in for 30 days. Signing out removes it. It is not used for tracking."] },
      { heading: "On the way through Google or Apple", paragraphs: ["If you sign in with one of them, two more cookies make sure that the answer belongs to you. They are removed when you are back, or expire within 15 minutes. Google and Apple use their own cookies on their own pages."] },
      { heading: "Local storage", paragraphs: ["The site remembers your cart, your saved things and a card payment you have started with your browser’s local storage. While you pay by card, the open tab also remembers what you typed at checkout. This is needed for the shop to work and is not used for tracking."] },
      { heading: "How to clear it", paragraphs: ["Open your browser settings, find site data for this address and delete it. You are then signed out, and a cart you filled as a guest is empty again."] },
    ],
  },
];

export const faq = [
  {
    question: "Do smart products need a hub?",
    answer: "No. Every smart product we sell connects over Wi-Fi and is set up from your phone. Most need a 2.4 GHz network, which nearly all routers have.",
  },
  {
    question: "Can I change an order after placing it?",
    answer: "Yes, until it is packed, which is usually within two hours. Contact us with your order number and we will update it.",
  },
  {
    question: "How do I use a promo code?",
    answer: "Enter it in the cart or at checkout, in the field above the total. One code works per order.",
  },
  {
    question: "Which countries do you ship to?",
    answer: "The United States, Canada, the United Kingdom, Germany, France, the Netherlands and Türkiye.",
  },
  {
    question: "What does the warranty cover?",
    answer: "Two years against faults in materials and workmanship. If something breaks through normal use, we repair or replace it.",
  },
  {
    question: "How can I pay?",
    answer: "By card on the secure page of iyzico, our payment provider, or on delivery to the courier, by card or cash. Checkout shows what is available right now.",
  },
];
