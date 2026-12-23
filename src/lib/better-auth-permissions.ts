import { createAccessControl } from "better-auth/plugins/access";

export const betterAuthStatement = {
  organization: ["read", "update"],
  member: ["create", "read", "update", "delete"],
} as const;

export const betterAuthAccessControl = createAccessControl(betterAuthStatement);

export const betterAuthRoles = {
  super_admin: betterAuthAccessControl.newRole({
    organization: ["read", "update"],
    member: ["create", "read", "update", "delete"],
  }),
  hotel_owner: betterAuthAccessControl.newRole({
    organization: ["read", "update"],
    member: ["create", "read", "update", "delete"],
  }),
  general_manager: betterAuthAccessControl.newRole({
    organization: ["read"],
    member: ["read", "update"],
  }),
  receptionist: betterAuthAccessControl.newRole({
    organization: ["read"],
    member: ["read"],
  }),
  accountant: betterAuthAccessControl.newRole({
    organization: ["read"],
    member: ["read"],
  }),
  housekeeping: betterAuthAccessControl.newRole({
    organization: ["read"],
    member: ["read"],
  }),
  restaurant_staff: betterAuthAccessControl.newRole({
    organization: ["read"],
    member: ["read"],
  }),
  maintenance: betterAuthAccessControl.newRole({
    organization: ["read"],
    member: ["read"],
  }),
} as const;
