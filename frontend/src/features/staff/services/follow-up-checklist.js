import { reviewMarkers } from './review-state';
import { names } from '@move-estimate-lab/quote-domain';
import { consultationGroups, consultationMemos } from '../../consultation/brief';
import { estimateChecks, groupChecks } from '../../../entities/estimate/services/follow-up';

// Use wording only to place the customer's note next to a checklist.
// It must never set an answer, a headcount or a reviewed flag.
const mentionsCarryHelp = (text) => /돕|도와|도울|도움|인력|인원|(?:함께|같이|직접)\s*(?:들|옮|나르)/u.test(text);
const previousInventoryCheck = '작성한 짐 목록과 메모에서 빠진 규격·작업';

export function followUpChecklist(record, reviewed, invalidLegacy = []) {
  const notes = consultationMemos(record);
  const checks = estimateChecks(record, { requestsShown: true });
  const categories = groupChecks(checks);
  const markers = reviewMarkers(checks, reviewed, invalidLegacy);
  const checked = markers.labels;
  const missingSpecs = new Set(checks.filter((row) => row.code === 'spec').map((row) => row.label));
  const groups = [];
  const handled = new Set();
  const usedNotes = new Set();
  const completedNotes = [];
  function group(title, items, context = []) {
    if (!items.length) return;
    const pending = items.filter((item) => !checked.has(item));
    for (const note of context) usedNotes.add(note);
    if (pending.length) groups.push({ title, items: pending, notes: context, checked: false });
    else completedNotes.push(...context);
    for (const item of items) handled.add(item);
  }

  const helpers = names.flatMap((name, stop) => {
    const items = checks
      .filter((row) => row.stop === stop && (row.code === 'helpers' || row.code === 'helperCount'))
      .map((row) => row.label);
    return items.length ? [{ name, items }] : [];
  });
  if (helpers.length) {
    const context = notes.filter(
      ([label, text]) =>
        helpers.some((stop) => stop.name === label) ||
        (label === '요청' && text === record.requestNote && mentionsCarryHelp(text)),
    );
    if (context.length)
      group(
        '운반 도움 · 메모와 대조',
        helpers.flatMap((stop) => stop.items),
        context,
      );
  }
  // Previous receipts used one review key for the entire inventory. A completed check
  // on that immutable receipt covers its old rows until the staff member undoes it.
  if (checked.has(previousInventoryCheck) && record.inventory?.length) {
    for (const detail of missingSpecs) handled.add(detail);
    group('짐 규격', [previousInventoryCheck]);
  } else {
    const cargoNotes = notes.filter(([label]) => label === '짐');
    group(cargoNotes.length ? '짐 규격 · 메모와 대조' : '짐 규격', [...missingSpecs], cargoNotes);
  }
  const previousInstallationCheck = '분리·설치 필요 여부와 가능 범위, 별도 비용';
  if (checked.has(previousInstallationCheck) || checked.has('요청한 분해·설치의 가능 범위와 비용')) {
    const previousWork = checks.find((row) => row.code === 'workCost');
    if (previousWork) {
      handled.add(previousWork.label);
      handled.add('요청한 분해·설치의 가능 범위와 비용');
    }
  }
  if (checked.has(previousInstallationCheck)) {
    handled.add(previousInstallationCheck);
    for (const check of checks) if (check.code === 'installation') handled.add(check.label);
  }
  // Old receipts marked the generic service question as reviewed under one label.
  const previousScope = '포장 범위';
  const scope = checks.find((row) => row.code === 'scope');
  if (checked.has(previousScope) && scope) {
    handled.add(scope.label);
    handled.add(previousScope);
  }
  for (const { title, items } of consultationGroups(categories, notes.length > 0)) {
    group(
      title,
      items.filter((item) => !handled.has(item)),
    );
  }
  const completed = [...checked].filter((item) => handled.has(item));
  if (completed.length)
    groups.push({ title: '직원이 확인한 항목', items: completed, notes: completedNotes, checked: true });
  return { markers, groups, otherNotes: notes.filter((note) => !usedNotes.has(note)) };
}
