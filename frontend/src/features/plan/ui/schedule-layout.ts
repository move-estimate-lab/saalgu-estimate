import { pairedFieldSheet } from '../../../shared/ui/panel-style';

// Short sheets put all three controls on the same vertical axis. With
// more room each label sits immediately above its full-width control.
export const scheduleRow = [
  'sg:grid sg:min-w-0 sg:grid-cols-[4.25rem_minmax(0,1fr)] sg:items-center sg:gap-x-3 sg:gap-y-1.5',
  'sg:compact-fields:grid-cols-[4rem_minmax(0,1fr)]! sg:compact-fields:gap-x-1',
  'sg:text-note sg:font-label sg:break-keep sg:@max-[20rem]/schedule:gap-x-2',
  'sg:@max-[17rem]/schedule:grid-cols-1 sg:[@media(min-height:568px)]:grid-cols-1 sg:[@media(min-height:568px)]:content-end',
].join(' ');

// On very short phones, the switcher and close button fit on one line.
// The heading remains the accessible name. The smaller keyboard layout
// belongs to the common paired-field panel.
export const scheduleSheet = [
  pairedFieldSheet,
  // In landscape a wider sheet can put the two stops side by side.
  'sg:[@media(min-width:600px)_and_(320px<=height<416px)]:[--panel-width:704px]!',
  // Some Android browsers pan a fixed, full-size page behind the keyboard.
  // Keep the compact close target outside the width of the active input.
  'sg:[@media(320px<=height<446px)]:[:is([data-overlay-keyboard],[data-short-viewport])_&>.sheet-body:has([data-panel-field-group]_input:focus)]:pr-[58px]!',
  'sg:[--trim:clamp(0px,calc((480px-var(--panel-viewport))/4),8px)]!',
  'sg:[@media(320px<=height<446px)]:[&>.panel-head]:absolute! sg:[@media(320px<=height<446px)]:[&>.panel-head]:z-1',
  'sg:[@media(320px<=height<446px)]:[&>.panel-head]:top-1.5 sg:[@media(320px<=height<446px)]:[&>.panel-head]:right-3',
  'sg:[@media(320px<=height<446px)]:[&>.panel-head]:m-0! sg:[@media(320px<=height<446px)]:[&>.panel-head]:p-0! sg:[@media(320px<=height<446px)]:[&>.panel-head]:border-0!',
  'sg:[@media(320px<=height<446px)]:[&>.panel-head]:block sg:[@media(320px<=height<446px)]:[&>.panel-head_h2]:sr-only',
  'sg:[@media(320px<=height<446px)]:[&>.panel-head_button]:m-0! sg:[@media(320px<=height<446px)]:[&_[data-schedule-tabs]]:me-12',
].join(' ');
