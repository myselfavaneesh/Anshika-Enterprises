import { useCustomersController } from '../controllers/useCustomersController';
import { CustomersView } from '../views/parties/CustomersView';

export default function Customers() {
  const controller = useCustomersController();
  return <CustomersView ctrl={controller} />;
}
