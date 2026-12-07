import { Check, ChevronDown, ChevronUp, Loader2, Pencil, Shield, UserPlus, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  PERMISSION_MODULES,
  type StaffManagementController,
} from '../../controllers/useStaffManagementController';
import { getRoleBadgeStyle } from './staffRoleStyles';

export function StaffFormModal({ ctrl }: { ctrl: StaffManagementController }) {
  if (!ctrl.showModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-8 sm:pt-16 px-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={() => ctrl.setShowModal(false)}
      />
      <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex-shrink-0">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {ctrl.editingStaff ? (
              <>
                <Pencil className="h-5 w-5 text-primary" />
                Edit Staff
              </>
            ) : (
              <>
                <UserPlus className="h-5 w-5 text-primary" />
                Add New Staff
              </>
            )}
          </h2>
          <button
            onClick={() => ctrl.setShowModal(false)}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
                value={ctrl.formName}
                onChange={(e) => ctrl.setFormName(e.target.value)}
                placeholder="Enter name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email *
              </label>
              <input
                type="email"
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
                value={ctrl.formEmail}
                onChange={(e) => ctrl.setFormEmail(e.target.value)}
                placeholder="email@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {ctrl.editingStaff ? 'New Password (leave empty to keep)' : 'Password *'}
              </label>
              <input
                type="password"
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
                value={ctrl.formPassword}
                onChange={(e) => ctrl.setFormPassword(e.target.value)}
                placeholder={ctrl.editingStaff ? '••••••' : 'Min 6 characters'}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Phone
              </label>
              <input
                type="tel"
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-sm"
                value={ctrl.formPhone}
                onChange={(e) => ctrl.setFormPhone(e.target.value)}
                placeholder="Phone number"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Role
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(['admin', 'manager', 'staff'] as const).map((role) => {
                const badge = getRoleBadgeStyle(role);
                const RoleIcon = badge.icon;
                const selected = ctrl.formRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => ctrl.handleRoleChange(role)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                      selected
                        ? `${badge.bg} ${badge.border} ring-2 ring-primary/30`
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <RoleIcon className={`h-6 w-6 ${selected ? badge.text : 'text-slate-400'}`} />
                    <span className={`text-sm font-semibold ${selected ? badge.text : 'text-slate-600'}`}>
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {role === 'admin'
                        ? 'Full Access'
                        : role === 'manager'
                        ? 'Elevated Access'
                        : 'Limited Access'}
                    </span>
                  </button>
                );
              })}
            </div>
            {ctrl.formRole === 'admin' && (
              <p className="mt-2 text-xs text-amber-600 flex items-center gap-1">
                <Shield className="h-3 w-3" />
                Admin has full access to everything — permissions below don't apply.
              </p>
            )}
          </div>

          {ctrl.formRole !== 'admin' && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Permissions ({ctrl.formPermissions.length} selected)
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={ctrl.selectAllPermissions}
                    className="text-xs text-indigo-600 hover:underline font-medium"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={ctrl.clearAllPermissions}
                    className="text-xs text-slate-500 hover:underline font-medium"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {PERMISSION_MODULES.map((mod) => {
                  const moduleKeys = mod.permissions.map((p) => p.key);
                  const selectedCount = moduleKeys.filter((k) =>
                    ctrl.formPermissions.includes(k)
                  ).length;
                  const allSelected = selectedCount === moduleKeys.length;
                  const someSelected = selectedCount > 0 && !allSelected;
                  const isExpanded = ctrl.expandedModules.includes(mod.module);

                  return (
                    <div
                      key={mod.module}
                      className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden"
                    >
                      <div
                        className={`flex items-center justify-between px-3 py-2.5 cursor-pointer ${
                          allSelected
                            ? 'bg-primary/5 dark:bg-primary/10'
                            : 'bg-slate-50 dark:bg-slate-800/50'
                        }`}
                        onClick={() => ctrl.toggleExpandModule(mod.module)}
                      >
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              ctrl.toggleModuleAll(mod.permissions);
                            }}
                            className={`w-5 h-5 rounded flex items-center justify-center border ${
                              allSelected
                                ? 'bg-primary border-primary text-white'
                                : someSelected
                                ? 'bg-primary/30 border-primary/50 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {(allSelected || someSelected) && <Check className="h-3 w-3" />}
                          </button>
                          <span className="text-sm font-medium">{mod.module}</span>
                          <span className="text-[10px] text-slate-400 px-1.5 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-full">
                            {selectedCount}/{moduleKeys.length}
                          </span>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-400" />
                        )}
                      </div>

                      {isExpanded && (
                        <div className="px-3 py-2 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-slate-100 dark:border-slate-700">
                          {mod.permissions.map((perm) => {
                            const isSelected = ctrl.formPermissions.includes(perm.key);
                            return (
                              <button
                                key={perm.key}
                                type="button"
                                onClick={() => ctrl.togglePermission(perm.key)}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                                  isSelected
                                    ? 'bg-primary/10 text-primary border-primary/30'
                                    : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                <span>{perm.icon}</span>
                                {perm.label}
                                {isSelected && <Check className="h-3 w-3 ml-auto" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-700 flex-shrink-0">
          <Button variant="outline" onClick={() => ctrl.setShowModal(false)}>
            Cancel
          </Button>
          <Button onClick={ctrl.handleSave} disabled={ctrl.formSaving}>
            {ctrl.formSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : ctrl.editingStaff ? (
              'Update Staff'
            ) : (
              'Add Staff'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
