import { localRead, localWrite } from '../../../shared/storage/device';
const linksKey = 'saalgu.links.1';

function owners() {
  return localRead(linksKey, []);
}

export function currentShareLinks() {
  return owners().filter((link) => link.expires > Date.now() / 1000);
}

export const linkOwners = {
  find(token) {
    return owners().find((link) => link.token === token);
  },
  remember(kind, { token, expires, revoke }) {
    return localWrite(linksKey, [{ token, expires, revoke, kind }, ...owners()]);
  },
  forget(token) {
    return localWrite(
      linksKey,
      owners().filter((link) => link.token !== token),
    );
  },
};
