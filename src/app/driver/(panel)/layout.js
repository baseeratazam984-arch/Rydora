"use client";

import { AuthProvider, AuthGate } from "@/components/providers/AuthProvider";
import PanelShell from "@/components/panel/PanelShell";
import { DRIVER_NAV } from "@/components/panel/nav";

export default function DriverPanelLayout({ children }) {
  return (
    <AuthProvider role="driver" endpoint="/api/driver/me" loginPath="/driver/login">
      <AuthGate label="Loading your driver account…">
        <PanelShell role="driver" nav={DRIVER_NAV}>
          {children}
        </PanelShell>
      </AuthGate>
    </AuthProvider>
  );
}
