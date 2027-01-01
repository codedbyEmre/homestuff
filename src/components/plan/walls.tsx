/*
 * The walls and doors as a floor plan draws them: cut walls are thick, a door is a gap with its swing, and the
 * balcony has a railing instead of walls. The lines are measured in the units of WIDE and TALL in data/rooms.ts.
 */

type Door = { room: string; gap: [number, number, number, number]; swing: string };

const wideDoors: Door[] = [
  { room: "living-room", gap: [424, 310, 12, 60], swing: "M435 370H495A60 60 0 0 0 435 310Z" },
  { room: "bedroom", gap: [424, 540, 12, 60], swing: "M435 600H495A60 60 0 0 0 435 540Z" },
  { room: "kitchen", gap: [446, 214, 60, 12], swing: "M446 225V285A60 60 0 0 0 506 225Z" },
  { room: "study", gap: [884, 214, 60, 12], swing: "M944 225V285A60 60 0 0 1 884 225Z" },
];

const tallDoors: Door[] = [
  { room: "living-room", gap: [150, 165, 40, 10], swing: "M190 174V214A40 40 0 0 1 150 174Z" },
  { room: "kitchen", gap: [236, 165, 40, 10], swing: "M236 174V214A40 40 0 0 0 276 174Z" },
  { room: "bedroom", gap: [20, 239, 40, 10], swing: "M20 240V200A40 40 0 0 1 60 240Z" },
  { room: "study", gap: [195, 239, 40, 10], swing: "M195 240V200A40 40 0 0 1 235 240Z" },
];

function Doors({ doors, lit }: { doors: Door[]; lit?: string }) {
  return doors.map(({ room, gap: [x, y, width, height], swing }) => (
    <g key={room}>
      <rect x={x} y={y} width={width} height={height} fill="var(--color-page)" />
      <path d={swing} className="plan-light" data-light={room} style={lit === room ? { fill: "var(--color-lamp)" } : undefined} />
      <path d={swing} className="plan-door" strokeWidth="2" />
    </g>
  ));
}

function Railing({ outer, inner, between, gap, line }: Record<"outer" | "inner" | "between", string> & Record<"gap" | "line", number>) {
  return (
    <g fill="none">
      <path d={between} stroke="var(--color-page)" strokeWidth={gap} />
      <path d={outer} stroke="var(--color-wall)" strokeWidth={line} />
      <path d={inner} stroke="var(--color-wall)" strokeWidth={line} />
    </g>
  );
}

/** The front door stands open on the home page. On the sign-in page it is shut until someone leaves through it. */
export function WideWalls({ shut, className }: { shut?: boolean; className?: string }) {
  const swing = "M890 610V520A90 90 0 0 0 800 610Z";
  return (
    <svg viewBox="0 0 1200 620" className={className} aria-hidden="true">
      <path
        d="M960 615H5V5H1195V225M430 5V615M430 220H1200M830 5V220M960 220V620M5 380H430"
        fill="none"
        stroke="var(--color-wall)"
        strokeWidth="10"
      />
      <Railing outer="M964 617H1198V225" inner="M964 604H1185V225" between="M964 611H1192V225" gap={16} line={2.5} />
      <Doors doors={wideDoors} />
      {/* The balcony slides. */}
      <rect x="954" y="350" width="12" height="130" fill="var(--color-page)" />
      <path d="M955 350L890 372V458L955 480Z" className="plan-light" data-light="balcony" />
      <path d="M958 350V422M963 408V480" stroke="var(--color-wall)" strokeWidth="3" />
      <rect x="800" y="609" width="90" height="12" fill="var(--color-page)" />
      <path d={swing} fill="var(--color-lamp)" className={shut ? "front-light" : undefined} />
      <path d="M890 520A90 90 0 0 0 800 610" className="plan-door" strokeWidth="2" />
      <path d="M890 610V520" className={shut ? "plan-door front-door" : "plan-door"} strokeWidth="6" />
    </svg>
  );
}

export function TallWalls({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 430" className={className} aria-hidden="true">
      <path
        d="M245 426H4V4H356V244M4 170H356M220 4V170M4 244H360M130 244V426M245 244V430"
        fill="none"
        stroke="var(--color-wall)"
        strokeWidth="8"
      />
      <Railing outer="M249 429H359V248" inner="M249 420H350V248" between="M249 425H355V248" gap={10} line={1.75} />
      <Doors doors={tallDoors} />
      <rect x="268" y="239" width="62" height="10" fill="var(--color-page)" />
      <path d="M268 242H302M296 246H330" stroke="var(--color-wall)" strokeWidth="2.5" />
      <rect x="351" y="184" width="10" height="46" fill="var(--color-page)" />
      <path d="M353 184H307A46 46 0 0 0 353 230Z" fill="var(--color-lamp)" />
      <path d="M353 184H307A46 46 0 0 0 353 230" className="plan-door" strokeWidth="2" />
    </svg>
  );
}
