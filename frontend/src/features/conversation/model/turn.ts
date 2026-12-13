type TurnEdit = { action: string; label: string };
export interface Turn {
  edit?: TurnEdit;
  choice?: import('../../../entities/address/model/stop-prompts').StopChoiceView;
  stop?: { label: string; unit?: string };
  included?: { label: string; edit: TurnEdit };
  kind?: 'condition';
  id: string;
  question: string;
  answer?: string;
  help?: import('../../../entities/estimate/model/preparation-help').CheckTip;
}
