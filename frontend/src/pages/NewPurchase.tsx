import { usePurchaseFormController } from '../controllers/usePurchaseFormController';
import { PurchaseFormView } from '../views/purchases/PurchaseFormView';

export default function NewPurchase() {
  const controller = usePurchaseFormController({ mode: 'create' });
  return <PurchaseFormView ctrl={controller} />;
}
