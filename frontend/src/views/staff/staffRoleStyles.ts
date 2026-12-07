import { Crown, ShieldCheck, User } from 'lucide-react';

export function getRoleBadgeStyle(role: string) {
  switch (role) {
    case 'admin':
      return {
        bg: 'bg-amber-100 dark:bg-amber-900/40',
        text: 'text-amber-800 dark:text-amber-300',
        border: 'border-amber-300 dark:border-amber-700',
        icon: Crown,
      };
    case 'manager':
      return {
        bg: 'bg-blue-100 dark:bg-blue-900/40',
        text: 'text-blue-800 dark:text-blue-300',
        border: 'border-blue-300 dark:border-blue-700',
        icon: ShieldCheck,
      };
    default:
      return {
        bg: 'bg-slate-100 dark:bg-slate-800',
        text: 'text-slate-700 dark:text-slate-300',
        border: 'border-slate-300 dark:border-slate-700',
        icon: User,
      };
  }
}
