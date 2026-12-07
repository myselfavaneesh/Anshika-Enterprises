import { useSerialLookupController } from '../controllers/useSerialLookupController';
import { SerialLookupView } from '../views/inventory/SerialLookupView';

export default function SerialLookup() {
  const controller = useSerialLookupController();
  return <SerialLookupView ctrl={controller} />;
}
