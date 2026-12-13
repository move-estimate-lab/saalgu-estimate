import { Fragment } from 'react';
import { textValue } from '../../../shared/model/text';

export function PlanFacts({ rows }: { rows: [string, unknown][] }) {
  return (
    <dl className="plan-facts sg:my-3 sg:grid sg:grid-cols-[auto_minmax(0,1fr)] sg:gap-x-4 sg:gap-y-2 sg:text-note sg:[&_dt]:text-muted sg:[&_dd]:m-0">
      {rows.map(([key, value]) => (
        <Fragment key={key}>
          <dt>{textValue(key)}</dt>
          <dd>{textValue(value)}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
