import type { AccountProfile, AccountLogin, AccountLogoutClient, AccountSessionClient } from '../contracts/login';
import { readAccountSession } from '../api/session';

function createLoginAccess<Session>(client: AccountSessionClient<Session>) {
  async function restore(signal: AbortSignal): Promise<AccountProfile | null> {
    signal.throwIfAborted();
    const session = await client.readSession(signal);
    signal.throwIfAborted();
    return session === null ? null : client.contactFromSession(session);
  }
  const login: AccountLogin = async (signal) => {
    signal.throwIfAborted();
    if ((await client.authorize(signal)) === 'cancelled') return null;
    const profile = await restore(signal);
    if (profile === null) throw Error('로그인 정보를 확인하지 못했어요.');
    return profile;
  };
  return { login, restore };
}
export function createAccountLogin<Session>(client: AccountSessionClient<Session>): AccountLogin {
  return createLoginAccess(client).login;
}

export function createAccountAccess<Session>(client: AccountSessionClient<Session> & AccountLogoutClient) {
  return { ...createLoginAccess(client), logout: () => client.endSession() };
}

// Supply the existing login SDK and its wire-to-contact mapper at the app boundary.
interface ServerAccountOptions {
  sessionPath: string;
  authorize: AccountSessionClient<unknown>['authorize'];
  contactFromSession: (body: unknown) => AccountProfile;
}
function serverSessionClient(options: ServerAccountOptions): AccountSessionClient<unknown> {
  return {
    authorize: options.authorize,
    readSession: (signal) => readAccountSession(options.sessionPath, signal),
    contactFromSession: options.contactFromSession,
  };
}

export function createServerAccountAccess(options: ServerAccountOptions & AccountLogoutClient) {
  return createAccountAccess({ ...serverSessionClient(options), endSession: () => options.endSession() });
}

export function createServerAccountLogin(options: ServerAccountOptions): AccountLogin {
  return createAccountLogin(serverSessionClient(options));
}
