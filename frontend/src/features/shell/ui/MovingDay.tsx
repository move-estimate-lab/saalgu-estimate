import { movingVan } from './MovingVan';
import { movingIllustration } from './art';

// Reuse the same illustrations as the choices so the welcome panel has no external assets.
export function MovingDay() {
  return (
    <div aria-hidden="true" className="sg:relative sg:flex sg:h-40 sg:items-end sg:justify-center sg:gap-1 sg:overflow-hidden sg:bg-peach sg:pb-6 sg:text-ink">
      <span className="sg:absolute sg:bottom-7 sg:h-px sg:w-4/5 sg:bg-ink/15" />
      <span className="sg:relative sg:mb-1 sg:[&_svg]:h-auto sg:[&_svg]:w-24">{movingIllustration('포장이사')}</span>
      <span className="sg:relative sg:w-36">{movingVan}</span>
    </div>
  );
}
