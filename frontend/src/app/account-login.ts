import { createAccountAccess } from '../features/account/query/login';

// Replace this client with the host's session/read, sign-in and profile mapping functions.
const sessionKey = 'saalgu.demoAccount';
const demoContact = { name: '살구 고객', phone: '01000000000' };
export const entryAccount = {
  buttonLabel: '임시 계정으로 로그인',
  description: '상담에 사용할 이름과 전화번호를 불러와요.',
  ...createAccountAccess({
    async readSession() {
      return sessionStorage.getItem(sessionKey) === 'active' ? demoContact : null;
    },
    async authorize() {
      sessionStorage.setItem(sessionKey, 'active');
      return 'completed';
    },
    async endSession() {
      sessionStorage.removeItem(sessionKey);
    },
    contactFromSession: (session) => session,
  }),
};
