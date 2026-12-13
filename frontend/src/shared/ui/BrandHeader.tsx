import type { PropsWithChildren } from 'react';

type HeaderProps = PropsWithChildren<{ position?: 'static' | 'sticky'; className?: string }>;

export function BrandHeader({ children, position = 'sticky', className = '' }: HeaderProps) {
  const location =
    position === 'sticky'
      ? 'sg:sticky sg:top-0 sg:z-[4] sg:[&.tall-header]:static sg:[&.tall-header]:flex-wrap'
      : 'sg:static';
  return (
    <header
      className={[
        location,
        'sg:flex sg:min-h-[58px] sg:shrink-0 sg:items-center sg:justify-between sg:gap-1 sg:border-0 sg:border-b sg:border-solid sg:border-divider sg:bg-surface sg:px-4 sg:py-[6px] sg:max-[350px]:px-2 ',
        className,
      ].join(' ')}
    >
      {children}
    </header>
  );
}

function Logo({ logo }: { logo: string }) {
  return (
    <strong className="brand sg:flex sg:shrink-0 sg:items-center">
      <img
        className="sg:block sg:h-auto sg:w-16 sg:max-[350px]:w-[56px]"
        src={logo}
        alt="살구"
        width="64"
        height="22"
      />
      <span className="sg:ms-1 sg:text-note sg:font-label sg:text-muted">체험판</span>
    </strong>
  );
}

function Identity({ children }: PropsWithChildren) {
  return <div className="row sg:flex sg:min-w-0 sg:items-center sg:gap-1">{children}</div>;
}

function Actions({ children }: PropsWithChildren) {
  return (
    <div className="top-tools sg:ml-auto sg:flex sg:items-center sg:justify-end sg:gap-[3px]">
      {children}
    </div>
  );
}

BrandHeader.Logo = Logo;
BrandHeader.Identity = Identity;
BrandHeader.Actions = Actions;
