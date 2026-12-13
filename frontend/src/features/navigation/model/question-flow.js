export const questionFlow = {
  step: undefined,
  edit: null,
  sheet: '',
  expanded: /** @type {boolean | "quick" | "lift"} */ (false),
  afterClose: null,
  trip: false,
  contacting: /** @type {import('../../../entities/estimate/model/review-contact').ReviewContact} */ (false),
  choosingHelp: false,
};
