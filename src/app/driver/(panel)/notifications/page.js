"use client";

import { Bell } from "lucide-react";
import { PageHeader } from "@/components/ui/data-display";
import NotificationsPanel from "@/components/panel/NotificationsPanel";

export default function DriverNotificationsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Ride requests, passenger cancellations, verification updates and wallet notices."
      />
      <NotificationsPanel
        role="driver"
        emptyAction={
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Bell size={13} className="text-gold" /> New alerts appear here in real time.
          </span>
        }
      />
    </div>
  );
}
