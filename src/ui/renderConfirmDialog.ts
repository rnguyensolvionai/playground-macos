// bloom-deps:

export function renderConfirmDialog(
  message: string,
  onConfirm: () => void,
  onCancel: () => void
): HTMLElement {
  const container = document.createElement('div');

  const overlay = document.createElement('div');
  overlay.className = 'detail-panel-overlay';
  overlay.addEventListener('click', () => {
    onCancel();
  });

  const dialog = document.createElement('div');
  dialog.className = 'confirm-dialog';

  const paragraph = document.createElement('p');
  paragraph.textContent = message;

  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'confirm-yes-btn';
  confirmBtn.textContent = 'Confirm';
  confirmBtn.addEventListener('click', () => {
    onConfirm();
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'confirm-no-btn';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.addEventListener('click', () => {
    onCancel();
  });

  dialog.appendChild(paragraph);
  dialog.appendChild(confirmBtn);
  dialog.appendChild(cancelBtn);

  container.appendChild(overlay);
  container.appendChild(dialog);

  return container;
}