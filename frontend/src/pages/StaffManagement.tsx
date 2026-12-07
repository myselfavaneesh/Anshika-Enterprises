import { useStaffManagementController } from '../controllers/useStaffManagementController';
import { StaffManagementView } from '../views/staff/StaffManagementView';

export default function StaffManagement() {
  const controller = useStaffManagementController();
  return <StaffManagementView ctrl={controller} />;
}
