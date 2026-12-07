import { useBusinessProfileController } from '../controllers/useBusinessProfileController';
import { BusinessProfileSettingsView } from '../views/settings/BusinessProfileSettingsView';

export default function BusinessProfileSettings() {
  const controller = useBusinessProfileController();
  return <BusinessProfileSettingsView ctrl={controller} />;
}
