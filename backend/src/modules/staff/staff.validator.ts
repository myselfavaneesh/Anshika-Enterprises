import { z } from 'zod';

export const CreateStaffSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address').max(255),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  role: z.enum(['admin', 'manager', 'staff']),
  permissions: z.array(z.string()).default([]),
  phone: z.string().max(15).optional().nullable(),
});

export const UpdateStaffSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().max(255).optional(),
  password: z.string().min(6).max(128).optional(),
  role: z.enum(['admin', 'manager', 'staff']).optional(),
  permissions: z.array(z.string()).optional(),
  phone: z.string().max(15).optional().nullable(),
  isActive: z.boolean().optional(),
});

export type CreateStaffInput = z.infer<typeof CreateStaffSchema>;
export type UpdateStaffInput = z.infer<typeof UpdateStaffSchema>;
