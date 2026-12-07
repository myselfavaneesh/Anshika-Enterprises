import { useParams } from 'react-router-dom';
import { usePurchaseFormController } from '../controllers/usePurchaseFormController';
import { PurchaseFormView } from '../views/purchases/PurchaseFormView';

export default function EditPurchase() {
  const { id } = useParams<{ id: string }>();
  const controller = usePurchaseFormController({ mode: 'edit', purchaseId: id });
  return <PurchaseFormView ctrl={controller} />;
}
