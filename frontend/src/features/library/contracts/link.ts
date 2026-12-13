export interface LinkOwner {
  token: string;
  revoke: string;
}
export interface IssuedLink extends LinkOwner {
  pin: string;
  expires: number;
}
