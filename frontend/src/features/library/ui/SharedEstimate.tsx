import { toolBtn } from '../../../shared/ui/actions';
import { unknown } from '@move-estimate-lab/quote-domain';
import { quoteDetails } from '../../quote/ui/CostBreakdown';
import { buttonStyles } from '../../../shared/ui/button-styles';

const heading = 'sg:m-0 sg:mb-3 sg:text-[24px] sg:leading-snug sg:font-label';
const caption = 'sg:m-0 sg:text-note sg:text-muted';
export function importPrompt(pending) {
  return (
    <>
      <h1 className={heading}>이 기기에서 이어서 작성</h1>
      <p className={caption}>
        {pending ? '이 탭에서 30분간 보관 · 연락처와 동의 제외' : '탭을 닫기 전에 저장해 주세요.'}
      </p>
      <div className="sg:mt-5 sg:grid sg:gap-1">
        {toolBtn('import', '이 기기에 저장하고 열기', '', 'go', 'primary')}
        {toolBtn('discardImport', '저장하지 않고 닫기', '', 'text-action', 'text')}
      </div>
    </>
  );
}

export function importExpired() {
  return (
    <>
      <h1 className={heading}>임시 보관이 끝났어요</h1>
      <p className={caption}>보낸 분에게 새 링크를 요청해 주세요.</p>
      <a className={buttonStyles({variant:'primary'}) + ' sg:mt-5 sg:flex sg:w-full sg:items-center sg:justify-center sg:no-underline'} href="/">처음으로</a>
    </>
  );
}

export function familyEstimate(x) {
  return (
    <>
      <h1 className={heading}>가족과 보는 예상 비용</h1>
      <p className={caption}>
        {[x.size === unknown ? '평수 미정' : x.size, x.service, x.date || '날짜 미정']
          .filter(Boolean)
          .join(' · ')}
      </p>
      {quoteDetails(x.quote)}
    </>
  );
}
