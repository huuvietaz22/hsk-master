/** Để trình soạn thảo và bộ gõ tiếng Trung xử lý phím trước ứng dụng. */
export function blocksStudyShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.keyCode === 229 || event.altKey || event.shiftKey) return true;
  const target = event.target;
  return target instanceof HTMLElement && (target.isContentEditable || !!target.closest(
    'input, textarea, select, [role="textbox"], [role="combobox"], [role="searchbox"], [role="switch"], [role="spinbutton"]',
  ));
}

export function dialogIsOpen() {
  return !!document.querySelector('dialog[open], [role="dialog"]:not([hidden]), [role="alertdialog"]:not([hidden])');
}
