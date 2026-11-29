export function createStepper(count, onChange) {
  let index = 0;
  const goTo = (i) => {
    const next = Math.min(Math.max(i, 0), count - 1);
    if (next === index) return;
    index = next;
    onChange(index);
  };
  return {
    next: () => goTo(index + 1),
    prev: () => goTo(index - 1),
    goTo,
    get index() {
      return index;
    },
  };
}
