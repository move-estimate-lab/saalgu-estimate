import { consentGroups } from '../../../entities/contact/model/consents';

type Choices = Readonly<Record<string, boolean>> | undefined;

export const requiredConsent = {
  state(choices: Choices) {
    const count = consentGroups.required.filter(([key]) => choices?.[key] === true).length;
    return { checked: count === consentGroups.required.length, partial: count > 0 && count < consentGroups.required.length };
  },
  select(choices: Choices, checked: boolean) {
    const selection = { ...choices };
    for (const [key] of consentGroups.required) selection[key] = checked;
    return selection;
  },
};
