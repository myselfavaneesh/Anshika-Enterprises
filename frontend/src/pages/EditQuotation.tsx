import { useParams } from 'react-router-dom';
import { useQuotationFormController } from '../controllers/useQuotationFormController';
import { QuotationFormView } from '../views/quotations/QuotationFormView';

export default function EditQuotation() {
  const { id } = useParams<{ id: string }>();
  const controller = useQuotationFormController({ mode: 'edit', quotationId: id });
  return <QuotationFormView ctrl={controller} />;
}
