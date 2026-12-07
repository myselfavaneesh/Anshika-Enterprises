import { useProfileSettingsController } from '../controllers/useProfileSettingsController';
import { ProfileSettingsView } from '../views/settings/ProfileSettingsView';

export default function ProfileSettings() {
  const controller = useProfileSettingsController();
  return <ProfileSettingsView {...controller} />;
}
