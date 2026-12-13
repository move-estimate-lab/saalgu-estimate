import { Button, type ButtonVariant } from '../../../shared/ui/Button';
import { DockAction } from '../../../shared/ui/DockAction';

const face = (
  <svg viewBox="0 0 52 54" aria-hidden="true">
    <path d="M25 14Q28 0 45 3Q43 15 25 14" fill="#498363" />
    <path d="M25 15Q25 8 20 5" stroke="#75472d" strokeWidth="3" fill="none" />
    <path d="M26 14C-2 3 -8 49 23 51C56 55 59 6 26 14" fill="#ff9962" />
    <g fill="#472b24">
      <circle cx="17" cy="30" r="2" />
      <circle cx="34" cy="30" r="2" />
    </g>
    <path d="M21 35Q26 41 30 35" fill="none" stroke="#472b24" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const dockCommands = new Set([
  'next',
  'confirm',
  'contactSection',
  'deferDate',
  'continueTrip',
  'continueStorage',
  'returnToCall',
  'saveStaffQuote',
  'continueVanAddress',
]);

const btn = (id: string, t: React.ReactNode, c: string, variant: ButtonVariant) => {
  const button = <Button type="button" data-act={id} className={c} variant={variant}>{t}</Button>;
  return dockCommands.has(id) ? <DockAction command={id}>{button}</DockAction> : button;
};

const link = (id, t, tone: 'muted' | 'accent' = 'muted') =>
  btn(id, t, tone === 'accent' ? 'link action-text-accent' : 'link action-text', tone === 'accent' ? "link" : "text");

export { face, btn, link };
