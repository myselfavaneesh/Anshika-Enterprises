import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../../core/config/env';
import prisma, { withTransaction } from '../../core/database/prisma';
import { BadRequestError, ForbiddenError, UnauthorizedError } from '../../core/database/errors';
import { logger } from '../../core/logger/logger';
import { LoginInput } from './auth.validator';

export class AuthService {
  static async login(input: LoginInput, ipAddress: string, userAgent: string) {
    const { email, password } = input;
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      await prisma.loginHistory.create({
        data: { email, ipAddress, userAgent, status: 'FAILED', reason: 'Invalid email' },
      });
      throw new BadRequestError('Invalid email or password.');
    }

    if (!user.isActive) {
      await prisma.loginHistory.create({
        data: {
          userId: user.id,
          email,
          ipAddress,
          userAgent,
          status: 'FAILED',
          reason: 'Account deactivated',
        },
      });
      throw new ForbiddenError('Your account has been deactivated. Contact admin.');
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      await prisma.loginHistory.create({
        data: {
          userId: user.id,
          email,
          ipAddress,
          userAgent,
          status: 'FAILED',
          reason: 'Invalid password',
        },
      });
      throw new BadRequestError('Invalid email or password.');
    }

    const permissions = Array.isArray(user.permissions) ? user.permissions : [];
    const token = jwt.sign(
      {
        _id: user.id,
        role: user.role,
        permissions,
        isActive: user.isActive,
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    await withTransaction(async (tx) => {
      await tx.session.create({
        data: { userId: user.id, token, ipAddress, userAgent, expiresAt },
      });
      await tx.loginHistory.create({
        data: { userId: user.id, email, ipAddress, userAgent, status: 'SUCCESS' },
      });
    });

    logger.info(`User logged in: ${email} (role: ${user.role})`);

    return {
      token,
      user: {
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        permissions,
        phone: user.phone,
      },
    };
  }

  static async getActiveSessions(userId: string, currentToken?: string) {
    const sessions = await prisma.session.findMany({
      where: {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
        expiresAt: true,
        token: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return sessions.map((s) => ({
      id: s.id,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      lastActive: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.token === currentToken,
    }));
  }

  static async logout(token?: string) {
    if (token) {
      await prisma.session.updateMany({
        where: { token },
        data: { isActive: false },
      });
    }
  }

  static async logoutAllOther(userId: string, currentToken?: string) {
    if (!currentToken) {
      throw new UnauthorizedError('No token found');
    }
    await prisma.session.updateMany({
      where: {
        userId,
        token: { not: currentToken },
        isActive: true,
      },
      data: { isActive: false },
    });
  }

  static async getLoginHistory(userId: string) {
    return prisma.loginHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }

  static async seedAdmin() {
    const adminExists = await prisma.user.findFirst({ where: { role: 'admin' } });
    if (adminExists) {
      throw new BadRequestError('Admin already exists');
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    await prisma.user.create({
      data: {
        name: 'Admin User',
        email: 'admin@example.com',
        password: hashedPassword,
        role: 'admin',
        permissions: [],
        isActive: true,
      },
    });

    logger.info('Admin user seeded via endpoint');
  }
}
