import { useDashboardController } from '../controllers/useDashboardController';
import { DashboardView } from '../views/dashboard/DashboardView';

export default function Dashboard() {
  const controller = useDashboardController();
  return <DashboardView {...controller} />;
}
