import type { PostalSelection } from '../../../entities/address/model/address-answer';

export type { PostalSelection };

interface PostalMessage {
  address?: unknown;
  manual?: unknown;
  site?: { id?: unknown; name?: unknown; multi?: unknown; source?: unknown };
}

export function postalSelection(message?: PostalMessage | null): PostalSelection | undefined {
  if (typeof message?.address !== 'string' || !message.address.trim()) return;
  const source = message.site?.source;
  const directory = source === 'public-directory' || source === 'civic';
  return {
    address: message.address.trim(),
    verified: !directory && message.manual !== true,
    site: {
      id: String(message.site?.id || ''),
      name: String(message.site?.name || ''),
      multi: Boolean(message.site?.multi),
      ...(directory && { source }),
    },
  };
}
