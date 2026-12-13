const phoneDigits = (value) => (typeof value === 'string' ? value.trim().replace(/[ -]/g, '') : '');

const phoneOK = ({ phone }) => /^010\d{8}$/.test(phoneDigits(phone));

const phoneLabel = (value) => phoneDigits(value).replace(/^(010)(\d{4})(\d{4})$/, '$1-$2-$3');

const phoneHint = '010부터 11자리예요.';

export { phoneDigits, phoneHint, phoneLabel, phoneOK };
