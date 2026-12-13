import { useAccountProfile } from '../../features/account/hooks/useAccountProfile';
import { Button } from '../../shared/ui/Button';
import { CallEntry } from '../../features/consultation/ui/CallEntry';
import { BrandHeader } from '../../shared/ui/BrandHeader';
import { ActionIcon } from '../../shared/ui/ActionIcon';
import { committed } from '../../features/estimate/model/draft';
import { link, face } from '../../features/shell/ui/base';
import { hasRecentConditions, hasPrivateDraft } from '../../features/draft/drafts';
import { go } from '../../features/navigation/ui/QuestionControls';
import { default as brandLogo } from '../../features/shell/assets/logo.svg?inline';
import { serviceFooter } from '../../features/shell/ui/CompanyFooter';

function menuRow(action, icon, label, value = '', note = '') {
  return (
    <Button
      variant="text"
      type="button"
      data-tool={action}
      data-value={value}
      className="sg:flex sg:w-full sg:items-center sg:gap-3 sg:text-start sg:[&_svg]:size-5 sg:[&_svg:first-child]:text-focus sg:[&_svg:last-child]:size-4"
    >
      <ActionIcon name={icon} />
      <span className="sg:flex-1 sg:text-ink sg:font-label">{label}</span>
      {note && <small className="sg:text-note">{note}</small>}
      <ActionIcon name="next" />
    </Button>
  );
}

function AccountMenuRow() {
  return useAccountProfile() ? menuRow('accountLogout', 'signOut', '로그아웃') : null;
}

function morePanel({ hasEstimate, addressEntry, destination, savedCall }) {
  const plan = hasEstimate ? (
    <section>
      {menuRow('quote', 'receipt', '비용 상세')}
      {menuRow('compare', 'compare', '이사 방식과 비용 비교')}
      {menuRow('guide', 'guide', '이사 방식 추천받기', 'start')}
      {menuRow('inventory', 'box', '짐 목록·사진 수정')}
    </section>
  ) : (
    ''
  );
  const addressOptions =
    addressEntry && destination ? (
      <section>{menuRow('optionalArea', 'guide', '예상 지역만 남기기')}</section>
    ) : (
      ''
    );
  return (
    <div className="more-menu sg:grid sg:divide-y sg:divide-solid sg:divide-divider sg:[&>section]:py-2">
      {addressOptions}
      {plan}
      <section>
        {menuRow('library', 'save', '저장한 견적과 공유 링크')}
        {savedCall ? menuRow('savedCall', 'phone', '작성하던 전화 요청 보기') : ''}
        {menuRow('dialMenu', 'phone', '전화 상담 체험', '', '상담번호')}
      </section>
      <section>
        {menuRow('pauseMenu', 'pause', '잠시 나가기')}
        <AccountMenuRow />
      </section>
    </div>
  );
}

function pauseMessage() {
  if (!committed.size) return '아직 입력한 이사 조건이 없어요.';
  return hasRecentConditions(committed)
    ? '이 기기에서 이어서 작성할 수 있어요.'
    : '이 탭을 닫으면 이사 조건을 불러오지 못할 수 있어요.';
}

function pauseSheet() {
  return {
    body: (
      <>
        <p className="sg:m-0 sg:break-keep sg:leading-normal">{pauseMessage()}</p>
        {hasPrivateDraft() && (
          <p className="pause-note sg:mt-1.5 sg:text-note sg:text-muted">
            탭을 닫으면 연락처와 사진은 다시 입력해야 해요.
          </p>
        )}
      </>
    ),
    footer: (
      <>
        {go('잠시 나가기', 'pause')}
        {link('back', '계속 작성하기', 'accent')}
      </>
    ),
  };
}

function pausedPage() {
  const saved = committed.size && hasRecentConditions(committed);
  return (
    <>
      <BrandHeader>
        <BrandHeader.Logo logo={brandLogo} />
        <CallEntry variant="resume" />
      </BrandHeader>
      <main className="paused-page sg:flex-1 sg:px-4 sg:pt-[clamp(36px,10vh,90px)]">
        <section className="sg:grid sg:justify-items-center sg:gap-3 sg:rounded-[18px] sg:bg-surface sg:px-5 sg:py-6 sg:text-center sg:break-keep sg:[&>svg]:h-[60px] sg:[&>svg]:w-[58px] sg:[&>button]:mt-3 sg:[&>button]:w-full">
          {face}
          <h1 className="sg:m-0 sg:text-[22px] sg:font-semibold sg:leading-snug">
            {saved ? '작성 중인 견적' : '견적 작성을 잠시 멈췄어요'}
          </h1>
          {!saved && <p className="sg:m-0 sg:text-note sg:leading-normal sg:text-muted">{pauseMessage()}</p>}
          {go(committed.size ? '이어서 작성하기' : '견적 시작하기', 'resume')}
        </section>
      </main>
      {serviceFooter()}
    </>
  );
}

export { morePanel, pauseSheet, pausedPage };
