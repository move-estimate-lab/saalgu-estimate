import { createPhotoSession, type PhotoSession } from '../../inventory/photo-session';
import { createDraftChanges } from '../../../shared/model/draft-changes';
import type { StaffCase } from './active-case';
import { currentSection, type CaseSection } from './case-section';
import type { readStaffDetail } from '../adapter/responses';
import type { EstimateForm } from '../../../entities/estimate/model/form';

type SavedCase = ReturnType<typeof readStaffDetail>;
export type CasePanelDraft = {
  section: CaseSection;
  data: EstimateForm;
  notes: Record<string, string>;
  previousNotes: Record<string, string>;
  photoSession?: PhotoSession;
};

type CaseSource = {
  header: StaffCase;
  detail: SavedCase;
  initialize(data: EstimateForm): void;
};

// Each loaded case owns its document, panel, photos and subscriptions. A
// delayed close can never apply the old editor's result to a reopened one.
export function createCaseSession({ header, detail, initialize }: CaseSource) {
  let source = detail;
  let panel: CasePanelDraft | undefined;
  const changes = createDraftChanges();

  function conditions(original: boolean) {
    const data = structuredClone(original ? source.estimate.original : source.estimate.current);
    initialize(data);
    return data;
  }
  const estimate = conditions(header.viewVersion === 'before');

  return {
    header,
    estimate,
    changes,
    get current() {
      return source;
    },
    get panel() {
      return panel;
    },
    setStatus(status: StaffCase['status']) {
      source = { ...source, status };
      header.status = status;
      changes.publish();
    },
    markReviewed(revision: number, reviewed: string[]) {
      if (header.revision !== revision) return;
      source = { ...source, review: { ...source.review, checked: reviewed } };
      changes.publish();
    },
    open(section: CaseSection) {
      if (panel) return;
      const notes = source.estimate.notes;
      const data = conditions(false);
      panel = {
        section: currentSection(section, data),
        data,
        photoSession: section.kind === 'inventory' ? createPhotoSession() : undefined,
        previousNotes: notes,
        notes: { '통화 메모': '', ...notes },
      };
      changes.publish();
    },
    close(expected: CasePanelDraft, updated?: SavedCase) {
      if (!panel || expected !== panel) return false;
      if (updated) {
        source = updated;
        header.status = updated.status;
        header.viewVersion = 'after';
        header.revision = updated.estimate.revision;
        // External calendar and route tools retain this document reference.
        for (const key of Object.keys(estimate)) Reflect.deleteProperty(estimate, key);
        Object.assign(estimate, conditions(false));
      }
      panel = undefined;
      changes.publish();
      return true;
    },
  };
}

export type CaseSession = ReturnType<typeof createCaseSession>;
