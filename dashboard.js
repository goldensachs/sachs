/* ---------------------------------------------------
   Goldman Sachs — account overview

   Fills the page with the signed-in demo user's details
   and renders the transaction history. Deposits and
   transfers live on their own screens, linked from the
   balance card.

   The inline guard in dashboard.html has already sent
   signed-out visitors back to the sign-in screen.
--------------------------------------------------- */

(function () {
  'use strict';

  const data = window.BrooksData;

  if (!data.session.isActive()) {
    return;
  }

  const user = data.user;
  const account = data.account;

  const balanceAmount = document.getElementById('balance-amount');
  const transactionList = document.getElementById('transaction-list');
  const transactionsNote = document.getElementById('transactions-note');

  /* ---------- Account details ---------- */

  document.getElementById('user-first-name').textContent = user.firstName;
  document.getElementById('account-holder').textContent = data.profile.holder;
  document.getElementById('account-bank').textContent = data.profile.bankName;
  document.getElementById('account-type').textContent = data.profile.type;
  document.getElementById('account-number').textContent = data.profile.number;
  document.getElementById('account-state').textContent = data.profile.state;

  /* ---------- Rendering ---------- */

  function renderBalance() {
    balanceAmount.textContent = data.formatCurrency(account.balance);
  }

  function renderTransactions() {
    const transactions = account.transactions;

    transactionList.textContent = '';

    transactions.forEach(function (transaction) {
      const item = document.createElement('li');
      item.className = 'transaction';

      const info = document.createElement('div');

      const description = document.createElement('p');
      description.className = 'transaction__description';
      description.textContent = transaction.description;

      const date = document.createElement('p');
      date.className = 'transaction__date';

      const time = document.createElement('time');
      time.dateTime = transaction.date;
      time.textContent = data.formatDate(transaction.date);
      date.append(time);

      const amount = document.createElement('p');
      amount.className = 'transaction__amount';
      if (transaction.amount > 0) {
        amount.classList.add('transaction__amount--credit');
      }
      amount.textContent = data.formatSignedAmount(transaction.amount);

      info.append(description, date);
      item.append(info, amount);
      transactionList.append(item);
    });

    const oldest = transactions[transactions.length - 1];

    transactionsNote.textContent = oldest
      ? `Activity since ${data.formatDate(oldest.date)} · ${transactions.length} transactions`
      : 'No activity yet.';
  }

  renderBalance();
  renderTransactions();
})();
