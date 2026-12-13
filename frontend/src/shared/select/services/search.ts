function compact(text: string) {
  return text.toLowerCase().replace(/[\s()·-]/g, '');
}

export function optionSearch(query: string) {
  const words = query.trim().split(/\s+/).map(compact).filter(Boolean);
  return {
    active: words.length > 0,
    matches: (label: string) => {
      const text = compact(label);
      return words.every(word => text.includes(word));
    },
  };
}
