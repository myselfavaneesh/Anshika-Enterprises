import { useParams } from 'react-router-dom';
import { useSaleFormController } from '../controllers/useSaleFormController';
import { SaleFormView } from '../views/sales/SaleFormView';

export default function EditSale() {
  const { id } = useParams<{ id: string }>();
  const controller = useSaleFormController({ mode: 'edit', saleId: id });
  return <SaleFormView ctrl={controller} />;
}
