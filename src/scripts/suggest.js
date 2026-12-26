// Sends the "Suggest a game" form to Formspree without leaving the page.
// Without JavaScript the form still posts, and Formspree shows its own thank-you page.
const form = document.querySelector('[data-suggest]');

if (form) {
  const button = form.querySelector('button[type="submit"]');
  const sent = form.querySelector('[data-sent]');
  const failed = form.querySelector('[data-failed]');
  const label = button.textContent;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    data.set('_subject', `Game suggestion: ${data.get('game')}`);
    button.disabled = true;
    button.textContent = form.dataset.sending;
    sent.hidden = true;
    failed.hidden = true;
    try {
      const response = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(String(response.status));
      form.reset();
      sent.hidden = false;
    } catch {
      failed.hidden = false;
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}
