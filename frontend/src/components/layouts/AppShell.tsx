import { useState, type ReactNode } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { cn } from "../../lib/utils";
import { useIsMobile } from "../../hooks/use-mobile";
import { AppSidebar, type AppNavItem } from "./AppSidebar";
import { TopBar } from "./TopBar";
import { MobileTabBar } from "./MobileTabBar";
import { MobileHeader } from "./MobileHeader";
import type { AppUser } from "../common/UserMenu";

interface AppShellProps {
  brandShort?: string;
  brandTitle: string;
  navItems: AppNavItem[];
  user?: AppUser | null;
  onLogout: () => void | Promise<void>;
  loggingOut?: boolean;
  profilePath?: string;
  topBarRight?: ReactNode;
  /** Rendered above the page content (e.g. an admin announcement). */
  banner?: ReactNode;
  children?: ReactNode;
}

export function AppShell({
  brandShort = "SUL",
  brandTitle,
  navItems,
  user,
  onLogout,
  loggingOut = false,
  profilePath,
  topBarRight,
  banner,
  children,
}: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [isCompact, setIsCompact] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleNavigate = (item: AppNavItem) => {
    setIsMenuOpen(false);
    if (item.onClick) {
      item.onClick();
      return;
    }
    navigate(item.path);
  };

  const mobileNavItems = navItems.filter((item) => item.mobileVisible);
  const isChatRoute =
    location.pathname === "/chat" || location.pathname.startsWith("/chat/");
  const isHomeRoute =
    location.pathname === "/home" || location.pathname === "/feeds";

  if (isChatRoute) {
    return (
      <div className="flex h-dvh w-full overflow-hidden bg-background text-foreground">
        <Outlet />
        {children}
      </div>
    );
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      {!isMobile && (
        <AppSidebar
          brandShort={brandShort}
          brandTitle={brandTitle}
          navItems={navItems}
          activePath={location.pathname}
          onNavigate={handleNavigate}
          isCompact={isCompact}
          onToggleCompact={() => setIsCompact((value) => !value)}
          user={user}
          onLogout={onLogout}
          loggingOut={loggingOut}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {isMobile ? (
          <MobileHeader
            brandShort={brandShort}
            brandTitle={brandTitle}
            navItems={navItems}
            activePath={location.pathname}
            onNavigate={handleNavigate}
            isMenuOpen={isMenuOpen}
            setIsMenuOpen={setIsMenuOpen}
            user={user}
            onLogout={onLogout}
            loggingOut={loggingOut}
            profilePath={profilePath}
            topBarRight={topBarRight}
          />
        ) : (
          <TopBar right={topBarRight} />
        )}

        <main
          className={cn(
            "surface-gradient flex-grow overflow-y-auto",
            isMobile ? "pb-24" : ""
          )}
        >
          <div
            className={cn(
              "mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8",
              isHomeRoute && "py-4 sm:py-5"
            )}
          >
            {banner}
            <Outlet />
            {children}
          </div>
        </main>
      </div>

      {isMobile && (
        <MobileTabBar
          navItems={mobileNavItems}
          activePath={location.pathname}
          onNavigate={handleNavigate}
        />
      )}
    </div>
  );
}

export default AppShell;
