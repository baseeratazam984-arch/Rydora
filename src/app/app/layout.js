"use client";

import { AuthProvider, AuthGate } from "@/components/providers/AuthProvider";
import PanelShell from "@/components/panel/PanelShell";
import { PASSENGER_NAV } from "@/components/panel/nav";

export default function PassengerPanelLayout({ children }) {
  return (
    <AuthProvider role="user" endpoint="/api/auth/me?role=user" loginPath="/login">
      <AuthGate label="Loading your rider account…">
        <PanelShell role="user" nav={PASSENGER_NAV}>
          {children}
        </PanelShell>
      </AuthGate>
    </AuthProvider>
  );
}
