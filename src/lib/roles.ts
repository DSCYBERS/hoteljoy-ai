// Shared role catalog for the app.
export const ROLES = [
  "super_admin",
  "hotel_owner",
  "general_manager",
  "receptionist",
  "accountant",
  "housekeeping",
  "restaurant_staff",
  "maintenance",
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_RANK: Record<Role, number> = {
  super_admin: 100,
  hotel_owner: 80,
  general_manager: 60,
  receptionist: 40,
  accountant: 40,
  housekeeping: 20,
  restaurant_staff: 20,
  maintenance: 20,
};

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  hotel_owner: "Hotel Owner",
  general_manager: "General Manager",
  receptionist: "Receptionist",
  accountant: "Accountant",
  housekeeping: "Housekeeping",
  restaurant_staff: "Restaurant Staff",
  maintenance: "Maintenance",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  super_admin: "Full platform control. First signup gets this role.",
  hotel_owner: "Owns the property. All ops, staff & finances.",
  general_manager: "Runs day-to-day operations & manages staff.",
  receptionist: "Front desk: guests, reservations, check-in/out.",
  accountant: "Reads reservations & guest data for reporting.",
  housekeeping: "Room status & cleaning tasks.",
  restaurant_staff: "F&B and restaurant operations.",
  maintenance: "Facility upkeep & repairs.",
};

export const roleLabel = (r: string) => ROLE_LABEL[r as Role] ?? r;
export const roleRank = (r: string) => ROLE_RANK[r as Role] ?? 0;
export const maxRoleRank = (roles: string[]) =>
  roles.reduce((m, r) => Math.max(m, roleRank(r)), 0);
