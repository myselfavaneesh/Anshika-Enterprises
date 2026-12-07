import { useCategoriesController } from '../controllers/useCategoriesController';
import { CategoriesView } from '../views/catalog/CategoriesView';

export default function Categories() {
  const controller = useCategoriesController();
  return <CategoriesView {...controller} />;
}
