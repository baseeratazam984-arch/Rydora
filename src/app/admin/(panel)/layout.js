"use client";

import { AuthProvider, AuthGate } from "@/components/providers/AuthProvider";
import PanelShell from "@/components/panel/PanelShell";
import { ADMIN_NAV, ADMIN_GROUPS } from "@/components/panel/nav";

export default function AdminPanelLayout({ children }) {
  return (
    <AuthProvider role="admin" endpoint="/api/auth/me?role=admin" loginPath="/admin/login">
      <AuthGate label="Opening the control room…">
        <PanelShell role="admin" nav={ADMIN_NAV} groups={ADMIN_GROUPS}>
          {children}
        </PanelShell>
      </AuthGate>
    </AuthProvider>
  );
}
