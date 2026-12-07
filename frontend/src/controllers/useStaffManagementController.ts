import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { extractApiError } from '../core/api/client';
import { getEntityId } from '../core/utils/formatters';
import { StaffModel, type StaffMetadata } from '../models';
import type { User as StaffUser } from '../models/types';

export const PERMISSION_MODULES = [
  {
    module: 'Dashboard',
    permissions: [{ key: 'dashboard:view', label: 'View Dashboard', icon: '📊' }],
  },
  {
    module: 'Products',
    permissions: [
      { key: 'products:view', label: 'View', icon: '👁️' },
      { key: 'products:create', label: 'Create', icon: '➕' },
      { key: 'products:edit', label: 'Edit', icon: '✏️' },
      { key: 'products:delete', label: 'Delete', icon: '🗑️' },
    ],
  },
  {
    module: 'Categories',
    permissions: [
      { key: 'categories:view', label: 'View', icon: '👁️' },
      { key: 'categories:create', label: 'Create', icon: '➕' },
      { key: 'categories:edit', label: 'Edit', icon: '✏️' },
      { key: 'categories:delete', label: 'Delete', icon: '🗑️' },
    ],
  },
  {
    module: 'Inventory',
    permissions: [
      { key: 'inventory:view', label: 'View', icon: '👁️' },
      { key: 'inventory:edit', label: 'Manage', icon: '✏️' },
    ],
  },
  {
    module: 'Sales',
    permissions: [
      { key: 'sales:view', label: 'View', icon: '👁️' },
      { key: 'sales:create', label: 'Create', icon: '➕' },
      { key: 'sales:edit', label: 'Edit', icon: '✏️' },
      { key: 'sales:delete', label: 'Delete', icon: '🗑️' },
    ],
  },
  {
    module: 'Purchases',
    permissions: [
      { key: 'purchases:view', label: 'View', icon: '👁️' },
      { key: 'purchases:create', label: 'Create', icon: '➕' },
      { key: 'purchases:edit', label: 'Edit', icon: '✏️' },
      { key: 'purchases:delete', label: 'Delete', icon: '🗑️' },
    ],
  },
  {
    module: 'Quotations',
    permissions: [
      { key: 'quotations:view', label: 'View', icon: '👁️' },
      { key: 'quotations:create', label: 'Create', icon: '➕' },
      { key: 'quotations:edit', label: 'Edit', icon: '✏️' },
      { key: 'quotations:delete', label: 'Delete', icon: '🗑️' },
    ],
  },
  {
    module: 'Khata Book (Parties)',
    permissions: [
      { key: 'parties:view', label: 'View', icon: '👁️' },
      { key: 'parties:create', label: 'Create', icon: '➕' },
      { key: 'parties:edit', label: 'Edit', icon: '✏️' },
      { key: 'parties:delete', label: 'Delete', icon: '🗑️' },
    ],
  },
  {
    module: 'Payments',
    permissions: [
      { key: 'payments:view', label: 'View', icon: '👁️' },
      { key: 'payments:create', label: 'Create/Edit', icon: '➕' },
    ],
  },
  {
    module: 'Staff Management',
    permissions: [
      { key: 'staff:view', label: 'View', icon: '👁️' },
      { key: 'staff:create', label: 'Create', icon: '➕' },
      { key: 'staff:edit', label: 'Edit', icon: '✏️' },
      { key: 'staff:delete', label: 'Delete', icon: '🗑️' },
    ],
  },
  {
    module: 'Expenses',
    permissions: [
      { key: 'expenses:view', label: 'View', icon: '👁️' },
      { key: 'expenses:create', label: 'Create', icon: '➕' },
      { key: 'expenses:edit', label: 'Edit', icon: '✏️' },
      { key: 'expenses:delete', label: 'Delete', icon: '🗑️' },
    ],
  },
  {
    module: 'Reports',
    permissions: [{ key: 'reports:view', label: 'View Reports', icon: '📈' }],
  },
] as const;

