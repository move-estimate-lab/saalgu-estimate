import { editUnit } from '../../entities/address/services/answers';
import { writeStopField } from './field-answer';
import { addressParts } from '../../entities/address/model/place';
import { reveal } from '../shell/controller/reading-position';
export function createStopInput({
  getPageEstimate,
  refreshCurrentAddress,
  refreshPreview,
  save,
}) {
  return function applyStopInput(input, k, v, i) {
    const d = getPageEstimate();
    if (k === 'detail' + i) {
      editUnit(d, i, v);
    } else writeStopField(d, k, v);
    if (k === 'handoff0' && document.querySelector('#originDetail'))
      document.querySelector('#originDetail').textContent = addressParts(d, 0).slice(1).join(' · ');
    if (input.hasAttribute('data-unit-address') && input.closest('.place-editor'))
      refreshCurrentAddress(i);
    if (/^(handoff[01]|detail[01])$/.test(k)) refreshPreview();
    if (k === 'area') {
      const building = document.querySelector('[data-act=regionBuilding]');
      if (building) {
        const newlyAvailable = building.hidden && !!v;
        building.hidden = !v;
        if (newlyAvailable) {
          const following =
            building.getBoundingClientRect().bottom - input.getBoundingClientRect().bottom;
          reveal(input, {
            following,
          });
        }
      }
    }
    save();
  };
}
