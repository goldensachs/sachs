/* ---------------------------------------------------
   Goldman Sachs — sign in

   Validates the form, then checks the entered details
   against the single demo account in data.js. On success
   the session is stored and the browser moves on to the
   dashboard.
--------------------------------------------------- */

(function () {
  'use strict';

  const data = window.BrooksData;

  // Already signed in? Skip straight to the dashboard.
  if (data.session.isActive()) {
    window.location.replace('dashboard.html');
    return;
  }

  const ACCOUNT_PATTERN = /^\d{10}$/;
  const SUBMIT_DELAY_MS = 600;

  const form = document.querySelector('.login-form');
  const accountInput = document.getElementById('acct');
  const passwordInput = document.getElementById('pw');
  const rememberInput = document.getElementById('remember');
  const passwordToggle = document.getElementById('pw-toggle');
  const submitButton = form.querySelector('.btn-primary');
  const formError = document.getElementById('form-error');

  const forgotButton = document.getElementById('forgot-password');
  const createButton = document.getElementById('create-account');
  const forgotNote = document.getElementById('forgot-note');
  const createNote = document.getElementById('create-note');

  // Password resets and new accounts are handled by the support team for now.
  forgotButton.addEventListener('click', function () {
    createNote.hidden = true;
    forgotNote.hidden = false;
  });

  createButton.addEventListener('click', function () {
    forgotNote.hidden = true;
    createNote.hidden = false;
  });

  /* ---------- Validation errors ---------- */

  function fieldError(input) {
    return document.getElementById(input.id + '-error');
  }

  function showFieldError(input, message) {
    input.setAttribute('aria-invalid', 'true');
    fieldError(input).textContent = message;
  }

  function clearFieldError(input) {
    input.removeAttribute('aria-invalid');
    fieldError(input).textContent = '';
  }

  function showFormError(message) {
    formError.textContent = message;
    formError.hidden = false;
  }

  function clearFormError() {
    formError.textContent = '';
    formError.hidden = true;
  }

  // Returns the first invalid field, or null when the form is valid.
  function validate() {
    const account = accountInput.value.trim();
    const password = passwordInput.value;
    let firstInvalid = null;

    clearFieldError(accountInput);
    clearFieldError(passwordInput);

    if (account === '') {
      showFieldError(accountInput, 'Enter your account number.');
      firstInvalid = firstInvalid || accountInput;
    } else if (!ACCOUNT_PATTERN.test(account)) {
      showFieldError(accountInput, 'Account numbers are ten digits.');
      firstInvalid = firstInvalid || accountInput;
    }

    if (password === '') {
      showFieldError(passwordInput, 'Enter your password.');
      firstInvalid = firstInvalid || passwordInput;
    }

    return firstInvalid;
  }

  /* ---------- Busy state ---------- */

  function setBusy(busy) {
    submitButton.setAttribute('aria-busy', String(busy));
    submitButton.disabled = busy;
    accountInput.disabled = busy;
    passwordInput.disabled = busy;
    rememberInput.disabled = busy;
    passwordToggle.disabled = busy;
    submitButton.textContent = busy ? 'Signing in…' : 'Sign in';
  }

  /* ---------- Events ---------- */

  [accountInput, passwordInput].forEach(function (input) {
    input.addEventListener('input', function () {
      clearFieldError(input);
      clearFormError();
    });
  });

  passwordToggle.addEventListener('click', function () {
    const isHidden = passwordInput.type === 'password';

    passwordInput.type = isHidden ? 'text' : 'password';
    passwordToggle.setAttribute('aria-pressed', String(isHidden));
    passwordToggle.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
    passwordToggle.textContent = isHidden ? 'Hide' : 'Show';
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearFormError();

    const firstInvalid = validate();

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    setBusy(true);

    window.setTimeout(function () {
      const account = accountInput.value.trim();

      if (data.authenticate(account, passwordInput.value)) {
        data.session.start(rememberInput.checked);
        window.location.href = 'dashboard.html';
        return;
      }

      setBusy(false);
      passwordInput.value = '';
      showFormError('That account number and password don’t match. Please try again.');
      passwordInput.focus();
    }, SUBMIT_DELAY_MS);
  });
})();
