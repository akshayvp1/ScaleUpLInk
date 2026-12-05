import type { ReactNode } from "react";
import { LogOut, Menu } from "lucide-react";

import { cn } from "../../lib/utils";
import type { AppNavItem } from "./AppSidebar";
import { Logo } from "../common/Logo";
import { UserMenu, type AppUser } from "../common/UserMenu";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "../ui/sheet";

function getInitials(user?: AppUser | null): string {
  const source = user?.name || user?.email || "U";
  return source.trim().slice(0, 2).toUpperCase();
}

interface MobileHeaderProps {
  brandShort: string;
  brandTitle: string;
  navItems: AppNavItem[];
  activePath: string;
  onNavigate: (item: AppNavItem) => void;
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
  user?: AppUser | null;
  onLogout: () => void | Promise<void>;
  loggingOut: boolean;
  profilePath?: string;
  topBarRight?: ReactNode;
}

/** Mobile top bar: slide-out navigation sheet, logo and user menu. */
export function MobileHeader({
  brandShort,
  brandTitle,
  navItems,
  activePath,
  onNavigate,
  isMenuOpen,
  setIsMenuOpen,
  user,
  onLogout,
  loggingOut,
  profilePath,
  topBarRight,
}: MobileHeaderProps) {
  return (
    <header className="z-40 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border/70 bg-background/90 px-3 backdrop-blur-xl sm:px-4">
      <div className="flex min-w-0 items-center gap-1">
        <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-[85%] max-w-xs gap-0 p-0"
          >
            <SheetHeader className="border-b border-border/70 p-5">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Logo short={brandShort} title={brandTitle} />
            </SheetHeader>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {navItems.map((item) => {
                const isActive = activePath === item.path;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onNavigate(item)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                        : "text-foreground/80 hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span className="truncate text-sm font-medium">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-border/70 p-4">
              <div className="mb-3 flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage
                    src={user?.profileImage}
                    alt={user?.name ?? "User"}
                  />
                  <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                    {getInitials(user)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {user?.name ?? "User"}
                  </p>
                  <p className="truncate text-xs capitalize text-muted-foreground">
                    {user?.role ?? ""}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setIsMenuOpen(false);
                  void onLogout();
                }}
                disabled={loggingOut}
                className="w-full justify-start rounded-xl"
              >
                <LogOut className="mr-3 h-5 w-5" />
                {loggingOut ? "Logging out..." : "Logout"}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
        <Logo short={brandShort} title={brandTitle} className="min-w-0" />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {topBarRight}
        <UserMenu
          user={user}
          onLogout={onLogout}
          loggingOut={loggingOut}
          profilePath={profilePath}
        />
      </div>
    </header>
  );
}
