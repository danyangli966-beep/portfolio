function switchOptions(group, update) {
  const buttons = document.querySelectorAll(group + ' .option');
  function select(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    update(index);
  }
  buttons.forEach((button, i) => button.onclick = () => select(i));
  select(0);
  return select;
}
