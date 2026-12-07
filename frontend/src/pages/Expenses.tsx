import { useExpensesController } from '../controllers/useExpensesController';
import { ExpensesView } from '../views/expenses/ExpensesView';

export default function Expenses() {
  const controller = useExpensesController();
  return <ExpensesView {...controller} />;
}
