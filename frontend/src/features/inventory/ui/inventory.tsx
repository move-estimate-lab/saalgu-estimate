import { useSyncExternalStore } from 'react';
import { useInventoryDraft } from '../hooks/useInventoryDraft';
import { itemActionView } from '../services/panel-action';
import type { InventoryItem } from '../../../entities/inventory/model/types';
import { photoLimits } from '../services/photo-items';
import { Button } from '../../../shared/ui/Button';
import { buttonStyles } from '../../../shared/ui/button-styles';
import { Checkbox } from '../../../shared/ui/Checkbox';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { InventoryRow } from './InventoryRow';
import { catalogFamilyOptions } from './inventory-fields';
import { draftQuantity } from '../model/items';
import { quickFamilies } from '../../../entities/inventory/model/catalog-display';
import { movingIllustration } from '../../shell/ui/art';
import { hint, toolBtn } from '../../../shared/ui/actions';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import { textValue } from '../../../shared/model/text';

const inventoryKeys = new WeakMap();
let nextInventoryKey = 0;
function itemRow(item, index) {
  if (!inventoryKeys.has(item)) inventoryKeys.set(item, ++nextInventoryKey);
  return <InventoryRow key={inventoryKeys.get(item)} item={item} index={index} />;
}
function itemRows(items: InventoryItem[]) {
  return items.map(itemRow);
}
function inventoryHeading(inline: boolean) {
  return (
    <div className="add-item sg:min-w-0" id={inline ? 'pageAddItem' : 'addItem'}>
      <select data-cargo-family="" aria-label="품목" name="item">
        <option hidden={true} value="" selected={true}>
          품목 추가
        </option>
        {catalogFamilyOptions()}
      </select>
    </div>
  );
}

function frequentItemHeading(call, inline, media) {
  if (call) return null;
  return (
    <div className="sg:@container/shortcuts sg:relative sg:mt-1 sg:[@media(max-height:620px)]:mt-0">
      <h3 className="sg:absolute sg:inset-s-0 sg:top-0 sg:m-0 sg:flex sg:min-h-touch sg:items-center sg:text-note sg:font-action sg:text-muted sg:@max-[15rem]/shortcuts:sr-only">
        자주 찾는 짐
      </h3>
      <details
        className="photo-access sg:group/photo sg:m-0 sg:border-0 sg:p-0"
        open={media.expanded}
      >
        <DisclosureSummary
          variant="inline"
          className={
            buttonStyles({ variant: 'link', size: 'compact' }) +
            ' sg:ml-auto sg:flex sg:w-fit sg:list-none sg:items-center sg:gap-[6px] sg:[&::-webkit-details-marker]:hidden'
          }
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M3 6h4l2-3h6l2 3h4v14H3z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          사진으로 찾기
          <span
            aria-hidden="true"
            className="sg:mb-[2px] sg:block sg:size-[6px] sg:rotate-45 sg:border-r sg:border-b sg:border-current sg:group-open/photo:rotate-[225deg]"
          />
        </DisclosureSummary>
        {photoPicker(inline, media)}
      </details>
    </div>
  );
}
const photoPrivacy = '사람이나 개인정보가 없는 사진을 골라 주세요.';
function photoTip(media) {
  return media.pictures.length >= photoLimits.count
    ? '최대 3장 · 교체하려면 먼저 삭제해 주세요.'
    : photoPrivacy;
}
function photoControls(inline, media) {
  const photos = media.pictures.map((src, i) => (
    <div key={i} className="photo-row sg:flex sg:items-center">
      <img
        className="sg:h-touch sg:w-9 sg:rounded-[8px] sg:bg-paper sg:object-contain"
        alt={'선택한 사진 ' + (i + 1)}
        src={src}
      />
      {toolBtn(
        'removePhoto',
        <>
          <span className="sr">
            {'사진 '}
            {i + 1}{' '}
          </span>
          삭제
        </>,
        i,
        '',
        'link',
      )}
    </div>
  ));
  if (media.working)
    return (
      <>
        {photos}
        <div
          className="photo-loading sg:motion-safe:animate-pulse sg:grid sg:flex-1 sg:grid-cols-[44px_1fr] sg:items-center sg:gap-[10px]"
          aria-hidden="true"
        >
          <i className="sg:block sg:h-touch sg:rounded-[8px] sg:bg-divider" />
          <span className="sg:grid sg:gap-2">
            <i className="sg:block sg:h-[10px] sg:rounded-[8px] sg:bg-divider" />
            <i className="sg:block sg:h-[10px] sg:w-2/3 sg:rounded-[8px] sg:bg-divider" />
          </span>
        </div>
      </>
    );
  if (media.pictures.length >= photoLimits.count) return photos;
  return (
    <>
      {photos}
      {media.retry ? <Button variant="accent" size="compact" type="button" data-tool="retryPhoto" className="sg:flex-1">재시도</Button> : ''}
      <label
        className={
          'photo-input ' +
          buttonStyles({ variant: 'outline', size: 'compact' }) +
          ' sg:relative sg:m-0 sg:flex sg:flex-1 sg:items-center sg:justify-center sg:overflow-hidden sg:focus-within:outline-2 sg:focus-within:outline-focus'
        }
      >
        {media.retry ? '다른 사진' : media.pictures.length ? '사진 추가' : '사진 선택하기'}
        <input
          className="sg:absolute sg:inset-0 sg:m-0 sg:size-full sg:cursor-pointer sg:opacity-0"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          data-photo-input=""
          id={inline ? 'pagePhotoInput' : 'photoInput'}
        />
      </label>
    </>
  );
}
function photoPicker(inline, media) {
  return (
    <>
      <LiveRegion>
        <div
          className="photo-controls sg:my-2 sg:mt-4 sg:flex sg:min-h-12 sg:flex-wrap sg:items-center sg:gap-[6px]"
          aria-busy={!!media.working}
        >
          {photoControls(inline, media)}
        </div>
      </LiveRegion>
      <div className="sg:grid sg:min-h-10 sg:content-center">
        <small className="photo-tip sg:block sg:break-keep sg:text-[13px] sg:leading-[1.45] sg:text-muted">
          {photoTip(media)}
        </small>
        <p role="status" className="sg:m-0 sg:text-[13px] sg:leading-[1.45] sg:text-error sg:empty:hidden">
          {textValue(media.message)}
        </p>
      </div>
      <details className="photo-faq sg:m-0">
        <DisclosureSummary variant="muted">사진은 어떻게 사용하나요?</DisclosureSummary>
        <ul className="sg:m-0 sg:list-disc sg:ps-5 sg:text-[14px] sg:leading-[1.6] sg:text-muted sg:[&>li+li]:mt-[6px]">
          <li>기기에서 분석 · 첫 사용 시 약 22MB 다운로드</li>
          <li>새로고침하면 목록만 남아요.</li>
          <li>{media.canAttach ? '첨부를 선택한 사진만 전달해요.' : '상담 중에는 짐 찾기에만 써요.'}</li>
        </ul>
      </details>
    </>
  );
}

