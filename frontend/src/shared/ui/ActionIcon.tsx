const paths = {
  add: 'M12 5v14M5 12h14',
  phone: 'M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2C10 20 4 14 3 5a2 2 0 0 1 2-2Z',
  account: 'M19 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  signOut: 'M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18Zm0 4v5l3 2',
  pause: 'M8 5v14M16 5v14',
  guide: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20Zm4 6-2 6-6 2 2-6Z',
  receipt: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2ZM9 8h6m-6 4h6',
  compare: 'M3 7h17l-4-4M21 17H4l4 4',
  save: 'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
  share: 'M12 15V3m-4 4 4-4 4 4M5 10H4v10h16V10h-1',
  date: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2M8 17h2',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10M7.5 5l9 4v4',
  route:
    'M8 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm13 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM8 6h8a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h8',
  refresh: 'M20 5v5h-5M20 10a8 8 0 1 0-.65 5',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 5 6 6',
  next: 'm9 6 6 6-6 6',
  back: 'm15 6-6 6 6 6',
  close: 'm6 6 12 12M18 6 6 18',
  check: 'm4 12 5 5L20 6',
};
export type ActionIconName = keyof typeof paths;

export function ActionIcon({ name }: { name: ActionIconName }) {
  return (
    <svg
      className="cost-icon sg:size-5 sg:shrink-0"
      width="20" height="20"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
