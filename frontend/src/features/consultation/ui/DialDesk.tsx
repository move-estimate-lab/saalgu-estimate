import { TextInput } from '../../../shared/ui/TextInput';
import { Button } from '../../../shared/ui/Button';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { useDialTicket } from '../hooks/useDialTicket';
import { notesView } from './handoff';

const messages = {
  invalid: '상담번호 여섯 자리를 입력해 주세요.',
  expired: '번호가 맞는지, 만료되었는지 확인해 주세요.',
  failed: '조회할 수 없어요. 연결과 직원 로그인을 확인해 주세요.',
};

export function DialDesk({ staffKey }: { staffKey: string }) {
  const { lookup, search, clear } = useDialTicket(staffKey);
  return (
    <section aria-label="전화 상담" className="sg:my-5 sg:rounded-2xl sg:border sg:border-divider sg:bg-surface sg:p-4">
      <form id="lookupTicket" className="sg:flex sg:flex-wrap sg:items-center sg:gap-x-5 sg:gap-y-3"
        onSubmit={event => {
          event.preventDefault();
          void search(String(new FormData(event.currentTarget).get('code') || ''));
        }}
        onReset={clear}>
        <label htmlFor="code" className="sg:flex sg:items-center sg:gap-2 sg:text-base sg:font-label sg:[&_svg]:text-accent">
          <ActionIcon name="phone" />전화 상담번호
        </label>
        <div className="sg:flex sg:min-w-0 sg:grow sg:basis-56 sg:items-center sg:gap-2 sg:md:max-w-sm sg:md:ml-auto">
          <TextInput id="code" name="code" onChange={clear} inputMode="numeric" autoComplete="off"
            aria-label="고객의 상담번호 6자리" maxLength={7} placeholder="숫자 6자리" className="sg:tabular-nums" />
          <Button type="submit" variant="accent" size="compact" className="sg:shrink-0 sg:min-w-16"
            disabled={lookup.state === 'pending'}>{lookup.state === 'pending' ? '조회 중' : '조회'}</Button>
        </div>
        {lookup.state === 'visible' && <Button type="reset" variant="text">조회 닫기</Button>}
      </form>
      <div id="deskResult" role="status">
        {lookup.state === 'visible' ? (
          <div className="sg:mt-4 sg:grid sg:gap-3 sg:border-t sg:border-divider sg:pt-4 sg:md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sg:md:gap-x-8 sg:items-start sg:[&>h2]:col-span-full">
            <h2 className="sg:text-lg sg:font-semibold">고객이 전달한 내용</h2>
            {notesView(lookup.notes)}
          </div>
        ) : lookup.state !== 'empty' && lookup.state !== 'pending' && (
          <p className="sg:mt-3 sg:text-note sg:text-error">{messages[lookup.state]}</p>
        )}
      </div>
    </section>
  );
}
