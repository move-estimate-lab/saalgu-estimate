const key = 'staffKey';
export const staffCredential = {
  read: () => sessionStorage.getItem(key) || '',
  save: (value: string) => sessionStorage.setItem(key, value),
  clear: () => sessionStorage.removeItem(key),
};
