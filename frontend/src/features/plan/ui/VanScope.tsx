import type { ReactNode } from 'react';
import { usePlanChoice } from '../hooks/usePlanChoice';
import { VanOptionCard } from './VanOptionCard';
import type { vanScopeView } from '../van-plan';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { QuestionActions } from '../../../shared/ui/QuestionActions';
import { toolBtn } from '../../../shared/ui/actions';

export function VanChoices({ scope, children }: { scope: ReturnType<typeof vanScopeView>; children?: ReactNode }) {
  const choose = usePlanChoice();
  return (
    <div className={[
      'van-options sg:grid sg:gap-2 sg:[@media(max-height:568px)]:gap-1.5',
      children && 'sg:[@media(max-height:540px)]:grid-cols-2 sg:[&>p]:col-span-full sg:[&>button:not([data-value=unsure])]:col-span-full',
    ].filter(Boolean).join(' ')}>
      {scope.otherSelection && <p className="sg:m-0 sg:pb-1 sg:text-note sg:font-action sg:text-muted">현재 · {scope.otherSelection}</p>}
      {scope.options.map((option) => (
        <VanOptionCard key={option.key} option={option} selected={option.selected}
          onSelect={choose({ kind: 'van', value: option.key })} />
      ))}
      {children}
    </div>
  );
}

export function VanScope({ scope }: { scope: ReturnType<typeof vanScopeView> }) {
  return (
    <section className="service-question van-scope">
      {scope.options.some(option => option.price) && <p className="sg:mb-3 sg:text-note sg:leading-normal sg:text-muted">
        {scope.distance}
      </p>}
      <VanChoices scope={scope}>
        <QuestionActions label="운반 방식 선택 도움" className="sg:mt-1 sg:[@media(max-height:540px)]:mt-0">
          {toolBtn('allVanRates', <><ActionIcon name="compare" />{scope.comparison}</>, '',
            'scope-compare sg:[@media(max-height:540px)]:px-1!', 'assist')}
        </QuestionActions>
      </VanChoices>
    </section>
  );
}
