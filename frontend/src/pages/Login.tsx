import { useLoginController } from '../controllers/useLoginController';
import { LoginView } from '../views/auth/LoginView';

export default function Login() {
  const controller = useLoginController();
  return <LoginView {...controller} />;
}
