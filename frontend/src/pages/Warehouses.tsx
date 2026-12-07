import { useWarehousesController } from '../controllers/useWarehousesController';
import { WarehousesView } from '../views/inventory/WarehousesView';

export default function Warehouses() {
  const controller = useWarehousesController();
  return <WarehousesView {...controller} />;
}
