import brandLogo from '../assets/logo.svg?inline';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { BrandHeader } from '../../../shared/ui/BrandHeader';
import { buttonStyles } from '../../../shared/ui/button-styles';

export function StaffMasthead({ listUrl }: { listUrl?: string }) {
  return (
    <BrandHeader position="static" className="staff-masthead">
      <BrandHeader.Identity>
        <BrandHeader.Logo logo={brandLogo} />
        <span className="sg:ms-2 sg:border-s sg:border-field sg:ps-3 sg:text-note sg:font-label sg:text-muted">상담 관리</span>
      </BrandHeader.Identity>
      {listUrl && (
        <BrandHeader.Actions>
          <a href={listUrl} className={buttonStyles({ variant: 'text', size: 'compact' }) + ' sg:inline-flex sg:items-center sg:gap-1 sg:no-underline sg:[&_svg]:size-4'}>
            <ActionIcon name="back" />
            상담 목록
          </a>
        </BrandHeader.Actions>
      )}
    </BrandHeader>
  );
}
