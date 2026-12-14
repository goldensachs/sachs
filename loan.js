/* ---------------------------------------------------
   Goldman Sachs — loan application

   Validates the application form field by field, then
   replaces the form with a processing screen that states
   the application is in process and will be disbursed if
   accepted. Nothing is submitted anywhere: there is no
   backend in this demo.
--------------------------------------------------- */

(function () {
  'use strict';

  const data = window.BrooksData;

  if (!data.session.isActive()) {
    return;
  }

  const form = document.getElementById('loan-form');
  const intro = document.getElementById('loan-intro');
  const result = document.getElementById('loan-result');
  const resultTitle = document.getElementById('loan-result-title');
  const backLink = document.getElementById('loan-back');

  const nameInput = document.getElementById('loan-name');
  const typeInput = document.getElementById('loan-type');
  const addressInput = document.getElementById('loan-address');
  const tokenInput = document.getElementById('loan-token');
  const phoneInput = document.getElementById('loan-phone');
  const incomeInput = document.getElementById('loan-income');
  const emailInput = document.getElementById('loan-email');
  const occupationInput = document.getElementById('loan-occupation');
  const reasonInput = document.getElementById('loan-reason');

  /* ---------- Dropdown options ---------- */

  function fillSelect(select, options) {
    options.forEach(function (label) {
      const option = document.createElement('option');
      option.value = label;
      option.textContent = label;
      select.append(option);
    });
  }

  fillSelect(typeInput, data.loanTypes);
  fillSelect(incomeInput, data.incomeRanges);

  /* ---------- Validation ---------- */

  const checks = [
    {
      input: nameInput,
      error: document.getElementById('loan-name-error'),
      message: function () {
        const value = nameInput.value.trim();
        return value.length >= 2 && /[A-Za-z]/.test(value) ? '' : 'Enter your full name.';
      }
    },
    {
      input: typeInput,
      error: document.getElementById('loan-type-error'),
      message: function () {
        return typeInput.value === '' ? 'Select a loan type.' : '';
      }
    },
    {
      input: addressInput,
      error: document.getElementById('loan-address-error'),
      message: function () {
        return addressInput.value.trim().length >= 5 ? '' : 'Enter your residential address.';
      }
    },
    {
      input: tokenInput,
      error: document.getElementById('loan-token-error'),
      message: function () {
        const value = tokenInput.value.trim();

        if (value === '') {
          return 'Enter your registration token.';
        }

        return /^[A-Za-z0-9-]{4,32}$/.test(value)
          ? ''
          : 'Registration tokens are 4 to 32 letters, numbers or dashes.';
      }
    },
    {
      input: phoneInput,
      error: document.getElementById('loan-phone-error'),
      message: function () {
        const digits = phoneInput.value.replace(/\D/g, '');
        return digits.length >= 7 && digits.length <= 15
          ? ''
          : 'Enter a phone number with 7 to 15 digits.';
      }
    },
    {
      input: incomeInput,
      error: document.getElementById('loan-income-error'),
      message: function () {
        return incomeInput.value === '' ? 'Select your annual income range.' : '';
      }
    },
    {
      input: emailInput,
      error: document.getElementById('loan-email-error'),
      message: function () {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailInput.value.trim())
          ? ''
          : 'Enter a valid email address.';
      }
    },
    {
      input: occupationInput,
      error: document.getElementById('loan-occupation-error'),
      message: function () {
        return occupationInput.value.trim().length >= 2 ? '' : 'Enter your occupation.';
      }
    },
    {
      input: reasonInput,
      error: document.getElementById('loan-reason-error'),
      message: function () {
        const value = reasonInput.value.trim();

        if (value.length < 5) {
          return 'Add a short note about why you need the loan.';
        }

        return value.length > 300 ? 'Keep the note under 300 characters.' : '';
      }
    }
  ];

  // Clear a field's error as soon as the user edits it again.
  checks.forEach(function (check) {
    function clear() {
      check.input.removeAttribute('aria-invalid');
      check.error.textContent = '';
    }

    check.input.addEventListener('input', clear);
    check.input.addEventListener('change', clear);
  });

  function firstInvalidField() {
    let first = null;

    checks.forEach(function (check) {
      check.error.textContent = '';

      const message = check.message();

      if (message) {
        check.input.setAttribute('aria-invalid', 'true');
        check.error.textContent = message;

        if (!first) {
          first = check.input;
        }
      } else {
        check.input.removeAttribute('aria-invalid');
      }
    });

    return first;
  }

  /* ---------- Submission ---------- */

  function showProcessing() {
    intro.hidden = true;
    form.hidden = true;
    result.hidden = false;
    backLink.hidden = true;

    window.scrollTo(0, 0);
    resultTitle.focus();

    window.setTimeout(function () {
      backLink.hidden = false;
    }, 2000);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const invalid = firstInvalidField();

    if (invalid) {
      invalid.focus();
      return;
    }

    showProcessing();
  });
})();
