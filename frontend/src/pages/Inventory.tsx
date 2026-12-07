import { useInventoryController } from '../controllers/useInventoryController';
import { InventoryView } from '../views/inventory/InventoryView';

export default function Inventory() {
  const controller = useInventoryController();
  return <InventoryView ctrl={controller} />;
}