export function useStaffManagementController() {
  usePageTitle('Staff Management');
  const { user: currentUser } = useAuth();

  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [permMeta, setPermMeta] = useState<StaffMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffUser | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formRole, setFormRole] = useState('staff');
  const [formPermissions, setFormPermissions] = useState<string[]>([]);
  const [formSaving, setFormSaving] = useState(false);
  const [expandedModules, setExpandedModules] = useState<string[]>([]);

  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      const res = await StaffModel.list();
      setStaffList(res);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load staff'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
    StaffModel.getMetadata().then(setPermMeta).catch(() => {});
  }, [fetchStaff]);

  const openAddModal = () => {
    setEditingStaff(null);
    setFormName('');
    setFormEmail('');
    setFormPassword('');
    setFormPhone('');
    setFormRole('staff');
    setFormPermissions(permMeta?.rolePresets?.staff || []);
    setExpandedModules([]);
    setShowModal(true);
  };

  const openEditModal = (staff: StaffUser) => {
    setEditingStaff(staff);
    setFormName(staff.name);
    setFormEmail(staff.email);
    setFormPassword('');
    setFormPhone(staff.phone || '');
    setFormRole(staff.role);
    setFormPermissions(Array.isArray(staff.permissions) ? [...staff.permissions] : []);
    setExpandedModules([]);
    setShowModal(true);
  };

  const handleRoleChange = (role: string) => {
    setFormRole(role);
    if (permMeta?.rolePresets?.[role]) {
      setFormPermissions([...permMeta.rolePresets[role]]);
    }
  };

  const togglePermission = (key: string) => {
    setFormPermissions((prev) =>
      prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key]
    );
  };

  const toggleModuleAll = (modulePerms: readonly { key: string }[]) => {
    const keys = modulePerms.map((p) => p.key);
    const allSelected = keys.every((k) => formPermissions.includes(k));
    if (allSelected) {
      setFormPermissions((prev) => prev.filter((p) => !keys.includes(p)));
    } else {
      setFormPermissions((prev) => [...new Set([...prev, ...keys])]);
    }
  };

  const toggleExpandModule = (moduleName: string) => {
    setExpandedModules((prev) =>
      prev.includes(moduleName) ? prev.filter((m) => m !== moduleName) : [...prev, moduleName]
    );
  };

  const selectAllPermissions = () => {
    const allKeys = PERMISSION_MODULES.flatMap((m) => m.permissions.map((p) => p.key));
    setFormPermissions([...allKeys]);
  };

  const clearAllPermissions = () => {
    setFormPermissions([]);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formEmail.trim()) {
      toast.error('Name and email are required');
      return;
    }
    if (!editingStaff && !formPassword.trim()) {
      toast.error('Password is required for new staff');
      return;
    }
    if (formPassword && formPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setFormSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: formName.trim(),
        email: formEmail.trim().toLowerCase(),
        role: formRole,
        permissions: formPermissions,
        phone: formPhone.trim() || null,
      };
      if (formPassword) payload.password = formPassword;

      if (editingStaff) {
        await StaffModel.update(getEntityId(editingStaff), payload);
        toast.success('Staff updated successfully');
      } else {
        payload.password = formPassword;
        await StaffModel.create(payload);
        toast.success('Staff added successfully');
      }
      setShowModal(false);
      await fetchStaff();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save staff'));
    } finally {
      setFormSaving(false);
    }
  };

  const handleToggleActive = async (staff: StaffUser) => {
    try {
      await StaffModel.toggleActive(getEntityId(staff));
      toast.success(`${staff.name} ${staff.isActive ? 'deactivated' : 'activated'}`);
      await fetchStaff();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to toggle status'));
    }
  };

  const handleDelete = async (staffId: string) => {
    try {
      await StaffModel.remove(staffId);
      toast.success('Staff deleted successfully');
      setDeleteConfirm(null);
      await fetchStaff();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete staff'));
    }
  };

  const filteredStaff = useMemo(() => {
    const q = search.toLowerCase();
    return staffList.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.role.toLowerCase().includes(q)
    );
  }, [staffList, search]);

  return {
    currentUser,
    filteredStaff,
    loading,
    search,
    setSearch,
    showModal,
    setShowModal,
    editingStaff,
    deleteConfirm,
    setDeleteConfirm,
    formName,
    setFormName,
    formEmail,
    setFormEmail,
    formPassword,
    setFormPassword,
    formPhone,
    setFormPhone,
    formRole,
    formPermissions,
    formSaving,
    expandedModules,
    openAddModal,
    openEditModal,
    handleRoleChange,
    togglePermission,
    toggleModuleAll,
    toggleExpandModule,
    selectAllPermissions,
    clearAllPermissions,
    handleSave,
    handleToggleActive,
    handleDelete,
  };
}

export type StaffManagementController = ReturnType<typeof useStaffManagementController>;
