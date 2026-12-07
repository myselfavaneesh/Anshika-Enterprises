import { usePurchasesController } from '../controllers/usePurchasesController';
import { PurchasesView } from '../views/purchases/PurchasesView';

export default function Purchases() {
  const controller = usePurchasesController();
  return <PurchasesView {...controller} />;
}
