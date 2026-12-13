import { TextReply } from '../../../shared/ui/TextReply';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { StopLocationField } from './StopLocationField';
import { StopNoteField } from './StopNoteField';
import { CustomerFloorEditor } from './FloorPageHost';
import { helperField } from './CarryHelp';
import type { StopView } from '../adapter/stop-view';
import { unitAddress } from '../../../entities/address/model/place';
import { textValue } from '../../../shared/model/text';
import { go } from '../../navigation/ui/QuestionControls';
import { names } from '@move-estimate-lab/quote-domain';
import { btn } from '../../shell/ui/base';
import {
  UnitAddressField,
  TransportQuestion,
} from './AddressFields';
import { addressEntry, pendingDestination, routeHeading } from './quick';
import { services } from '../../../entities/plan/model/catalog';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import { carryAnswerTurn } from './CarryAnswerTurn';

function buildingPanel({carry}: StopView) {
  if (!carry.building) return null;
  return <p className="rate-caption sg:mt-0 sg:mb-2 sg:text-note sg:text-muted">이 건물의 지난 이사 기록 · {carry.building}</p>;
}

export function UnitAnswer({ stop, surface, children }: {
  stop: StopView;
  surface: 'chat' | 'form';
  children?: React.ReactNode;
}) {
  const {index, estimate:d} = stop;
  const attributes = { 'data-field': 'detail' + index, 'data-unit-address': '' };
  if (surface === 'chat') return (
    <div className="unit-entry">
      <TextReply id="unitReply" label="상세주소" attributes={attributes}
        initialValue={unitAddress.text(d, index) || ''} placeholder="예) 101동 502호"
        emptyAction="건너뛰기" maxLength={estimateLimits.text}
        command={stop.unitCommand} />
    </div>
  );
  const input = <UnitAddressField data={d} i={index} attributes={attributes} />;
  return (
    <section className={children ? 'unit-entry standalone-unit' :
      'unit-entry sg:rounded-[6px_20px_20px_20px] sg:bg-surface sg:px-[var(--panel-pad,18px)] sg:mt-[18px] sg:mb-4 sg:pt-3.5 sg:pb-4'}>
      {input}
      {children}
    </section>
  );
}

function tail(stop: StopView, surface: 'chat' | 'form' = 'form') {
  const { index, estimate, question } = stop;
  if (index && estimate.pending) return go(stop.deferred.next);
  if (question === 'carryDetails') return carryDetails(stop);
  if (question !== 'carry') return '';
  return <TransportQuestion data={estimate} index={index} surface={surface} />;
}

function carryDetails({index:i, estimate:d, carry}: StopView) {
  const {askHelp, next} = carry;
  return (
    <section id="finish" className="stop-details-form sg:rounded-[6px_20px_20px_20px] sg:bg-surface sg:px-[var(--panel-pad,18px)] sg:grid sg:gap-2 sg:py-[18px] sg:[&>label]:m-0 sg:[&>label]:text-note sg:[&>label]:font-label sg:[&>label]:text-muted">
      <h2 className="sg:m-0 sg:mb-2 sg:text-[length:var(--question-size)] sg:font-label">{carry.title}</h2>
      {askHelp && <>
        <label htmlFor={'stopHelpers' + i}>함께 짐을 들 분</label>
        {helperField(d, i, 'data-field', true)}
      </>}
      <StopNoteField estimate={d} index={i} />
      {go(next)}
    </section>
  );
}

function place(stop: StopView, surface: 'chat' | 'form' = 'form') {
  const {index:i, estimate:d, street, question} = stop;
  if (question === 'search') return addressEntry(stop);
  if (question === 'pending') return pendingDestination(stop);
  if (question === 'handoff') {
    const title = i ? '어디에서 짐을 받으세요?' : '어디에서 짐을 실을까요?';
    const addressButton = btn(
      'search',
      <>
        <span>{textValue(street.location)}</span>
        <small>{street.action}</small>
      </>,
      'search sg:flex sg:w-full sg:items-center sg:justify-between sg:gap-2 sg:text-start sg:[&_small]:shrink-0 sg:[&_small]:text-accent',
      'outline',
    );
    const handoff = <StopLocationField field={`handoff${i}`} value={d[`handoff${i}`]} />;
    return (
      <>
        {stop.handoff.showHeading ? routeHeading(title) : <h1>{title}</h1>}
        <p>{services['단순 운송']}</p>
        {addressButton}
        {handoff}
        <LiveRegion>
          <div id="tail">
            {go(stop.handoff.next)}
          </div>
        </LiveRegion>
      </>
    );
  }
  if (question === 'carry' || question === 'carryDetails') {
    // Standard and van requests render their answer bar outside the question.
    const bar = stop.carry.showHistory ? carryAnswerTurn(stop) : '';
    return (
      <>
        {bar}
        <LiveRegion>
          <div id="building" className="sg:empty:hidden">{buildingPanel(stop)}</div>
        </LiveRegion>
        <LiveRegion>
          <div id="tail">{tail(stop, surface)}</div>
        </LiveRegion>
      </>
    );
  }
  const pickAddress = btn(
    'search',
    <>
      {names[i]}
      <span>{textValue(street.caption)}</span>
      <small>{street.action}</small>
    </>,
    'group selected-address sg:flex sg:w-full sg:items-center sg:gap-2 sg:text-start sg:[&_span]:flex-1 sg:[&_small]:shrink-0 sg:[&_small]:text-accent',
    'outline',
  );
  const {concise} = street;
  const panel = concise
    ? <p className="floor-location sg:my-2 sg:text-note sg:text-muted">{textValue(street.short)}</p>
    : !street.showRecent && <section className="place-address sg:my-2">{pickAddress}</section>;
  const floorStep = question === 'floor';
  return (
    <>
      <div className="place-editor" data-floor-mode={floorStep ? 'manual' : 'unit'}>
        {floorStep ? (
          <>
            {surface !== 'chat' && concise && panel}
            <div className="sg:rounded-[6px_20px_20px_20px] sg:bg-surface sg:px-[var(--panel-pad,18px)] sg:pt-4 sg:pb-2">
              <CustomerFloorEditor estimate={d} index={i} labelMode={surface === 'chat' ? 'field' : 'question'} />
            </div>
          </>
        ) : (
          <>{surface !== 'chat' && panel}<UnitAnswer stop={stop} surface={surface} /></>
        )}
      </div>
      <LiveRegion>
        <div id="tail" className="sg:empty:hidden" />
      </LiveRegion>
    </>
  );
}

export { buildingPanel, tail, place };
