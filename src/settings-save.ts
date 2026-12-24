/** Run Foundry's normal form handler even when another click listener cancels the default action. */
export function bindSettingsSave(root: HTMLElement): void {
  const button = root.querySelector<HTMLButtonElement>('button[type="submit"]');
  button?.addEventListener('click', event => {
    event.preventDefault();
    const form = button.form;
    if (!form) {
      ui.notifications?.error('The settings form is unavailable. Reopen this window.');
      return;
    }
    const invalid = form.querySelector<HTMLInputElement>('input:invalid, select:invalid');
    if (invalid && (!invalid.getClientRects().length || invalid.closest('[inert]'))) {
      ui.notifications?.error((invalid.getAttribute('aria-label') || invalid.name || 'Setting') + ': ' + invalid.validationMessage);
    }
    form.requestSubmit(button);
  });
}