// Two rows of household shortcuts and the answers must fit together on shorter phones.
const compactTiles =
  'sg:[@media(max-height:620px)]:data-[packing=true]:[&>.cargo-tile]:flex-row sg:[@media(max-height:620px)]:data-[packing=true]:[&_.moving-illustration]:w-5!';

function cargoTile(name, count) {
  const quantity = count
    ? {
        'data-count': count,
      }
    : {};
  const label = name + ' 상세 선택' + (count ? ', 현재 ' + count + '개' : '');
  return (
    <OptionButton
      key={name}
      variant="tile"
      type="button"
      className="cargo-tile sg:@max-[14rem]/tiles:flex-col! sg:[@media(max-height:620px)]:py-1! sg:[@media(max-height:620px)]:[&>.moving-illustration]:h-6! sg:relative sg:flex sg:w-full sg:min-w-0 sg:flex-col sg:items-center sg:justify-center sg:gap-[3px] sg:px-0 sg:py-[7px] sg:[&>.moving-illustration]:h-8 sg:[&>.moving-illustration]:w-[min(80%,42px)]"
      data-item-icon={textValue(name)}
      {...quantity}
      data-selected={Boolean(count)}
      aria-haspopup="dialog"
      aria-label={textValue(label)}
    >
      {movingIllustration(name)}
      <span className="sg:whitespace-nowrap sg:text-note sg:leading-[1.25] sg:@max-[15rem]/tiles:whitespace-normal sg:@max-[15rem]/tiles:break-keep">{textValue(name)}</span>
      <span
        aria-hidden="true"
        data-tile-count=""
        className="sg:absolute sg:top-[2px] sg:end-[3px] sg:leading-none sg:text-[11px] sg:tabular-nums sg:text-accent"
      >
        {count || ''}
      </span>
    </OptionButton>
  );
}
function quickItems(items, packing = false) {
  const families = packing ? quickFamilies.packing : quickFamilies.standard;
  return (
    <div
      data-packing={packing}
      className={
        'quick-items sg:@container/tiles sg:grid sg:grid-cols-5 sg:@max-[15.5rem]/editor:grid-cols-3 sg:data-[packing=true]:grid-cols-3 sg:gap-[clamp(5px,1.8vw,10px)] sg:mb-3 sg:[@media(max-height:680px)]:mb-2 sg:[@media(max-height:620px)]:mb-0 ' +
        compactTiles
      }
    >
      {families.map((name) => cargoTile(name, draftQuantity(items, name)))}
    </div>
  );
}

function photoChoice(media) {
  if (!media.pictures.length) return '';
  return (
    <section className="photo-consent sg:grid sg:gap-2">
      <label className="sg:flex sg:items-center sg:gap-2">
        <Checkbox data-photo-consent="" defaultChecked={media.attachPictures} />
        {' 사진 '}
        {media.pictures.length}장도 상담사에게 보내기 (선택)
      </label>
      {hint('첨부 사진은 위치 정보 삭제 후 30일간 보관해요.')}
    </section>
  );
}
function inventoryAction(action) {
  return <InventoryAction action={action} />;
}
function InventoryAction({ action }: { action: { command: string; label: string; answering?: boolean } }) {
  const draft = useInventoryDraft();
  const input = useSyncExternalStore(draft.subscribe, draft.read);
  const current = itemActionView(action, input);
  return (
    <Button
      type="button"
      variant="primary"
      className="go sg:m-0 sg:w-full"
      data-tool={current.command}
      disabled={current.disabled}
    >
      {current.label}
    </Button>
  );
}
export {
  inventoryAction,
  frequentItemHeading,
  inventoryHeading,
  itemRows,
  quickItems,
  photoChoice,
  photoControls,
  photoTip,
};
