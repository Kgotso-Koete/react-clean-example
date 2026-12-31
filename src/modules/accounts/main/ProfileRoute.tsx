// The profile page as the app shows it (plan 3, Step 7): the page, handed
// its real use cases, each given the real adapter to the backend's profile
// routes. The module's main/ layer: the one place inside the module that
// knows every other layer, and puts them together, as clean-react's
// factories do (plan 3, finding 12). The module's declaration (./index.ts)
// loads this on the page's first visit.
import { profileApi } from '../infra/profileApi';
import ProfilePage from '../presentation/ProfilePage';
import { getMyProfile, updateMyProfile } from '../use-cases/myProfile';

export default function ProfileRoute() {
  return (
    <ProfilePage
      getProfile={() => getMyProfile(profileApi)}
      updateProfile={(before, form) =>
        updateMyProfile(profileApi, before, form)
      }
    />
  );
}
