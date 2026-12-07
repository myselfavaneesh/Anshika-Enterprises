import { usePurchaseOrdersController } from '../controllers/usePurchaseOrdersController';
import { PurchaseOrdersView } from '../views/purchases/PurchaseOrdersView';

export default function PurchaseOrders() {
  const controller = usePurchaseOrdersController();
  return <PurchaseOrdersView {...controller} />;
}
