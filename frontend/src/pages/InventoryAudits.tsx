import { useInventoryAuditsController } from '../controllers/useInventoryAuditsController';
import { InventoryAuditsView } from '../views/inventory/InventoryAuditsView';

export default function InventoryAudits() {
  const controller = useInventoryAuditsController();
  return <InventoryAuditsView {...controller} />;
}
