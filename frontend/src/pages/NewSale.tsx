import { useSaleFormController } from '../controllers/useSaleFormController';
import { SaleFormView } from '../views/sales/SaleFormView';

export default function NewSale() {
  const controller = useSaleFormController({ mode: 'create' });
  return <SaleFormView ctrl={controller} />;
}
