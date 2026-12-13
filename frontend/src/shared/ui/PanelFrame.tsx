import { holdFieldFocus } from '../panels/dialog-trigger';
import { toolBodyClass } from './panel-style';
import { Fragment, type ComponentPropsWithoutRef, type PropsWithChildren } from 'react';
import { Button } from './Button';
import { ActionIcon } from './ActionIcon';

type RegionProps = PropsWithChildren<{ className?: string }>;

function Header({ children, className = '' }: RegionProps) {
  return <div onMouseDown={holdFieldFocus} className={`panel-head ${className}`.trim()}>{children}</div>;
}

function Heading({ children, className = '' }: RegionProps) {
  return (
    <Header className={`sg:grid sg:grid-cols-[44px_minmax(0,1fr)_44px] sg:items-center sg:gap-x-1.5 sg:px-(--panel-gutter) sg:[&_svg]:size-5 ${className}`}>
      {children}
    </Header>
  );
}

function Title({ id, children }: PropsWithChildren<{ id: string }>) {
  return (
    <h2 id={id} tabIndex={-1} className="sg:col-start-2 sg:row-start-1 sg:m-0 sg:focus:outline-none sg:forced-colors:focus:outline-auto sg:text-center sg:text-[18px] sg:font-semibold sg:leading-snug">
      {children}
    </h2>
  );
}

function Close({ className = '', 'aria-label': label = '닫기', ...events }: ComponentPropsWithoutRef<'button'>) {
  return (
    <Button {...events} type="button" variant="text" size="icon" shape="round"
      className={`sg:col-start-3 sg:row-start-1 sg:-mr-2 sg:justify-self-end ${className}`}
      aria-label={label}
    >
      <ActionIcon name="close" />
    </Button>
  );
}

function Body({ children, className = '' }: RegionProps) {
  return <div className={`panel-body ${className}`.trim()}>{children}</div>;
}

// Tool contents can be wrapped in a context or a domain component. Their
// scrolling region and fixed actions stay explicit siblings in that component.
function ToolBody({ children }: PropsWithChildren) {
  return (
    <Body className={toolBodyClass}>
      <div className="err sg:empty:hidden sg:break-keep sg:text-pretty" role="alert" />
      {children}
    </Body>
  );
}

function Footer({ children, className = '' }: RegionProps) {
  return (
    <div onMouseDown={holdFieldFocus} className={`panel-footer ${className}`.trim()} data-panel-actions="">
      {children}
    </div>
  );
}

function PanelFrame({ children }: PropsWithChildren) {
  return <Fragment>{children}</Fragment>;
}

PanelFrame.Header = Header;
PanelFrame.Heading = Heading;
PanelFrame.Title = Title;
PanelFrame.Close = Close;
PanelFrame.Body = Body;
PanelFrame.ToolBody = ToolBody;
PanelFrame.Footer = Footer;
export { PanelFrame };
