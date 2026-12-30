import { Logo } from "@/components/ui/logo";
import { HeaderActions } from "./header-actions";
import { Nav } from "./nav";

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-paper/92 backdrop-blur-md">
      <div className="shell flex h-[4.25rem] items-center justify-between gap-2 sm:gap-4 lg:h-[4.75rem]">
        <Logo className="text-[clamp(1.125rem,5.8vw,1.375rem)] sm:text-[1.625rem]" />
        <Nav />
        <HeaderActions />
      </div>
    </header>
  );
}
