import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env';
import prisma from '../database/prisma';

export interface AuthUserPayload {
  _id: string;
  role: string;
  permissions?: string[];
  isActive?: boolean;
  tenantId?: string;
}

export interface AuthRequest extends Request {
  user?: AuthUserPayload | any;
  token?: string;
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  let token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token && req.query.token) {
    token = req.query.token as string;
  }

  if (!token) {
    res.status(401).json({ error: 'Access denied. No token provided.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthUserPayload;

    const session = await prisma.session.findUnique({
      where: { token },
      select: { id: true, isActive: true, expiresAt: true },
    });

    if (!session || !session.isActive || (session.expiresAt && session.expiresAt < new Date())) {
      if (session && session.isActive && session.expiresAt && session.expiresAt < new Date()) {
        await prisma.session.updateMany({
          where: { id: session.id, isActive: true },
          data: { isActive: false },
        });
      }
      res.status(401).json({ error: 'Session expired or invalid. Please login again.' });
      return;
    }

    req.user = decoded;
    req.token = token;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token.' });
  }
};

export const isAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Access denied. Admin privileges required.' });
    return;
  }
  next();
};

export const checkActive = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user && req.user.isActive === false) {
    res.status(403).json({ error: 'Your account has been deactivated. Contact admin.' });
    return;
  }
  next();
};

export const requirePermission = (...permissions: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }

    if (req.user.role === 'admin') {
      next();
      return;
    }

    const userPermissions: string[] = req.user.permissions || [];
    const hasPermission = permissions.some((p) => userPermissions.includes(p));

    if (!hasPermission) {
      res.status(403).json({
        error: 'Permission denied.',
        required: permissions,
      });
      return;
    }
    next();
  };
};

export const forbidRole = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    if (roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Access denied. Staff members cannot view profit and cost valuation reports.' });
      return;
    }
    next();
  };
};
