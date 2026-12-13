import { storageNextLabel } from './current-question';
import { pickupError, storageHint } from '../../entities/schedule/services/storage';
import { modal } from '../shell/workspace/host-elements';
import { offersPickup } from '../../entities/plan/model/van-trip';
import { dateValid } from '../../entities/schedule/model/dates';
import { storagePackingExplanation } from '../../entities/plan/model/storage-packing';

// When exact dates replace the estimated period, the shorter page can force
// the browser to scroll the active date field. Reserve only the missing space.
function reserveStorageReadingSpace(main, period) {
  const remaining = document.scrollingElement.scrollHeight - innerHeight - scrollY;
  const height = main.offsetHeight - Math.max(0, remaining);
  if (period.offsetHeight && scrollY && height > 0)
    main.style.setProperty('--storage-reading-height', height + 'px');
  else main.style.removeProperty('--storage-reading-height');
}

function refreshStorage(root, data) {
  const output = root.querySelector('.storage-result');
  const invalid = !!output && !!pickupError(data);
  const id = root === modal ? 'call-storage-duration' : 'storage-duration';
  if (output) {
    output.id = id;
    output.classList.toggle('has-error', invalid);
  }
  const dates = '#dateValue,[data-field=pickupDate],[data-call=date],[data-call=pickupDate]';
  for (const input of root.querySelectorAll(dates)) {
    const pickup = input.matches('[data-field=pickupDate],[data-call=pickupDate]');
    if (invalid && (pickup || dateValid(data.pickupDate))) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-errormessage', id);
    } else if (input.getAttribute('aria-errormessage') === id) {
      if (!input.dataset.issue) input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-errormessage');
    }
  }
  if (!output) return;
  const exact = !!(data.date && data.pickupDate);
  const period = root.querySelector('.rough-period');
  if (exact && period && !period.hidden && root.matches('main')) reserveStorageReadingSpace(root, period);
  if (period) period.hidden = exact;
  const rough = root.querySelector('.storage-estimate');
  if (rough) {
    const next = document.querySelector('.dock-step :is([data-act=continueStorage], [data-act=next])');
    if (next) next.textContent = storageNextLabel(data);
  }
  const message = storageHint(data);
  if (output.textContent !== message) output.textContent = message;
  const packing = root.querySelector('.packing-hint');
  const description = storagePackingExplanation(data);
  if (packing && packing.textContent !== description) packing.textContent = description;
}

function refreshTimeField(root, data) {
  const section = root.querySelector('.pickup-time');
  if (section) section.hidden = !offersPickup(data);
}

export { refreshStorage, refreshTimeField };
