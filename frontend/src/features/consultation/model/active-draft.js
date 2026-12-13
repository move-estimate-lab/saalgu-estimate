export const consultationDraft = {
  session: undefined,
  get data() {
    return this.session?.data;
  },
};
