// The password page as the app shows it (plan 4, Step 7): the page, handed
// its real use case over the real adapter, and what follows a change: the
// backend has ended every session, so the shell forgets the person, and they
// land on the login page, told why (`changed=1`, LogInRoute).
import { forgetCurrentUser } from '@shared/auth/currentUser';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { accountApi } from '../infra/accountApi';
import PasswordPage from '../presentation/PasswordPage';
import { changePassword } from '../use-cases/changePassword';

export default function PasswordRoute() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return (
    <PasswordPage
      changePassword={(form) => changePassword(accountApi, form)}
      onChanged={() => {
        forgetCurrentUser(queryClient);
        navigate('/login?changed=1', { replace: true });
      }}
    />
  );
}
