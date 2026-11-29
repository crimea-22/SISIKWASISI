'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const API = String(window.GOODWILL_API || '').replace(/\/+$/, '');
  const form = $('giveForm'), formCard = $('formCard'), statusCard = $('statusCard');
  const errorEl = $('error'), submit = $('submit');
  let pollTimer = null;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  const configured = /^https:\/\/[^/]+$/.test(API) && !API.includes('YOUR-SITE-NAME');
  if (!configured) {
    showError('This site is not connected to its payment service yet (set GOODWILL_API in config.js).');
    submit.disabled = true;
  }

  function normalizePhone(v) {
    const m = /^(?:254|0)?([17]\d{8})$/.exec(String(v).replace(/[\s\-()+]/g, ''));
    return m ? '254' + m[1] : null;
  }

  function showError(msg) { errorEl.textContent = msg; errorEl.hidden = !msg; }

  document.querySelectorAll('#chips button').forEach((b) => {
    b.addEventListener('click', () => { $('amount').value = b.dataset.amount; if (configured) showError(''); });
  });

  function showStatus(kind, title, text, canRetry) {
    formCard.hidden = true;
    statusCard.hidden = false;
    $('statusIcon').textContent = { wait: '📲', ok: '💚', bad: '⚠️' }[kind];
    $('statusTitle').textContent = title;
    $('statusText').textContent = text;
    $('again').hidden = !canRetry;
  }

  $('again').addEventListener('click', () => {
    clearInterval(pollTimer);
    statusCard.hidden = true;
    formCard.hidden = false;
    submit.disabled = !configured;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!configured) return;
    showError('');

    const phone = normalizePhone($('phone').value);
    const amount = Number($('amount').value);
    if (!phone) return showError('Enter a valid Safaricom number, e.g. 0712345678.');
    if (!Number.isInteger(amount) || amount < 1) return showError('Enter a whole amount of 1 shilling or more.');
    if (!$('consent').checked) return showError('Please tick the box to accept the Terms and Privacy Notice.');

    submit.disabled = true;
    try {
      const res = await fetch(API + '/api/donate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, amount, consent: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { submit.disabled = false; return showError(data.error || 'Something went wrong. Please try again.'); }

      showStatus('wait', 'Check your phone', 'An M-Pesa prompt for KES ' + amount.toLocaleString('en-KE') + ' has been sent. Enter your PIN on the prompt to give, or ignore it to cancel.', false);
      poll(data.checkoutRequestId);
    } catch (_) {
      submit.disabled = false;
      showError('No connection. Please check your internet and try again.');
    }
  });

  function poll(id) {
    const started = Date.now();
    clearInterval(pollTimer);
    pollTimer = setInterval(async () => {
      if (Date.now() - started > 120000) {
        clearInterval(pollTimer);
        return showStatus('bad', 'We did not get a confirmation', 'If you were charged you will receive an M-Pesa SMS. Otherwise no money was taken.', true);
      }
      try {
        const res = await fetch(API + '/api/status/' + encodeURIComponent(id));
        if (!res.ok) return;
        const d = await res.json();
        if (d.status === 'success') {
          clearInterval(pollTimer);
          showStatus('ok', 'Thank you for your kindness', d.receipt ? 'Your gift was received. M-Pesa receipt: ' + d.receipt : 'Your gift was received.', false);
        } else if (d.status === 'cancelled') {
          clearInterval(pollTimer);
          showStatus('bad', 'Cancelled', 'No money was taken. You are welcome to give any time you wish.', true);
        } else if (d.status === 'failed') {
          clearInterval(pollTimer);
          showStatus('bad', 'Payment did not go through', 'No money was taken (for example the wrong PIN, low balance or a timeout). You can try again.', true);
        }
      } catch (_) { /* keep polling */ }
    }, 3000);
  }

  if (configured) {
    fetch(API + '/api/stats').then((r) => r.json()).then((s) => {
      if (s && s.count > 0) {
        $('stats').textContent = s.count + ' kind gifts so far, totalling KES ' + s.total.toLocaleString('en-KE') + '.';
        $('stats').hidden = false;
      }
    }).catch(() => {});
  }
})();
