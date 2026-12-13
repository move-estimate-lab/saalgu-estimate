import React from 'react';
import { truck } from '@move-estimate-lab/quote-domain';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { InventoryTurn } from '../src/features/inventory/ui/InventoryTurn';
import { HomeSizeQuestion } from '../src/features/plan/ui/HomeSizeQuestion';
import { vanScopeView } from '../src/features/plan/van-plan';
import { VanScope } from '../src/features/plan/ui/VanScope';

it('renders independent estimates and editor states before the application has opened a session', () => {
  const packed = { type: '포장이사', size: '11~20평', staff: '필요 없어요', inventory: [{name:'침대',count:1}] };
  const van = { type: '단순 운송', size: truck, inventory: [{ name: '의자', count: 2 }] };
  const packedView = renderToStaticMarkup(
    <>
      <HomeSizeQuestion estimate={packed} entry={null} />
      <InventoryTurn estimate={packed} />
    </>,
  );
  const vanView = renderToStaticMarkup(
    <>
      <VanScope scope={vanScopeView(van)} />
      <InventoryTurn estimate={van} />
    </>,
  );
  expect(packedView).toContain('data-value="11~20평" aria-pressed="true"');
  expect(packedView).toContain('침대 1개');
  expect(vanView).toContain('의자 2개');
  expect(vanView).toContain('data-act="cargoDone"');
  expect(packedView).toContain('data-act="confirmChatItems"');
  expect(vanView).not.toContain('침대 1개');
  expect(packedView).not.toContain('의자 2개');
});
