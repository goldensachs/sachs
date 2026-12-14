/* ---------------------------------------------------
   Goldman Sachs — deposit funds

   Two top-up routes on one screen. Each opens a dialog:

   · Bitcoin — placeholder QR, the deposit address with a
     copy button, then an amount.
   · Card — amount, name on card, CVV and expiry.

   Nothing is credited immediately: both flows run a short
   processing animation and end on a "transaction in
   process" message, because the money has not settled.
--------------------------------------------------- */

(function () {
  'use strict';

  const data = window.BrooksData;

  if (!data.session.isActive()) {
    return;
  }

  /* ---------- Shared helpers ---------- */

  // Accepts "25", "25.5", "25.50", "$25.00" or "1,250.00" and returns a number,
  // or null when the text isn't a usable amount.
  function parseAmount(value) {
    const cleaned = value.trim().replace(/[$,\s]/g, '');

    if (!/^\d{1,7}(\.\d{1,2})?$/.test(cleaned)) {
      return null;
    }

    const amount = Number(cleaned);
    return amount > 0 ? amount : null;
  }

  const HOME_URL = 'dashboard.html';
  const PROCESSING_MS = 1600;
  const RETURN_MS = 3000;

  function goHome() {
    window.location.href = HOME_URL;
  }

  function clearTimer(flow, name) {
    if (flow[name]) {
      window.clearTimeout(flow[name]);
      flow[name] = null;
    }
  }

  function flowFor(name) {
    return {
      dialog: document.getElementById(name + '-dialog'),
      area: document.getElementById(name + '-form-area'),
      form: document.getElementById(name + '-form'),
      status: document.getElementById(name + '-status'),
      loading: document.getElementById(name + '-loading'),
      done: document.getElementById(name + '-done'),
      error: document.getElementById(name + '-error'),
      timer: null,
      returnTimer: null
    };
  }

  function clearError(flow) {
    flow.error.hidden = true;
    flow.error.textContent = '';
  }

  function showError(flow, field, message) {
    field.setAttribute('aria-invalid', 'true');
    flow.error.textContent = message;
    flow.error.hidden = false;
    field.focus();
  }

  function resetFlow(flow) {
    clearTimer(flow, 'timer');
    clearTimer(flow, 'returnTimer');

    flow.form.reset();
    flow.form.querySelectorAll('[aria-invalid]').forEach(function (input) {
      input.removeAttribute('aria-invalid');
    });

    clearError(flow);
    flow.area.hidden = false;
    flow.status.hidden = true;
    flow.loading.hidden = false;
    flow.done.hidden = true;
  }

  function startProcessing(flow) {
    flow.area.hidden = true;
    flow.status.hidden = false;
    flow.loading.hidden = false;
    flow.done.hidden = true;

    flow.timer = window.setTimeout(function () {
      flow.loading.hidden = true;
      flow.done.hidden = false;
      flow.timer = null;

      const doneButton = flow.done.querySelector('button');

      if (doneButton) {
        doneButton.focus();
      }

      // The confirmation is the last step, so head back to the overview.
      flow.returnTimer = window.setTimeout(goHome, RETURN_MS);
    }, PROCESSING_MS);
  }

  document.querySelectorAll('[data-close]').forEach(function (button) {
    button.addEventListener('click', function () {
      const dialog = button.closest('dialog');

      if (dialog) {
        dialog.close();
      }
    });
  });

  // The Done button on the confirmation goes straight back to the overview.
  document.querySelectorAll('[data-finish]').forEach(function (button) {
    button.addEventListener('click', goHome);
  });

  /* ---------- Bitcoin ---------- */

  const bitcoin = flowFor('bitcoin');
  const bitcoinAmount = document.getElementById('bitcoin-amount');
  const bitcoinAddress = document.getElementById('bitcoin-address');
  const copyButton = document.getElementById('copy-address');

  bitcoinAddress.value = data.bitcoinAddress;

  document.getElementById('bitcoin-option').addEventListener('click', function () {
    resetFlow(bitcoin);
    bitcoin.dialog.showModal();
    bitcoinAmount.focus();
  });

  bitcoinAmount.addEventListener('input', function () {
    bitcoinAmount.removeAttribute('aria-invalid');
    clearError(bitcoin);
  });

  copyButton.addEventListener('click', function () {
    const address = bitcoinAddress.value;

    const acknowledge = function () {
      copyButton.textContent = 'Copied';
      window.setTimeout(function () {
        copyButton.textContent = 'Copy';
      }, 1600);
    };

    const fallback = function () {
      bitcoinAddress.focus();
      bitcoinAddress.select();

      try {
        document.execCommand('copy');
      } catch {
        // Nothing else to try; the address stays selected for a manual copy.
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(address).then(acknowledge, function () {
        fallback();
        acknowledge();
      });
      return;
    }

    fallback();
    acknowledge();
  });

  bitcoin.form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearError(bitcoin);

    if (parseAmount(bitcoinAmount.value) === null) {
      showError(bitcoin, bitcoinAmount, 'Enter an amount like 25 or 25.00.');
      return;
    }

    startProcessing(bitcoin);
  });

  /* ---------- Card ---------- */

  const card = flowFor('card');
  const cardAmount = document.getElementById('card-amount');
  const cardName = document.getElementById('card-name');
  const cardCvv = document.getElementById('card-cvv');
  const cardExpiry = document.getElementById('card-expiry');

  document.getElementById('card-option').addEventListener('click', function () {
    resetFlow(card);
    card.dialog.showModal();
    cardAmount.focus();
  });

  [cardAmount, cardName, cardCvv, cardExpiry].forEach(function (input) {
    input.addEventListener('input', function () {
      input.removeAttribute('aria-invalid');
      clearError(card);
    });
  });

  // Keep the security code numeric.
  cardCvv.addEventListener('input', function () {
    cardCvv.value = cardCvv.value.replace(/\D/g, '').slice(0, 4);
  });

  // Insert the slash as the expiry is typed, so it reads MM/YY.
  cardExpiry.addEventListener('input', function () {
    const digits = cardExpiry.value.replace(/\D/g, '').slice(0, 4);
    cardExpiry.value = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
  });

  function cardProblem() {
    if (parseAmount(cardAmount.value) === null) {
      return { field: cardAmount, message: 'Enter an amount like 25 or 25.00.' };
    }

    const name = cardName.value.trim();

    if (name.length < 2 || !/[A-Za-z]/.test(name)) {
      return { field: cardName, message: 'Enter the name printed on the card.' };
    }

    if (!/^\d{3,4}$/.test(cardCvv.value.trim())) {
      return { field: cardCvv, message: 'CVV is the 3 or 4 digits on the card.' };
    }

    const expiry = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(cardExpiry.value.trim());

    if (!expiry) {
      return { field: cardExpiry, message: 'Enter the expiry date as MM/YY.' };
    }

    const month = Number(expiry[1]);
    const year = 2000 + Number(expiry[2]);
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    if (year < currentYear || (year === currentYear && month < currentMonth)) {
      return { field: cardExpiry, message: 'That card has expired.' };
    }

    return null;
  }

  card.form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearError(card);

    const problem = cardProblem();

    if (problem) {
      showError(card, problem.field, problem.message);
      return;
    }

    startProcessing(card);
  });

  /* ---------- Housekeeping ---------- */

  // A dialog closed mid-animation shouldn't fire its timers later.
  [bitcoin, card].forEach(function (flow) {
    flow.dialog.addEventListener('close', function () {
      clearTimer(flow, 'timer');
      clearTimer(flow, 'returnTimer');
    });
  });
})();
