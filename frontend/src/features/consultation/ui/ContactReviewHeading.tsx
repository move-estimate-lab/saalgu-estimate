import type { Preparation } from '../preparation';

export function ContactReviewHeading({ preparation }: { preparation?: Pick<Preparation, 'contact'> }) {
  return (
    <span className="sg:flex sg:min-w-0 sg:flex-1 sg:flex-wrap sg:items-center sg:justify-between sg:gap-x-2 sg:max-[359px]:flex-col sg:max-[359px]:items-start sg:text-start sg:leading-snug">
      <span className="sg:shrink-0">이사 정보 확인</span>
      {preparation?.contact && (
        <span className="sg:min-w-0 sg:font-normal sg:text-muted sg:text-[13px] sg:break-keep sg:whitespace-normal sg:[overflow-wrap:anywhere]">
          {preparation.contact}
        </span>
      )}
    </span>
  );
}
