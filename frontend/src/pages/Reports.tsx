import { useReportsController } from '../controllers/useReportsController';
import { ReportsView } from '../views/reports/ReportsView';

export default function Reports() {
  const controller = useReportsController();
  return <ReportsView {...controller} />;
}
