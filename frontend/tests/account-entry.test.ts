import { requiredConsent } from '../src/features/contact/services/required-consent';
import { contactIssues } from '../src/features/contact/services/issues';
import { afterEach, expect, it, vi } from 'vitest';
import { createAccountLogin, createServerAccountLogin } from '../src/features/account/query/login';
import { clearAccountDefaults } from '../src/entities/contact/model/contact-defaults';
import { applyEntryContact } from '../src/features/contact/services/entry-contact';
import { changeContactValue } from '../src/entities/contact/model/verification';
import { resumeCallback, reusableContact } from '../src/features/consultation/consultation-draft';
import { submission } from '../src/features/consultation/adapter/submission';
import { sessionContactValue } from '../src/features/draft/adapter/session-contact';

afterEach(() => vi.unstubAllGlobals());
it('cancelled authorization never reads account details', async () => {
  const readSession = vi.fn();
  const login = createAccountLogin({
    authorize: async () => 'cancelled',
    readSession,
    contactFromSession: () => ({}),
  });
  expect(await login(new AbortController().signal)).toBeNull();
  expect(readSession).not.toHaveBeenCalled();
});
it('server adapter confirms the same-origin cookie session and maps only permitted profile fields', async () => {
  vi.stubGlobal('location', { origin: 'https://estimate.invalid' });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ account_name: '계정 이름', extra: 'unrelated' }))
    .mockResolvedValueOnce(new Response(null, { status: 401 }));
  vi.stubGlobal('fetch', fetch);
  const login = createServerAccountLogin({
    authorize: async () => 'completed',
    sessionPath: '/session-test',
    contactFromSession: (raw) => ({ name: (raw as { account_name: string }).account_name }),
  });
  const signal = new AbortController().signal;
  expect(await login(signal)).toEqual({ name: '계정 이름' });
  expect(fetch.mock.calls[0][0].pathname).toBe('/session-test');
  expect(fetch.mock.calls[0][1]).toMatchObject({
    credentials: 'same-origin',
    cache: 'no-store',
    signal,
  });
  await expect(login(signal)).rejects.toThrow();
});
it('closing during authorization prevents a late result from reading the session', async () => {
  const task = new AbortController();
  const readSession = vi.fn();
  const login = createAccountLogin({
    authorize: async () => {
      task.abort();
      return 'completed';
    },
    readSession,
    contactFromSession: () => ({}),
  });
  await expect(login(task.signal)).rejects.toThrow();
  expect(readSession).not.toHaveBeenCalled();
});
it('does not overwrite directly entered fields, claim verification or grant consent', () => {
  const draft = { name: '직접 입력', consents: { partner: true }, demoVerified: false };
  applyEntryContact(draft, { name: '계정', phone: '010-1111-2222' });
  expect(draft).toMatchObject({ name: '직접 입력', phone: '01011112222', demoVerified: false });
  expect(draft.consents).toBeUndefined();
  draft.consents = { partner: true };
  applyEntryContact(draft, { name: '다른 계정', phone: '01033334444' });
  expect(draft).toMatchObject({ name: '직접 입력', phone: '01011112222', consents: { partner: true } });
  const cleared = { name: '', phone: '' };
  expect(applyEntryContact(cleared, { name: '계정', phone: '01011112222' })).toBe(false);
  expect(cleared).toEqual({ name: '', phone: '' });
  const empty = {};
  applyEntryContact(empty, { phone: 'invalid' });
  expect(empty).toEqual({});
});

it('restoring an old session cannot overwrite a newer login', async () => {
  const { currentProfile } = await import('../src/features/account/model/current-profile');
  let finish!: (value: null) => void;
  const pending = currentProfile.restore(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  currentProfile.set({ name: '현재 계정' });
  finish(null);
  await pending;
  expect(currentProfile.read()?.name).toBe('현재 계정');
  currentProfile.set(null);
});

it('필수 동의 일부만 선택한 초안은 제출할 수 없고 전체 선택도 마케팅 값을 바꾸지 않는다', () => {
  const contact = { name: '신청자', phone: '01012345678' };
  const partial = { contact: true, partner: false, marketing: true };
  expect(requiredConsent.state(partial)).toEqual({ checked: false, partial: true });
  expect(contactIssues({ ...contact, consents: partial }).map(issue => issue.field)).toContain('consent');
  const selected = requiredConsent.select(partial, true);
  expect(requiredConsent.state(selected)).toEqual({ checked: true, partial: false });
  expect(contactIssues({ ...contact, consents: selected })).toEqual([]);
  expect(requiredConsent.select(selected, false)).toEqual({ contact: false, partner: false, marketing: true });
  expect(partial.partner).toBe(false);
});

it('계정 기본값과 연결된 인증은 복사한 초안과 편집 이력을 통해 남지 않는다', () => {
  const contact = { name: '자동 입력', phone: '01000000000' };
  const data = { requestNote: '메모 유지' };
  applyEntryContact(data, contact);
  Object.assign(data, { demoVerified: true, verification: 'sms', consents: { partner: true } });
  const callback = resumeCallback({}, { data, base: {} });
  expect(reusableContact({}, callback)).toEqual({});
  const edit = structuredClone(data);
  const stored = JSON.parse(JSON.stringify({d:data, callback, pages:[{edit:{data:edit}}]}, sessionContactValue));
  expect(stored.d).toEqual({ requestNote: '메모 유지' });
  expect(stored.callback.data).toEqual(stored.d);
  expect(stored.pages[0].edit.data).toEqual(stored.d);
  expect(submission(data)).toMatchObject(contact);
  expect(submission(data)).not.toHaveProperty('phoneFromAccount');
  expect(submission(data)).not.toHaveProperty('nameFromAccount');
  clearAccountDefaults(callback.data);
  expect(callback.data).toEqual(stored.d);
  expect(data).toMatchObject(contact);
});

it('계정과 같은 번호를 다시 쓰거나 일부러 비워도 직접 편집한 값은 유지한다', () => {
  for (const value of ['01000000000', '01012340000', '']) {
    const data = {};
    const contact = { name: '자동 입력', phone: '01000000000' };
    applyEntryContact(data, contact);
    changeContactValue(data, 'phone', value);
    expect(JSON.parse(JSON.stringify(data, sessionContactValue))).toEqual({phone:value});
    clearAccountDefaults(data);
    expect(data).toEqual({phone:value});
    applyEntryContact(data, contact);
    expect(data).toMatchObject({name:contact.name,phone:value});
  }
});
