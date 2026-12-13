import { OptionButton } from '../../../shared/ui/OptionButton';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { estimate } from '../../../entities/quote/preview';
import {
  band,
  homeCarry,
  loadInfo,
  serviceLabel,
  serviceOption,
  truck,
  unknown,
} from '@move-estimate-lab/quote-domain';
import { hint, toolBtn } from '../../../shared/ui/actions';
import { inventoryCaption } from '../../../entities/inventory/model/summary';
import { packingPriceLabel } from '../../../entities/plan/services/packing-price';
import { services, moveGuide } from '../../../entities/plan/model/catalog';
import { textValue } from '../../../shared/model/text';
import { movingIllustration } from '../../shell/ui/art';
import { carryComparison } from '../../quote/ui/Comparisons';
import { storageNote } from '../../quote/ui/PriceLabels';
import { PanelFrame } from '../../../shared/ui/PanelFrame';
function sizeGuidance(x, path = '') {
  if (x.inventory?.length && !loadInfo(x).known) {
    return (
      <>
        {hint('등록한 짐 · ' + inventoryCaption(x))}
        {toolBtn(
          path ? 'guideItems' : 'inventory',
          '짐 목록 수정하기 ›',
          path,
          path ? 'text-action action-text-accent' : 'text-action',
          path ? 'link' : 'text',
        )}
      </>
    );
  }
  if (loadInfo(x).known) {
    if (!path || x.size !== unknown || !x.inventory?.length) return '';
    return (
      <>
        {hint('등록한 짐 · ' + inventoryCaption(x))}
        {toolBtn('guideItems', '짐 추가·수정 ›', path, 'text-action action-text-accent', 'link')}
      </>
    );
  }
  return (
    <>
      <p className="size-guide">짐 규모 미정 · 전체 차량 기준</p>
      {toolBtn(
        path ? 'guideItems' : 'inventory',
        '짐으로 금액 좁히기 ›',
        path,
        'text-action action-text-accent',
        'link',
      )}
    </>
  );
}
function guideChoice(label, type, stage, data) {
  if (stage !== 'unpack' && stage !== 'carry') return label;
  if (
    homeCarry({
      size: data.size,
      type,
    })
  )
    return (
      <>
        {label}
        <small>함께 들 인원에 따라 변동</small>
      </>
    );
  const quote = serviceOption(data, type);
  const note = type === '포장이사' ? packingPriceLabel(data, estimate) : '';
  return (
    <>
      <b>{label}</b>
      <strong>{band(quote)}</strong>
      {note ? <small>{textValue(note)}</small> : ''}
    </>
  );
}
function guidePanel(path, d) {
  const steps = path.split('/');
  const key = steps.at(-1),
    question = moveGuide[key === 'start' ? 'packing' : key];
  const carry = homeCarry({
    size: d.size,
    type: key,
  });
  const result = question ? (
    <>
      <h2>{question.title}</h2>
      {question.options.map(([label, next]) => (
        <OptionButton
          key={next}
          variant="row"
          className="guide-answer"
          data-tool="guide"
          data-value={path + '/' + next}
        >
          <span className="sg:grid sg:min-w-0 sg:flex-1 sg:gap-1">{guideChoice(label, next, key, d)}</span>
          <ActionIcon name="next" />
        </OptionButton>
      ))}
    </>
  ) : (
    <>
      <div className="guide-heading sg:flex sg:items-center sg:justify-between sg:gap-3 sg:[&_.moving-illustration]:h-[54px] sg:[&_.moving-illustration]:w-[72px]">
        <div>
          <small>추천하는 이사 방식</small>
          <h2>
            {d.size === truck
              ? serviceLabel({
                  size: truck,
                  type: key,
                })
              : key}
          </h2>
        </div>
        {movingIllustration(key)}
      </div>
      <p>
        {textValue(
          carry
            ? '포장은 직접 하고, 운반은 어디까지 도울 수 있나요?'
            : {
                포장이사: '포장부터 새집 정리까지 맡길 수 있어요.',
                반포장이사: '업체가 포장하고 옮겨요. 새집 정리는 직접 해요.',
                보관이사: '입주 전까지 짐을 맡겼다가 새집으로 옮겨요.',
              }[key] || services[key],
        )}
      </p>
      {carry ? (
        carryComparison(d, false)
      ) : (
        <div className="guide-rate sg:mt-2 sg:flex sg:flex-wrap sg:items-baseline sg:justify-between sg:gap-2 sg:border-t sg:border-divider sg:pt-3 sg:[&_b]:text-[24px] sg:[&_b]:tabular-nums">
          <small>예상 비용</small>
          <b>{band(serviceOption(d, key))}</b>
        </div>
      )}
      {sizeGuidance(d, path)}
      {key === '보관이사' ? storageNote(key, serviceOption(d, key)) : ''}
      {key === '포장이사' ? <p>{textValue(packingPriceLabel(d, estimate))}</p> : ''}
    </>
  );
  return (
    <>
      <PanelFrame.ToolBody>
        <section
          className={
            'guide-body sg:flex sg:flex-col sg:gap-2 sg:[&>h2]:text-[22px] sg:[&_small]:text-note sg:[&_small]:text-muted sg:[&>p]:text-muted sg:[&_.go]:w-full' +
            (carry ? ' guide-carry' : '')
          }
        >
          {result}
          {path === 'start'
            ? toolBtn('compare', '방식별 비용과 할 일 비교하기', '', 'compare-direct sg:w-full', 'accent')
            : toolBtn('compare', '다른 방식과 비교하기', question ? '' : path, 'text-action', 'text')}
        </section>
      </PanelFrame.ToolBody>
      {!question && !carry && (
        <PanelFrame.Footer>
          {toolBtn('applyService', '이 방식으로 계속하기', key, 'go', 'primary')}
        </PanelFrame.Footer>
      )}
    </>
  );
}
export { guidePanel };
