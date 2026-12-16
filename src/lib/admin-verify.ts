import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

/**
 * Re-check the signed-in admin's password before sensitive actions
 * (refunds, suspensions, deletions) that carry real money or account impact.
 */
export async function verifyAdminPassword(adminId: string, adminPassword?: string) {
  if (!adminPassword) {
    return { ok: false as const, error: 'Admin password is required.' };
  }
  const admin = await prisma.user.findUnique({
    where: { id: adminId },
    select: { passwordHash: true },
  });
  if (!admin?.passwordHash) {
    return { ok: false as const, error: 'Could not verify admin account.' };
  }
  const valid = await bcrypt.compare(adminPassword, admin.passwordHash);
  if (!valid) {
    return { ok: false as const, error: 'Incorrect admin password.' };
  }
  return { ok: true as const };
}
