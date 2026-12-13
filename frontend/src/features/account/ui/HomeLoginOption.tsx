import type { ReactNode } from 'react';
import { Button } from '../../../shared/ui/Button';
import { LoginAction } from './LoginAction';
import { useAccountProfile } from '../hooks/useAccountProfile';

export function HomeLoginOption({ children }: { children: ReactNode }) {
  const profile = useAccountProfile();

  return (
    <div className="start-account sg:mb-3 sg:mt-1 sg:flex sg:items-center sg:justify-between sg:gap-2 sg:text-note sg:text-muted sg:break-keep sg:[&>button:last-child]:shrink-0">
      {children}
      {profile ? (
        <Button
          variant="text"
          type="button"
          data-tool="accountLogout"
          className="account-action action-text"
        >
          로그아웃
        </Button>
      ) : (
        <LoginAction label="로그인" />
      )}
    </div>
  );
}
