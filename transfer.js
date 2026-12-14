/* ---------------------------------------------------
   Goldman Sachs — transfer funds

   The standalone payout flow: choose a method, fill in
   the details, then return to the overview with the new
   balance and transaction in place.

   Opened from the dashboard's Withdraw button
   (transfer.html?type=withdraw) and from the side menu's
   Transfer funds link (transfer.html). The wording adapts
   to whichever way the page was reached.
--------------------------------------------------- */

(function () {
  'use strict';

  const data = window.BrooksData;

  if (!data.session.isActive()) {
    return;
  }

  const account = data.account;
  const isWithdraw = new URLSearchParams(window.location.search).get('type') === 'withdraw';
  const verb = isWithdraw ? 'Withdraw' : 'Transfer';

  /* ---------- Wording that follows the entry point ---------- */

  document.title = 'Goldman Sachs – ' + verb + ' Funds';

  const submitButton = document.getElementById('transfer-submit');

  document.getElementById('transfer-title').textContent = verb + ' funds';
  document.getElementById('transfer-intro').textContent = isWithdraw
    ? 'Choose how you would like to receive the money.'
    : 'Move money out of your account to a bank, another Goldman Sachs member, or with Zelle.';
  document.getElementById('transfer-available').textContent = data.formatCurrency(account.balance);
  submitButton.textContent = verb;

  /* ---------- Elements ---------- */

  const form = document.getElementById('transfer-form');
  const formTitle = document.getElementById('transfer-form-title');
  const formHint = document.getElementById('transfer-form-hint');
  const errorBox = document.getElementById('transfer-error');

  const introBlock = document.getElementById('transfer-intro-block');
  const balanceLine = document.getElementById('transfer-balance');
  const methodsSection = document.getElementById('transfer-methods');
  const resultSection = document.getElementById('transfer-result');
  const loadingView = document.getElementById('transfer-loading');
  const failedView = document.getElementById('transfer-failed');
  const resultTitle = document.getElementById('transfer-result-title');

  const bankSelect = document.getElementById('bank-select');
  const bankField = document.getElementById('bank-field');
  const bankName = document.getElementById('bank-name');
  const bankAccount = document.getElementById('bank-account');
  const bankRouting = document.getElementById('bank-routing');
  const bankDetailFields = [
    document.getElementById('bank-name-field'),
    document.getElementById('bank-account-field'),
    document.getElementById('bank-routing-field')
  ];
  const recipientField = document.getElementById('recipient-field');
  const recipientAccount = document.getElementById('recipient');
  const zelleField = document.getElementById('zelle-field');
  const zelleRecipient = document.getElementById('zelle-recipient');
  const amountInput = document.getElementById('transfer-amount');
  const methodButtons = Array.prototype.slice.call(document.querySelectorAll('.method'));

  const METHOD_LABELS = {
    bank: 'Direct bank transfer',
    electronic: 'Electronic transfer',
    zelle: 'Zelle'
  };

  const METHOD_HINTS = {
    bank: 'Choose the bank account the money should go to.',
    electronic: 'Send to another Goldman Sachs account.',
    zelle: 'Send using the recipient’s email address or phone number.'
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let method = null;

  data.banks.forEach(function (bank) {
    const option = document.createElement('option');
    option.value = bank;
    option.textContent = bank;
    bankSelect.append(option);
  });

  /* ---------- Helpers ---------- */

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

  function clearError() {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  function showError(field, message) {
    field.setAttribute('aria-invalid', 'true');
    errorBox.textContent = message;
    errorBox.hidden = false;
    field.focus();
  }

  function clearInvalid(input) {
    input.removeAttribute('aria-invalid');
  }

  /* ---------- Method selection ---------- */

  function selectMethod(nextMethod) {
    method = nextMethod;
    clearError();

    methodButtons.forEach(function (button) {
      const isSelected = button.dataset.method === nextMethod;

      button.classList.toggle('method--selected', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });

    formTitle.textContent = METHOD_LABELS[nextMethod];
    formHint.textContent = METHOD_HINTS[nextMethod];
    form.hidden = false;

    const isBank = nextMethod === 'bank';

    bankField.hidden = !isBank;
    bankDetailFields.forEach(function (field) {
      field.hidden = true;
    });
    recipientField.hidden = nextMethod !== 'electronic';
    zelleField.hidden = nextMethod !== 'zelle';

    let firstField = bankSelect;

    if (nextMethod === 'electronic') {
      firstField = recipientAccount;
    } else if (nextMethod === 'zelle') {
      firstField = zelleRecipient;
    } else {
      bankSelect.value = '';
      bankName.value = '';
    }

    form.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    firstField.focus({ preventScroll: true });
  }

  methodButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      selectMethod(button.dataset.method);
    });
  });

  // The bank name is filled from the selection, then the account fields open up.
  bankSelect.addEventListener('change', function () {
    const hasBank = bankSelect.value !== '';

    bankName.value = bankSelect.value;
    bankDetailFields.forEach(function (field) {
      field.hidden = !hasBank;
    });

    if (hasBank) {
      bankAccount.focus();
    }
  });

  [amountInput, bankAccount, bankRouting, recipientAccount, zelleRecipient].forEach(function (input) {
    input.addEventListener('input', function () {
      clearInvalid(input);
      clearError();
    });
  });

  /* ---------- Validation ---------- */

  function validate() {
    if (method === 'bank') {
      if (bankSelect.value === '') {
        return { ok: false, field: bankSelect, message: 'Select a bank.' };
      }

      if (!/^\d{6,17}$/.test(bankAccount.value.trim())) {
        return { ok: false, field: bankAccount, message: 'Account numbers are 6 to 17 digits.' };
      }

      if (!/^\d{9}$/.test(bankRouting.value.trim())) {
        return { ok: false, field: bankRouting, message: 'Routing numbers are nine digits.' };
      }
    } else if (method === 'electronic') {
      if (!/^\d{10}$/.test(recipientAccount.value.trim())) {
        return { ok: false, field: recipientAccount, message: 'Recipient account numbers are ten digits.' };
      }
    } else if (method === 'zelle') {
      const value = zelleRecipient.value.trim();
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      const isPhone = /^[\d()+\-.\s]{7,}$/.test(value);

      if (!isEmail && !isPhone) {
        return { ok: false, field: zelleRecipient, message: 'Enter an email address or phone number.' };
      }
    }

    const amount = parseAmount(amountInput.value);

    if (amount === null) {
      return { ok: false, field: amountInput, message: 'Enter an amount like 25 or 25.00.' };
    }

    if (amount > account.balance) {
      return { ok: false, field: amountInput, message: 'That is more than your available balance.' };
    }

    return { ok: true, amount: amount };
  }

  /* ---------- Submit ---------- */

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearError();

    if (!method) {
      return;
    }

    const problem = validate();

    if (!problem.ok) {
      showError(problem.field, problem.message);
      return;
    }

    showFailure();
  });

  // Transfers never go through in this demo, so no money leaves the account.
  function showFailure() {
    introBlock.hidden = true;
    balanceLine.hidden = true;
    methodsSection.hidden = true;
    form.hidden = true;
    resultSection.hidden = false;
    loadingView.hidden = false;
    failedView.hidden = true;

    window.scrollTo(0, 0);

    window.setTimeout(function () {
      loadingView.hidden = true;
      failedView.hidden = false;
      resultTitle.focus();
    }, 1600);
  }
})();
