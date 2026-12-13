import { BrandHeader } from '../../../shared/ui/BrandHeader';
import { fieldLabel } from '../../../shared/ui/field-style';
import brandLogo from '../assets/logo.svg?inline';
import { Button } from '../../../shared/ui/Button';
import { TextInput } from '../../../shared/ui/TextInput';
import { staffPage } from './route';
import { StaffMasthead } from '../ui/StaffMasthead';
import { releasePage, renderContent } from '../../../shared/ui/root';
function specialShell(content, { returnId = '', inlineError = false, staffView = 'detail' } = {}) {
  const current = document.querySelector<HTMLDivElement>('#app');
  releasePage(current);
  // Build the next staff screen off-document, then swap it in one operation.
  const shell = staffPage ? (current.cloneNode(false) as HTMLDivElement) : current;
  if (staffPage) shell.dataset.staffView = staffView;
  const layout = !staffPage || staffView === 'login'
    ? 'sg:mx-auto sg:my-[clamp(32px,8vh,80px)] sg:w-[calc(100%-32px)] sg:max-w-[460px] sg:flex-none sg:self-center sg:rounded-2xl sg:border sg:border-divider sg:bg-surface sg:p-[clamp(20px,5vw,32px)]'
    : 'sg:mx-auto sg:w-full sg:max-w-[1000px] sg:p-[clamp(16px,4vw,32px)]';
  renderContent(
    shell,
    <>
      {staffPage ? <StaffMasthead /> : (
        <BrandHeader position="static"><BrandHeader.Logo logo={brandLogo} /></BrandHeader>
      )}
      <main className={['workspace sg:break-keep sg:[overflow-wrap:anywhere] sg:[&_h1:focus]:outline-none sg:forced-colors:[&_h1:focus]:outline-auto',
        staffPage ? 'staff-workspace' : 'shared-workspace', layout].join(' ')}>
        {inlineError ? '' : <div role="alert" className="err" />}
        {content}
      </main>
    </>,
  );
  if (staffPage) current.replaceWith(shell);
  const heading = document.querySelector<HTMLHeadingElement>('.workspace h1');
  heading.tabIndex = -1;
  const row =
    returnId &&
    [...document.querySelectorAll<HTMLElement>('.staff-row')].find(
      (item) => item.dataset.value === returnId,
    );
  if (row) {
    row.focus({
      preventScroll: true,
    });
    row.scrollIntoView({
      block: 'center',
    });
  } else {
    window.scrollTo(0, 0);
    heading.focus({
      preventScroll: true,
    });
  }
}
function accessForm({ id, title, label, attributes, button }) {
  specialShell(
    <>
      <h1 className="sg:mb-4 sg:mt-0 sg:text-[25px] sg:font-label">{title}</h1>
      <form id={id} className="sg:grid">
        <label className={fieldLabel}>
          {label}
          <TextInput {...attributes} required aria-describedby="accessNote" />
        </label>
        <div className="access-note sg:mt-1 sg:min-h-6 sg:text-note" id="accessNote" role="alert" />
        <Button variant="primary" className="primary-action" data-label={button}>{button}</Button>
      </form>
    </>,
    {
      inlineError: true,
      staffView: 'login',
    },
  );
  const input = document.querySelector<HTMLInputElement>('.workspace input');
  input.addEventListener('invalid', (event) => {
    event.preventDefault();
    accessError(id === 'unlock' ? '숫자 여섯 자리를 입력해 주세요.' : '직원 접근 키를 입력해 주세요.');
  });
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    const note = document.querySelector('#accessNote');
    note.classList.remove('err');
    note.textContent = '';
    const action = input.form.querySelector('button');
    action.textContent = action.dataset.label;
  });
}
function accessError(message: string, { invalid = true } = {}) {
  const input = document.querySelector<HTMLInputElement>('.workspace input');
  const note = document.querySelector('#accessNote');
  if (!input || !note) return;
  note.classList.add('err');
  note.textContent = message;
  const action = input.form.querySelector('button');
  if (!invalid) {
    input.removeAttribute('aria-invalid');
    action.textContent = '다시 시도';
    return;
  }
  action.textContent = action.dataset.label;
  input.setAttribute('aria-invalid', 'true');
  input.focus();
  input.select();
}
export { accessForm, accessError, specialShell };
