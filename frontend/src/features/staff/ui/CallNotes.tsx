import { CaseSidebarSection } from './CaseSidebarSection';
export function CallNotes({ notes }: { notes: [string, string][] }) {
  if (!notes.length) return null;
  return (
    <CaseSidebarSection className="case-note-card">
      <h3 className="sg:m-0 sg:text-[16px] sg:font-label sg:leading-snug">상담 메모</h3>
      {notes.map(([label, value]) => (
        <p key={label} className="sg:m-0 sg:whitespace-pre-line sg:wrap-anywhere">
          {label === '통화 메모' ? '' : label + ' · '}
          {value}
        </p>
      ))}
    </CaseSidebarSection>
  );
}
