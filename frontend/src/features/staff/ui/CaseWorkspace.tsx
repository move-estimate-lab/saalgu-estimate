import { CaseChecks } from './CaseChecks';
import { CaseSidebarSection } from './CaseSidebarSection';
import { CaseEstimateDocument } from './CaseEstimateDocument';
import { CaseEditButton } from './CaseEditButton';
import { CaseEditPanel } from './CaseEditPanel';
import { useCaseWorkspace } from '../hooks/useCaseWorkspace';
import { CaseSessionContext } from '../hooks/useCaseSession';
import type { CaseSession } from '../model/case-edits';
import type { RouteMaps } from '../../address/contracts/maps';
import { CaseControls, CaseManagement } from './CaseControls';
import { CaseEstimateToolbar } from './CaseEstimateToolbar';
import { CallNotes } from './CallNotes';

export function CaseWorkspace({ session, maps }: { session: CaseSession; maps: RouteMaps }) {
  const { header: record, estimate } = session;
  const { panel, checklist, card, notes } = useCaseWorkspace(session);
  return (
    <CaseSessionContext.Provider value={session}>
      <div className="case-workspace sg:grid sg:items-start sg:gap-4 sg:min-[800px]:grid-cols-[clamp(15.75rem,27vw,19.5rem)_minmax(0,1fr)] sg:min-[800px]:gap-6">
        <aside
          className="case-sidebar sg:contents sg:min-w-0 sg:min-[800px]:sticky sg:min-[800px]:top-3 sg:min-[800px]:grid sg:min-[800px]:content-start sg:min-[800px]:gap-5 sg:min-[800px]:max-h-[calc(100dvh-24px)] sg:min-[800px]:overflow-auto sg:min-[800px]:[scrollbar-width:thin] sg:min-[800px]:rounded-2xl sg:min-[800px]:border sg:min-[800px]:border-divider sg:min-[800px]:bg-surface sg:min-[800px]:p-5"
          aria-label="상담 업무"
        >
          <CaseControls />
          {checklist.length > 0 && <CaseChecks items={checklist} />}
          <CaseSidebarSection className="case-customer-notes">
            <div className="case-note-heading sg:flex sg:items-center sg:justify-between sg:gap-2">
              <h2 className="sg:m-0 sg:text-[16px] sg:font-label sg:leading-snug">고객 요청·통화 메모</h2>
              <CaseEditButton section="notes" />
            </div>
            {estimate.requests?.length > 0 && (
              <p className="sg:m-0 sg:whitespace-pre-line sg:wrap-anywhere">{estimate.requests.join(' · ')}</p>
            )}
            {estimate.requestNote && (
              <p className="sg:m-0 sg:whitespace-pre-line sg:wrap-anywhere">{estimate.requestNote}</p>
            )}
          </CaseSidebarSection>
          <CallNotes notes={notes} />
          <CaseManagement record={record} />
        </aside>
        <div className="case-document sg:contents sg:min-w-0 sg:min-[800px]:grid sg:min-[800px]:content-start sg:min-[800px]:gap-3">
          <CaseEstimateToolbar record={record} />
          <CaseEstimateDocument record={record} estimate={card} maps={maps} />
        </div>
        {panel && <CaseEditPanel draft={panel} />}
      </div>
    </CaseSessionContext.Provider>
  );
}
