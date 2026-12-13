import type { ReactNode } from 'react';
import { movingIllustration } from '../../shell/ui/art';

export function PlanTitle({ children, illustration }: { children: ReactNode; illustration?: string }) {
  return (
    <h2 className="scene-title sg:mt-0 sg:mb-4 sg:[@media(max-height:620px)]:mb-2 sg:[@media(max-height:620px)]:text-lg sg:[@media(max-height:620px)]:[&_.moving-illustration]:hidden sg:flex sg:items-center sg:justify-between sg:gap-3 sg:text-[23px] sg:leading-[1.35] sg:font-label sg:text-ink sg:break-keep sg:[&_.moving-illustration]:h-[50px] sg:[&_.moving-illustration]:w-[64px] sg:[&_.moving-illustration]:shrink-0">
      {children}
      {illustration && movingIllustration(illustration)}
    </h2>
  );
}
