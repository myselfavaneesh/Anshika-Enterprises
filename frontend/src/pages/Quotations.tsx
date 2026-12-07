import { useQuotationsController } from '../controllers/useQuotationsController';
import { QuotationsView } from '../views/quotations/QuotationsView';

export default function Quotations() {
  const controller = useQuotationsController();
  return <QuotationsView {...controller} />;
}
