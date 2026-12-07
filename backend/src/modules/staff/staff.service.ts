import bcrypt from 'bcrypt';
import prisma, { withTransaction } from '../../core/database/prisma';
import { BadRequestError, NotFoundError } from '../../core/database/errors';
import { logger } from '../../core/logger/logger';
import { ALL_PERMISSIONS } from './staff.constants';
import { CreateStaffInput, UpdateStaffInput } from './staff.validator';

const SAFE_STAFF_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  permissions: true,
  isActive: true,
  phone: true,
  createdBy: true,
  createdAt: true,
  updatedAt: true,
} as const;

function assertValidPermissions(permissions: string[]): void {
  const allowed = new Set<string>(ALL_PERMISSIONS);
  const invalid = permissions.filter((p) => !allowed.has(p));
  if (invalid.length > 0) {
    throw new BadRequestError(`Invalid permissions: ${invalid.join(', ')}`);
  }
}

export class StaffService {
  static async listStaff() {
    return prisma.user.findMany({
      select: SAFE_STAFF_SELECT,
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getStaffById(staffId: string) {
    const staff = await prisma.user.findUnique({
      where: { id: staffId },
      select: SAFE_STAFF_SELECT,
    });
    if (!staff) {
      throw new NotFoundError('Staff member not found');
    }
    return staff;
  }

  static async createStaff(data: CreateStaffInput, actorId?: string) {
    assertValidPermissions(data.permissions);

    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
      select: { id: true },
    });
    if (existingUser) {
      throw new BadRequestError('A user with this email already exists');
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(data.password, salt);

    const staff = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
        role: data.role,
        permissions: data.permissions,
        phone: data.phone || null,
        isActive: true,
        createdBy: actorId || null,
      },
      select: SAFE_STAFF_SELECT,
    });

    logger.info(`Staff created: ${data.email} (role: ${data.role}) by ${actorId}`);
    return staff;
  }

  static async updateStaff(staffId: string, data: UpdateStaffInput, actorId?: string) {
    if (staffId === actorId && (data.role || data.permissions)) {
      throw new BadRequestError('You cannot change your own role or permissions');
    }

    const existing = await prisma.user.findUnique({ where: { id: staffId } });
    if (!existing) {
      throw new NotFoundError('Staff member not found');
    }

    if (data.email && data.email !== existing.email) {
      const emailTaken = await prisma.user.findUnique({
        where: { email: data.email },
        select: { id: true },
      });
      if (emailTaken) {
        throw new BadRequestError('A user with this email already exists');
      }
    }

    if (data.permissions) {
      assertValidPermissions(data.permissions);
    }

    const updateData: Record<string, any> = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.permissions !== undefined) updateData.permissions = data.permissions;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    if (data.password) {
      const salt = await bcrypt.genSalt(12);
      updateData.password = await bcrypt.hash(data.password, salt);
    }

    const updated = await withTransaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: staffId },
        data: updateData,
        select: SAFE_STAFF_SELECT,
      });

      // Security: immediately revoke active sessions if account was deactivated or password changed
      if (data.isActive === false || data.password) {
        await tx.session.updateMany({
          where: { userId: staffId, isActive: true },
          data: { isActive: false },
        });
      }

      return user;
    });

    logger.info(`Staff updated: ${updated.email} by ${actorId}`);
    return updated;
  }

  static async deleteStaff(staffId: string, actorId?: string) {
    if (staffId === actorId) {
      throw new BadRequestError('You cannot delete your own account');
    }

    const existing = await prisma.user.findUnique({
      where: { id: staffId },
      select: { id: true, email: true },
    });
    if (!existing) {
      throw new NotFoundError('Staff member not found');
    }

    await prisma.user.delete({ where: { id: staffId } });
    logger.info(`Staff deleted: ${existing.email} by ${actorId}`);
  }

  static async toggleStaffActive(staffId: string, actorId?: string) {
    if (staffId === actorId) {
      throw new BadRequestError('You cannot deactivate your own account');
    }

    const existing = await prisma.user.findUnique({
      where: { id: staffId },
      select: { id: true, isActive: true },
    });
    if (!existing) {
      throw new NotFoundError('Staff member not found');
    }

    const nextActive = !existing.isActive;

    const updated = await withTransaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: staffId },
        data: { isActive: nextActive },
        select: { id: true, name: true, email: true, role: true, isActive: true },
      });

      if (!nextActive) {
        await tx.session.updateMany({
          where: { userId: staffId, isActive: true },
          data: { isActive: false },
        });
      }

      return user;
    });

    logger.info(`Staff ${updated.isActive ? 'activated' : 'deactivated'}: ${updated.email} by ${actorId}`);
    return updated;
  }
}
