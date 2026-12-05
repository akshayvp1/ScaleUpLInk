import React from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";

import type { AppNotification } from "../../services/notification/notificationService";
import NotificationBellPanel from "../notification/bell/NotificationBellPanel";
import { useNotificationBell } from "../notification/bell/useNotificationBell";
import { getNotificationTarget } from "../notification/notificationUtils";

const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const bell = useNotificationBell();

  const handleOpen = (notification: AppNotification) => {
    void bell.markRead(notification);
    bell.close();
    // Targets that no longer exist fall back to the full notifications page.
    const target = getNotificationTarget(notification) ?? { pathname: "/notification" };
    navigate(target.pathname, { state: target.state });
  };

  return (
    <div className="relative" ref={bell.containerRef}>
      <button
        type="button"
        onClick={bell.toggle}
        className="relative rounded-full p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Notifications"
        aria-expanded={bell.isOpen}
      >
        <Bell className="h-5 w-5" />
        {bell.unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white ring-2 ring-background">
            {bell.unreadCount > 9 ? "9+" : bell.unreadCount}
          </span>
        )}
      </button>

      {bell.isOpen && (
        <>
          <div className="fixed inset-0 z-[90] bg-slate-950/35 sm:hidden" onClick={bell.close} />
          <NotificationBellPanel
            notifications={bell.notifications}
            unreadCount={bell.unreadCount}
            isLoading={bell.isLoading}
            onOpen={handleOpen}
            onMarkAllRead={() => void bell.markAllRead()}
          />
        </>
      )}
    </div>
  );
}

export default NotificationBell;
