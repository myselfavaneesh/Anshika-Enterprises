import {
  Ban,
  Edit2,
  Loader2,
  Mail,
  Phone,
  Search,
  Shield,
  ToggleLeft,
  ToggleRight,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { getEntityId } from '../../core/utils/formatters';
import type { StaffManagementController } from '../../controllers/useStaffManagementController';
import { getRoleBadgeStyle } from './staffRoleStyles';
import { StaffFormModal } from './StaffFormModal';

export function StaffManagementView({ ctrl }: { ctrl: StaffManagementController }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            Staff Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage staff accounts, roles and permissions
          </p>
        </div>
        <Button onClick={ctrl.openAddModal} className="flex items-center gap-2">
          <UserPlus className="h-4 w-4" />
          Add Staff
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name, email, or role..."
          className="w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          value={ctrl.search}
          onChange={(e) => ctrl.setSearch(e.target.value)}
        />
      </div>

      {ctrl.loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : ctrl.filteredStaff.length === 0 ? (
        <div className="text-center py-20">
          <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">
            {ctrl.search
              ? 'No staff found matching your search'
              : 'No staff members yet. Add your first one!'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {ctrl.filteredStaff.map((staff) => {
            const staffId = getEntityId(staff);
            const badge = getRoleBadgeStyle(staff.role);
            const RoleIcon = badge.icon;
            const isSelf = staffId === getEntityId(ctrl.currentUser);
            const permCount = Array.isArray(staff.permissions) ? staff.permissions.length : 0;

            return (
              <div
                key={staffId}
                className={`relative bg-white dark:bg-slate-800 border rounded-xl p-4 sm:p-5 transition-all hover:shadow-md ${
                  !staff.isActive
                    ? 'border-red-200 dark:border-red-900/50 opacity-70'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {!staff.isActive && (
                  <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 text-xs font-semibold rounded-full border border-red-200">
                    <Ban className="h-3 w-3" />
                    Inactive
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-full flex items-center justify-center text-lg font-bold ${badge.bg} ${badge.text} border ${badge.border} flex-shrink-0`}
                    >
                      {staff.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-slate-900 dark:text-white truncate">
                          {staff.name}
                        </h3>
                        {isSelf && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                            You
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <Mail className="h-3 w-3" />
                          {staff.email}
                        </span>
                        {staff.phone && (
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <Phone className="h-3 w-3" />
                            {staff.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.bg} ${badge.text} ${badge.border}`}
                    >
                      <RoleIcon className="h-3 w-3" />
                      {staff.role.charAt(0).toUpperCase() + staff.role.slice(1)}
                    </span>
                    <span className="text-xs text-slate-400">
                      {staff.role === 'admin' ? 'Full Access' : `${permCount} permissions`}
                    </span>
                  </div>

                  {!isSelf && (
                    <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                      <button
                        onClick={() => ctrl.openEditModal(staff)}
                        className="p-2 text-slate-500 hover:text-primary hover:bg-primary/5 rounded-lg"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => ctrl.handleToggleActive(staff)}
                        className={`p-2 rounded-lg ${
                          staff.isActive ? 'text-emerald-600' : 'text-red-500'
                        }`}
                        title={staff.isActive ? 'Deactivate' : 'Activate'}
                      >
                        {staff.isActive ? (
                          <ToggleRight className="h-5 w-5" />
                        ) : (
                          <ToggleLeft className="h-5 w-5" />
                        )}
                      </button>
                      <button
                        onClick={() => ctrl.setDeleteConfirm(staffId)}
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {ctrl.deleteConfirm === staffId && (
                  <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 rounded-lg flex items-center justify-between gap-3">
                    <p className="text-sm text-red-700 dark:text-red-400">
                      Delete <strong>{staff.name}</strong>? This can't be undone.
                    </p>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button variant="outline" size="sm" onClick={() => ctrl.setDeleteConfirm(null)}>
                        Cancel
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => ctrl.handleDelete(staffId)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <StaffFormModal ctrl={ctrl} />
    </div>
  );
}
