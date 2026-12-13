// Geometry shared by native form and tool dialogs. An open dialog owns one scrolling body.
const anchoredFrame = [
  'sg:data-[frame^=anchored]:mt-(--frame-top) sg:data-[frame^=anchored]:mb-auto sg:data-[frame^=anchored]:[--panel-limit:calc(var(--panel-room)-var(--frame-top))] sg:data-[frame^=anchored]:[--footer-inset:var(--space-4)]',
  'sg:[--frame-top:clamp(12px,7dvh,5rem)] sg:[@media(width<680px),(pointer:coarse)_and_(height<500px)]:[--frame-top:clamp(12px,calc(50dvh_-_16rem),9rem)]',
  'sg:[@media(width<680px),(pointer:coarse)_and_(height<500px)]:data-[frame^=anchored]:w-[min(var(--panel-width,490px),calc(100%-1rem))] sg:[@media(width<680px),(pointer:coarse)_and_(height<500px)]:data-[frame^=anchored]:rounded-[20px]',
].join(' ');

export const panelDialogClass = [
  anchoredFrame,
  'sg:box-border sg:max-w-full sg:w-[min(100%,var(--panel-width,490px))] sg:border-0 sg:rounded-t-[22px] sg:rounded-b-none sg:bg-surface sg:text-ink sg:p-0 sg:mt-auto sg:mx-auto sg:mb-0 sg:backdrop:bg-[rgb(35_37_40/.36)]',
  'sg:min-[680px]:my-auto sg:min-[680px]:rounded-[20px]',
  'sg:open:flex sg:open:flex-col sg:open:overflow-clip sg:overscroll-contain sg:[--panel-gutter:var(--space-5)] sg:[@media(max-width:360px)]:[--panel-gutter:var(--space-4)]',
].join(' ');

// A task can choose an editing canvas without changing the layout of the page underneath.
export const sheetDialogClass = [
  panelDialogClass,
  'sg:px-(--panel-gutter) sg:pb-[max(var(--space-3),env(safe-area-inset-bottom))]',
  'sg:min-[760px]:[--panel-width:520px] sg:min-[760px]:data-[editor=inventory]:[--panel-width:640px]',
].join(' ');

// Reserve touch targets and shrink the surrounding space first when
// paired inputs share a short visible viewport with a pinned action.
export const pairedFieldSheet = [
  'sg:[--panel-limit:100dvh] sg:[@media(max-height:520px)]:[--head-space:4px]! sg:[@media(max-height:520px)]:[&>.sheet-body]:py-1!',
  'sg:[--trim:clamp(0px,calc((340px-var(--panel-viewport))/8),8px)] sg:[--panel-edge:calc(12px-var(--trim))]',
  'sg:pb-[max(var(--panel-edge),calc(env(safe-area-inset-bottom)-var(--viewport-inset,0px)))]! sg:[&>.panel-head]:py-[max(0px,calc(var(--head-space,12px)-var(--trim)))]!',
  'sg:[[data-short-viewport]_&]:[container:paired/size] sg:[[data-short-viewport]_&]:h-(--panel-room) sg:[[data-short-viewport]_&>.sheet-body]:[container:fields/size] sg:[[data-short-viewport]_&>.sheet-body]:py-1!',
  // When the browser pans the sheet as a whole, keep the active pair next
  // to the action. The other fields remain in the same scrollable body.
  'sg:[[data-overlay-keyboard]_&:has([data-panel-field-group]_input:focus)]:[--trim:8px]!',
  'sg:[[data-overlay-keyboard]_&>.sheet-body:has([data-panel-field-group]_input:focus)]:[container:fields/size] sg:[[data-overlay-keyboard]_&>.sheet-body:has([data-panel-field-group]_input:focus)]:h-16',
  'sg:[&>.panel-footer]:pt-[max(4px,calc(10px-var(--trim)))]! sg:[&>.panel-footer_.go]:min-h-[calc(52px-var(--trim))]! sg:[&>.panel-footer_.go]:py-1!',
  // Keep the close action next to the inputs when a standalone title
  // would cover the focused row. The dialog keeps its accessible name.
  'sg:inline-close:[&>.panel-head]:absolute! sg:inline-close:[&>.panel-head]:z-1 sg:inline-close:[&>.panel-head]:top-1 sg:inline-close:[&>.panel-head]:right-1',
  'sg:inline-close:[&>.panel-head]:m-0! sg:inline-close:[&>.panel-head]:border-0! sg:inline-close:[&>.panel-head]:p-0! sg:inline-close:[&>.panel-head]:block',
  'sg:inline-close:[&>.panel-head_h2]:sr-only sg:inline-close:[&>.panel-head_button]:m-0! sg:inline-close:[&>.sheet-body]:pr-[52px]!',
].join(' ');

// The sheet owns the gap from its heading and footer, including single-field edits.
export const sheetBodyClass = 'sheet-body sg:py-4! sg:[@media(max-height:620px)]:py-2!';

export type ToolFrame = 'fit' | 'menu' | 'tall' | 'editor' | 'anchored' | 'anchored-list' | 'anchored-calendar';

export const toolFrameClass = [
  panelDialogClass, 'sg:p-0',
  'sg:min-[760px]:data-[page=inventory]:[--panel-width:640px] sg:min-[760px]:data-[page=quote]:[--panel-width:560px] sg:min-[760px]:data-[frame^=anchored]:[--panel-width:560px]',
  'sg:data-[page=inventory]:[--panel-limit:100dvh]',
  'sg:data-[frame=tall]:h-[min(780px,var(--panel-room))] sg:data-[frame=tall]:[--panel-limit:100dvh]',
  'sg:data-[frame=editor]:[container:editor/size] sg:data-[frame=editor]:h-[min(760px,88dvh,var(--panel-room))] sg:data-[frame=editor]:[--panel-limit:100dvh] sg:[@media(max-height:700px)]:data-[frame=editor]:h-(--panel-room)',
  'sg:data-[frame=anchored-calendar]:[--frame-top:clamp(12px,calc(50dvh_-_22rem),6rem)]!',
  'sg:data-[frame=anchored-list]:h-[min(42rem,90dvh,var(--panel-room))]',
].join(' ');

export const toolBodyClass = 'tool-body sg:has-[>[data-fill-panel]]:h-(--panel-room) sg:px-(--panel-gutter) sg:py-4 sg:break-keep sg:[overflow-wrap:anywhere] sg:in-data-[frame=menu]:pt-2 sg:in-data-[frame=editor]:flex sg:in-data-[frame=editor]:flex-col sg:in-data-[frame=editor]:flex-1 sg:in-data-[frame=editor]:overflow-clip sg:in-data-[frame=editor]:p-0';
