# Antre design system

Values live in `src/app/globals.css`. Components use the tokens and utilities from there and hold none of their own.

## Idea
The shop is a flat. Categories are rooms, the home page is the floor plan, and you come in through the hall: *antre*. A lamp that is on shows where you are and what is going on.

## Devices
- **The plan** (`components/plan`): thick walls, doors with their swing, photos as floors. `FloorPlan` is the home page, `MiniPlan` says which room you are in, `NightPlan` stands at the front door on the sign-in page. All are drawn from `data/rooms.ts`.
- **The wall**: a thick aubergine line. It closes the header and opens a new part of a page. Thin lines only separate rows of one list.
- **The light**: lamp yellow means "on". The current room, a chosen filter, a saved thing, a filled cart, a reduced price. Never decoration.
- **The door corner**: every control has one large round corner at the top right, like a door's swing on a plan. Photos and fields stay square.

## Colour
- Page `#ffffff`, plaster and lines in cool greys with a little aubergine.
- Wall `#3d1f4f`: walls, buttons, the footer.
- Lamp `#ffd045`: see above. Text on it is always ink, never white.

## Type
Gantari for everything. Headings are bold and tight, in sentence case. No labels above headings, no capitals for style.

## Products
Photo, name, price and one button, on the page itself. No cards, no shadows, no ratings: nobody has rated anything, so the shop does not pretend.

## Motion
The light follows the pointer or the keyboard from room to room. On signing in, the front door opens. Everything else only answers a press. Reduced motion keeps the light and drops the movement.

## Voice
Plain and a little at home. Rooms and things, not categories and products. Say what it does, what it costs and when it leaves.
