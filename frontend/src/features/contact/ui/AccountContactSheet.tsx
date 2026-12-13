import { Button } from '../../../shared/ui/Button';
import type { AccountProfile, AccountLogin } from '../../account/contracts/login';
import { useAccountContact } from '../../account/hooks/useAccountContact';

interface LoginOption {
  login: AccountLogin;
  buttonLabel: string;
  description: string;
}
export function AccountContactSheet({
  account,
  onSignedIn,
}: {
  account: LoginOption;
  onSignedIn: (contact: AccountProfile) => void;
}) {
  const { status, signIn } = useAccountContact(account.login, onSignedIn);
  return (
    <div className="account-sign-in sg:grid sg:gap-4">
      <p className="sg:m-0 sg:leading-[1.55]">{account.description}</p>
      <Button
        variant="primary"
        type="button"
        className="go sg:w-full"
        disabled={status === 'loading'}
        onClick={signIn}
      >
        {status === 'loading' ? '로그인 확인 중…' : account.buttonLabel}
      </Button>
      {status === 'error' && <p role="alert" className="sg:m-0 sg:text-note sg:text-error">로그인에 실패했어요. 다시 시도해 주세요.</p>}
    </div>
  );
}
