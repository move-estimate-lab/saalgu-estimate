import type { Preparation } from '../preparation';

export function ContactReviewHeading({ preparation }: { preparation?: Preparation }) {
  return (
    <>
      <span className="sg:mr-auto sg:shrink-0">이사 정보 확인</span>
      {preparation?.contact && (
        <span className="sg:min-w-0 sg:font-normal sg:text-muted sg:text-end sg:break-keep sg:whitespace-normal sg:[overflow-wrap:anywhere] sg:group-open/contact:hidden">
          상담 · {preparation.contact}
        </span>
      )}
    </>
  );
}
