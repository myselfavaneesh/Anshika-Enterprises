import { useQuotationFormController } from '../controllers/useQuotationFormController';
import { QuotationFormView } from '../views/quotations/QuotationFormView';

export default function NewQuotation() {
  const controller = useQuotationFormController({ mode: 'create' });
  return <QuotationFormView ctrl={controller} />;
}
