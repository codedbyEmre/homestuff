import { Logo } from "@/components/ui/logo";
import { HeaderActions } from "./header-actions";
import { Nav } from "./nav";

/** Ends in a wall. The room a visitor is in opens it, and its light falls through. */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b-6 border-wall bg-page">
      <div className="shell flex h-16 items-stretch justify-between gap-3 lg:h-[4.5rem]">
        <div className="flex items-center">
          <Logo className="text-[1.75rem] lg:text-[2rem]" />
        </div>
        <Nav />
        <HeaderActions />
      </div>
    </header>
  );
}
