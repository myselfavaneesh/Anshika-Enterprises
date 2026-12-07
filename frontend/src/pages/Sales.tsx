import { useSalesController } from '../controllers/useSalesController';
import { SalesView } from '../views/sales/SalesView';

export default function Sales() {
  const controller = useSalesController();
  return <SalesView {...controller} />;
}
