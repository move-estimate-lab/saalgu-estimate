import { ReplyChoice } from '../../../shared/ui/ReplyChoice';
import { ActionIcon } from '../../../shared/ui/ActionIcon';

export function NewEstimateChoices({ hasPhotos }: { hasPhotos: boolean }) {
  return (
    <>
      <p className="sg:text-note sg:leading-normal sg:text-muted sg:break-keep sg:[.err:not(:empty)+&]:hidden">
        {hasPhotos ? '사진을 뺀 현재 견적을 이 기기에 저장해요.' : '기존 견적은 이 기기에 저장돼요.'}
      </p>
      <div className="sg:mt-3 sg:grid sg:gap-2">
        <ReplyChoice data-act="copyEstimate">
          <ActionIcon name="compare" /> 이사 방식만 바꾸기
        </ReplyChoice>
        <ReplyChoice data-act="blankEstimate">
          <ActionIcon name="add" /> 처음부터 다시 작성하기
        </ReplyChoice>
      </div>
    </>
  );
}
