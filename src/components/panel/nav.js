import {
  ArrowLeftRight,
  BadgeCheck,
  Bell,
  Car,
  ClipboardList,
  Contact,
  CreditCard,
  FileCheck2,
  Gauge,
  HandCoins,
  History,
  LayoutDashboard,
  MapPinned,
  PlusCircle,
  Radar,
  Settings,
  ShieldCheck,
  TrendingUp,
  User,
  Users,
  Wallet,
} from "lucide-react";

export const PASSENGER_NAV = [
  { href: "/app", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/app/book", label: "Book a ride", icon: PlusCircle },
  { href: "/app/find-drivers", label: "Nearby drivers", icon: Radar },
  { href: "/app/history", label: "My rides", icon: History },
  { href: "/app/notifications", label: "Notifications", icon: Bell, badgeKey: "notifications" },
  { href: "/app/profile", label: "Profile", icon: User },
];

export const DRIVER_NAV = [
  { href: "/driver", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/driver/requests", label: "Ride requests", icon: Radar },
  { href: "/driver/history", label: "Ride history", icon: History },
  { href: "/driver/earnings", label: "Earnings", icon: TrendingUp },
  { href: "/driver/wallet", label: "Wallet", icon: Wallet },
  { href: "/driver/top-ups", label: "Top-ups", icon: CreditCard },
  { href: "/driver/verification", label: "Verification", icon: FileCheck2 },
  { href: "/driver/profile", label: "Profile & vehicle", icon: Car },
  { href: "/driver/notifications", label: "Notifications", icon: Bell, badgeKey: "notifications" },
];

export const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Passengers", icon: Users },
  { href: "/admin/drivers", label: "Drivers", icon: Car },
  { href: "/admin/verification", label: "Verification", icon: BadgeCheck },
  { href: "/admin/rides", label: "Rides", icon: MapPinned },
  { href: "/admin/wallet", label: "Wallets", icon: Wallet },
  { href: "/admin/wallet/topups", label: "Top-up requests", icon: CreditCard },
  { href: "/admin/wallet/transactions", label: "Ledger", icon: ArrowLeftRight },
  { href: "/admin/commissions", label: "Commission", icon: HandCoins },
  { href: "/admin/contacts", label: "Messages", icon: Contact },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export const ADMIN_GROUPS = [
  {
    label: "Overview",
    items: [ADMIN_NAV[0]],
  },
  {
    label: "People",
    items: [ADMIN_NAV[1], ADMIN_NAV[2], ADMIN_NAV[3]],
  },
  {
    label: "Operations",
    items: [ADMIN_NAV[4]],
  },
  {
    label: "Finance",
    items: [ADMIN_NAV[5], ADMIN_NAV[6], ADMIN_NAV[7], ADMIN_NAV[8]],
  },
  {
    label: "Platform",
    items: [ADMIN_NAV[9], ADMIN_NAV[10]],
  },
];

export const ROLE_META = {
  user: {
    label: "Passenger",
    icon: User,
    homeHref: "/app",
    notifHref: "/app/notifications",
    loginPath: "/login",
    publicHref: "/",
    accent: "Rider account",
  },
  driver: {
    label: "Driver",
    icon: ShieldCheck,
    homeHref: "/driver",
    notifHref: "/driver/notifications",
    loginPath: "/driver/login",
    publicHref: "/",
    accent: "Partner account",
  },
  admin: {
    label: "Administrator",
    icon: Gauge,
    homeHref: "/admin",
    notifHref: "/admin",
    loginPath: "/admin/login",
    publicHref: "/",
    accent: "Control room",
  },
};

export { ClipboardList };
