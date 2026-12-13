import { cancelReveal } from '../features/shell/controller/reading-position';
import { followPage } from '../features/navigation/controller/follow-question';
import { draw } from './render';

// Keep the previous answer immediately above the new question. Avoid
// replaying an entire scroll to the page top when the next turn already fits.
export function showNextQuestion() {
  cancelReveal();
  draw(false);
  followPage(document.querySelector('main > .answer-turn'));
}
