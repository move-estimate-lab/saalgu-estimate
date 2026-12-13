import { PreparationCue } from '../../consultation/ui/PreparationCue';
import type { resumeCard } from '../adapter/resume-card';
import { movingVan } from '../../shell/ui/MovingVan';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { Button } from '../../../shared/ui/Button';

export function draftChoice(card: ReturnType<typeof resumeCard>) {
  return (
    <section className="draft-choice sg:mx-auto sg:grid sg:w-full sg:max-w-[34rem] sg:gap-3 sg:py-4 sg:sm:mt-8">
      <div className="welcome sg:grid sg:gap-5 sg:[@media(max-height:540px)]:gap-3 sg:rounded-[20px] sg:bg-surface sg:p-5 sg:shadow-sm">
        <div className="sg:flex sg:items-center sg:justify-between sg:gap-3">
          <div className="sg:grid sg:min-w-0 sg:gap-2">
            <h1 className="sg:text-[1.4rem] sg:font-semibold sg:leading-snug sg:break-keep sg:text-balance">
              {card.title}
            </h1>
            <p className="sg:text-note sg:text-muted sg:break-keep">{card.summary}</p>
          </div>
          <span className="sg:w-[30%] sg:max-w-28 sg:shrink-0">{movingVan}</span>
        </div>
        {card.preparation?.count ? (
          <Button variant="secondary" type="button" data-tool="recentChecks"
            className="sg:grid sg:grid-cols-[minmax(0,1fr)_auto] sg:items-center sg:gap-2 sg:px-3! sg:text-start sg:[&_svg]:size-4 sg:[&_svg]:text-muted">
            <span className="sg:grid sg:gap-1.5 sg:break-keep sg:text-base">
              확인할 항목 {card.preparation.count}개
              <PreparationCue task={card.preparation.next} />
              {card.preparation.remaining && (
                <span className="sg:text-note sg:font-normal sg:text-muted">{card.preparation.remaining}</span>
              )}
            </span>
            <ActionIcon name="next" />
          </Button>
        ) : null}
        <Button type="button" variant="primary" data-tool="recent" className="go">{card.action}</Button>
      </div>
      {card.savedCount > 0 && (
        <Button type="button" variant="outline" data-tool="savedLibrary"
          className="sg:flex sg:items-center sg:gap-2 sg:[&>svg:first-child]:text-accent sg:[&>svg:last-child]:size-4">
          <ActionIcon name="save" />저장한 견적
          <span className="sg:ml-auto sg:text-note sg:text-muted">{card.savedCount}개</span>
          <ActionIcon name="next" />
        </Button>
      )}
      <Button type="button" variant="text" data-act="startFresh" className="fresh-start">처음부터 작성하기</Button>
      <div className="err sg:empty:hidden" role="alert" />
    </section>
  );
}
