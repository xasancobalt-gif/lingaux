export const STAFF_ROLES = ["super_admin", "admin", "moderator", "coach", "user"] as const;
export type StaffRole = typeof STAFF_ROLES[number];

const BOOTSTRAP_SUPER_ADMIN_EMAILS = [
  "xasancobalt@gmail.com",
].map(e => e.toLowerCase());

export function getBootstrapSuperAdminEmails(): string[] {
  const env = process.env.SUPER_ADMIN_EMAILS
    ?.split(",")
    .map(s => s.trim().toLowerCase())
    .filter(Boolean) || [];
  return Array.from(new Set([...BOOTSTRAP_SUPER_ADMIN_EMAILS, ...env]));
}

export function isBootstrapSuperAdmin(email?: string | null) {
  if (!email) return false;
  return getBootstrapSuperAdminEmails().includes(email.toLowerCase());
}

export function isStaffRole(role?: string | null): role is StaffRole {
  return !!role && STAFF_ROLES.includes(role as StaffRole) && role !== "user";
}

export function canAccessAdmin(role?: string | null) {
  return role === "super_admin" || role === "admin" || role === "moderator";
}

export function canManageUsers(role?: string | null) {
  return role === "super_admin" || role === "admin";
}

export function canManageRoles(role?: string | null) {
  return role === "super_admin";
}

export function canModerate(role?: string | null) {
  return role === "super_admin" || role === "admin" || role === "moderator";
}

export function isAdmin(email?: string | null) {
  // Compatibility helper: only bootstrap owner bypasses DB role lookup.
  return isBootstrapSuperAdmin(email);
}


export function getAdminEmails(): string[] {
  const env = process.env.ADMIN_EMAILS
    ?.split(",")
    .map(s => s.trim().toLowerCase())
    .filter(Boolean) || [];
  return Array.from(new Set([...getBootstrapSuperAdminEmails(), ...env]));
}
