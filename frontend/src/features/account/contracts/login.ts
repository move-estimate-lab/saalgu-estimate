// The host's authentication client owns credentials, redirects and server sessions.
export interface AccountContact {
  name?: string;
  phone?: string;
}
export interface SavedAddress {
  address: string;
  detail?: string;
  label?: string;
}
export interface AccountProfile extends AccountContact {
  addresses?: readonly SavedAddress[];
}
export type AccountLogin = (signal: AbortSignal) => Promise<AccountProfile | null>;
export interface AccountSessionClient<Session> {
  readSession(signal: AbortSignal): Promise<Session | null>;
  authorize(signal: AbortSignal): Promise<'completed' | 'cancelled'>;
  contactFromSession(session: Session): AccountProfile;
}

export interface AccountLogoutClient {
  endSession(): Promise<void>;
}
