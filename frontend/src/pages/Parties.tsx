import { usePartiesController } from '../controllers/usePartiesController';
import { PartiesView } from '../views/parties/PartiesView';

export default function Parties() {
  const controller = usePartiesController();
  return <PartiesView ctrl={controller} />;
}
