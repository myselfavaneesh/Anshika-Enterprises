import { usePrintInvoiceController } from '../controllers/usePrintInvoiceController';
import { PrintInvoiceView } from '../views/sales/PrintInvoiceView';

export default function PrintInvoice() {
  const controller = usePrintInvoiceController();
  return <PrintInvoiceView {...controller} />;
}
