import { d } from '../estimate/model/draft';
import { questionFlow } from '../navigation/model/question-flow';
import { readHomeEstimate } from './home-entry';

function currentHomeEstimate() {
  if (questionFlow.step || questionFlow.edit || d.size || d.type) return null;
  return readHomeEstimate(location.search);
}
function dismissHomeEstimate() {
  const url = new URL(location.href);
  url.searchParams.delete('moveArea');
  url.searchParams.delete('moveType');
  history.replaceState(history.state, '', url);
}
export { currentHomeEstimate, dismissHomeEstimate };
