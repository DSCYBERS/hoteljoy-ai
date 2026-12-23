import type { Role } from "./roles";

// Passwords belong in the authentication provider, never in this public catalog.
export const DIRECT_LOGIN_ACCOUNTS = [
  { role: "super_admin", label: "Super Admin", email: "admin@dscyber.in" },
  { role: "hotel_owner", label: "Hotel Owner", email: "owner@dscyber.in" },
  { role: "general_manager", label: "General Manager", email: "manager@dscyber.in" },
  { role: "receptionist", label: "Receptionist / Front Desk", email: "frontdesk@dscyber.in" },
  { role: "accountant", label: "Accountant", email: "accountant@dscyber.in" },
  { role: "housekeeping", label: "Housekeeping", email: "housekeeping@dscyber.in" },
  { role: "restaurant_staff", label: "Restaurant Staff", email: "restaurant@dscyber.in" },
  { role: "maintenance", label: "Maintenance", email: "maintenance@dscyber.in" },
] as const satisfies ReadonlyArray<{ role: Role; label: string; email: string }>;
