import type { LooseBreakdown } from '@move-estimate-lab/quote-domain/estimate-record';
import { roomMeasures } from '../../../entities/inventory/model/loose-items';
import { SegmentButton } from '../../../shared/ui/SegmentButton';
import { QuantityControl } from '../../../shared/ui/QuantityControl';
import { useLooseCounts } from '../hooks/useLooseCounts';

type Measurements = ReturnType<typeof useLooseCounts>;
type Measure = { key: keyof LooseBreakdown; name: string; unit: string };
function CountRow({ field, editor }: { field: Measure; editor: Measurements }) {
  const { draft, entry } = editor;
  const { key, name, unit } = field;
  const value = draft.values[key];
  return <div className="sg:grid sg:grid-cols-[minmax(0,1fr)_auto_2em] sg:items-center sg:gap-2 sg:break-keep sg:text-note sg:font-action sg:py-1">
    <span className={value!==undefined ? 'sg:text-accent' : ''}>{name}</span>
    <QuantityControl label={name + ' 수량'}>
      <QuantityControl.Button aria-label={name + ' 줄이기'} disabled={value===undefined} onClick={()=>entry.change(key,-1)}>−</QuantityControl.Button>
      <QuantityControl.Input name={key} autoComplete="off" aria-label={name+' 수량 ('+unit+')'}
        value={value ?? ''} placeholder={unit==='박스'?'미정':'·'} min={0}
        onChange={event=>entry.write(key,event.currentTarget.value)} />
      <QuantityControl.Button aria-label={name + ' 늘리기'} onClick={()=>entry.change(key,1)}>+</QuantityControl.Button>
    </QuantityControl>
    <span className="sg:text-muted">{unit}</span>
  </div>;
}

function MeasurementsForm({editor}: {editor: Measurements}) {
  const {draft,entry,empty} = editor;
  return <div className="sg:grid sg:gap-3 sg:py-1" data-loose-counts="">
    <CountRow field={{key:'packed',name:'이미 포장한 짐',unit:'박스'}} editor={editor}/>
    <fieldset className="sg:m-0 sg:grid sg:min-w-0 sg:gap-2 sg:border-0 sg:p-0">
      <legend className="sg:mb-2 sg:p-0 sg:text-note sg:font-action">앞으로 포장할 짐</legend>
      <div className="sg:flex sg:gap-1 sg:rounded-control sg:bg-paper sg:p-1">
        <SegmentButton aria-pressed={draft.mode==='room'} onClick={()=>entry.mode('room')}>옷장·책장 등</SegmentButton>
        <SegmentButton aria-pressed={draft.mode==='boxes'} onClick={()=>entry.mode('boxes')}>박스 수</SegmentButton>
      </div>
      {draft.mode==='boxes' ?
        <CountRow field={{key:'toPack',name:'포장할 짐',unit:'박스'}} editor={editor}/> :
        <div>{roomMeasures.map(field=><CountRow key={field.key} field={field} editor={editor}/>)}</div>}
    </fieldset>
    {empty && <span role="alert" className="sg:break-keep sg:text-note sg:text-error">아는 수량을 하나만 적어 주세요.</span>}
  </div>;
}

type Props = { detail?: LooseBreakdown };
export function LooseBreakdownForm({detail, onApply}: Props & {onApply:(detail:LooseBreakdown)=>void}) {
  const editor=useLooseCounts(detail);
  return <form id="countLooseItems" onSubmit={event=>editor.apply(event,onApply)}>
    <MeasurementsForm editor={editor} />
  </form>;
}

export function InlineLooseBreakdown({detail, onChange}: Props & {onChange:(detail:LooseBreakdown)=>void}) {
  const editor=useLooseCounts(detail,onChange);
  return <MeasurementsForm editor={editor}/>;
}
