"use client";

import Link from "next/link";
import { PlusCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/data-display";
import NotificationsPanel from "@/components/panel/NotificationsPanel";

export default function PassengerNotificationsPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Notifications"
        description="Ride updates, driver offers, account notices and support replies in one place."
        actions={
          <Link href="/app/book" className="btn-gold btn-sm">
            <PlusCircle size={14} /> Book a ride
          </Link>
        }
      />
      <NotificationsPanel
        role="user"
        emptyAction={
          <Link href="/app/book" className="btn-gold btn-sm">
            <PlusCircle size={14} /> Book your first ride
          </Link>
        }
      />
    </div>
  );
}
