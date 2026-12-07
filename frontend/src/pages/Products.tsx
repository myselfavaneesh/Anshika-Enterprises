import { useProductsController } from '../controllers/useProductsController';
import { ProductsView } from '../views/catalog/ProductsView';

export default function Products() {
  const controller = useProductsController();
  return <ProductsView {...controller} />;
}
