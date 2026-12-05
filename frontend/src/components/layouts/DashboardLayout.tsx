import { useState } from "react";
import { usePlatformSettings } from "../../context/PlatformSettingsContext";
import { AnnouncementBanner } from "../common/AnnouncementBanner";
import { useNavigate } from "react-router-dom";
import { Bell, Briefcase, Calendar, Crown, Home, MessageSquare, Newspaper, PlusCircle, Rss, Search, User } from "lucide-react";
import { toast } from "react-hot-toast";

import { AppShell } from "./AppShell";
import type { AppNavItem } from "./AppSidebar";
import { CreatePostDialog } from "../feed/CreatePostDialog";
import AiAssistant from "../ai/AiAssistant";
import NotificationBell from "../basics/NotificationBell";
import { ModeToggle } from "../mode-toggle";
import authService from "../../services/user/authService";
import { useCurrentUser } from "../../hooks/useCurrentUser";

/** Layout for signed-in entrepreneurs and investors. */
const DashboardLayout = () => {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { settings } = usePlatformSettings();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authService.logout();
      localStorage.clear();
      navigate("/signin");
      toast.success("Signed out");
    } catch (error) {
      console.error("Logout failed:", error);
      toast.error("Couldn't sign out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  // `mobileVisible` items form the bottom tab bar on phones (max 5);
  // everything is still reachable from the menu drawer.
  const navigationItems: AppNavItem[] = [
    { icon: Home, label: "Home", path: "/home", mobileVisible: true },
    { icon: Search, label: "Search", path: "/search", mobileVisible: true },
    { icon: Rss, label: "Feed", path: "/feeds" },
    { icon: Briefcase, label: "Investors", path: "/investors" },
    { icon: Calendar, label: "Events", path: "/events" },
    { icon: PlusCircle, label: "Create", path: "/create", mobileVisible: true, onClick: () => setShowCreatePost(true) },
    { icon: MessageSquare, label: "Messages", path: "/chat", mobileVisible: true },
    { icon: Bell, label: "Notifications", path: "/notification" },
    ...(settings.features.news ? [{ icon: Newspaper, label: "News", path: "/news" }] : []),
    { icon: User, label: "Profile", path: "/profile", mobileVisible: true },
    ...(user.role === "investor" || !settings.subscription.enabled
      ? []
      : [{ icon: Crown, label: "Premium", path: "/subscription" }]),
  ];

  return (
    <AppShell
      brandShort="SUL"
      brandTitle={settings.general.siteName}
      banner={<AnnouncementBanner text={settings.general.announcement} />}
      navItems={navigationItems}
      user={{ name: user.name, email: user.email, role: user.role ?? undefined, profileImage: user.profileImage }}
      onLogout={handleLogout}
      loggingOut={isLoggingOut}
      profilePath="/profile"
      topBarRight={
        <>
          <NotificationBell />
          <ModeToggle />
        </>
      }
    >
      <CreatePostDialog open={showCreatePost} onOpenChange={setShowCreatePost} />
      <AiAssistant />
    </AppShell>
  );
};

export default DashboardLayout;
