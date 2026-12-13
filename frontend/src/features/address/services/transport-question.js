import { transportCharge } from '../../../entities/quote/model/alternatives';
import { liftRestrictions } from '../../../entities/address/model/lift-access';
import { isGroundFloor } from '@move-estimate-lab/quote-domain';
import { availableTransport, transportMethodLabel } from '../../../entities/address/model/transport-options';

export function transportQuestion(data, index, audience = 'customer') {
  const current = data['way' + index];
  const ground = isGroundFloor(data, index);
  const choices = availableTransport(data, index);
  const cards = choices.map((choice) => {
    const { action, method } = choice;
    const groundAnswer =
      ground && { groundCarry: '계단 없이 바로 옮겨요', stairsOnly: '계단을 지나야 해요' }[action];
    const title = groundAnswer || transportMethodLabel(method, audience);
    return {
      ...choice,
      ...transportCharge(data, { stop: index, method }),
      selected: current === method,
      groundAnswer,
      title,
      unsure: action === 'unsureTransport',
    };
  });
  // Keep the two possible answers to the ground-floor question together.
  if (ground) {
    const priority = (choice) => (choice.groundAnswer ? 0 : choice.unsure ? 1 : 2);
    cards.sort((a, b) => priority(a) - priority(b));
  }
  return { ground, cards, restrictions: liftRestrictions(data, index) };
}
