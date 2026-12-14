/* ---------------------------------------------------
   Goldman Sachs — demo data, account state & helpers

   This file is the single source of truth for the demo.
   There is no server and no database: the account below
   is the only one that can sign in, and its details start
   as fixed values.

   Transactions are seeded relative to today, so the list
   always reaches back about nine months instead of going
   stale. The seeded amounts add up to the seeded balance.

   Deposits and withdrawals made on the dashboard update
   the balance and the list together, and are kept in
   sessionStorage for the life of the tab.

   Loaded as a classic script (rather than an ES module)
   so the pages still work when opened directly from disk,
   where module loading is blocked.
--------------------------------------------------- */

(function () {
  'use strict';

  const SESSION_KEY = 'brooksBussing.session';
  // Versioned so a tab that stored earlier demo data starts from the new seed
  // instead of showing an out-of-date balance.
  const ACTIVITY_KEY = 'brooksBussing.activity.v2';

  const user = {
    accountNumber: '3001731127',
    password: 'brooks2026', // demo only — never ship real passwords in front-end code
    firstName: 'Samtest',
    lastName: 'Bussing',
    email: 'brookbussing00@gmail.com',
    phone: '+1 (555) 014-8827',
    memberSince: 'March 2026'
  };

  // Details for the account card. The holder is the signed-in member.
  const profile = {
    bankName: 'Goldman Sachs',
    holder: user.firstName + ' ' + user.lastName,
    type: 'Savings account',
    number: user.accountNumber,
    state: 'active'
  };

  const SEED_BALANCE = 1500000;

  // Seeded activity, newest first. `daysAgo` is turned into a real date when
  // the page loads; amounts add up to SEED_BALANCE exactly.
  const SEED_TRANSACTIONS = [
    { daysAgo: 2, description: 'Downtown loop fare', amount: -18.5 },
    { daysAgo: 9, description: 'Account top-up', amount: 120 },
    { daysAgo: 16, description: 'Monthly pass', amount: -85 },
    { daysAgo: 23, description: 'Refund — cancelled trip', amount: 12 },
    { daysAgo: 31, description: 'Airport express fare', amount: -32.75 },
    { daysAgo: 38, description: 'Annual membership fee', amount: -66 },
    { daysAgo: 45, description: 'Account top-up', amount: 150 },
    { daysAgo: 52, description: 'Monthly pass', amount: -85 },
    { daysAgo: 61, description: 'Reserved seat fee', amount: -6 },
    { daysAgo: 74, description: 'Account top-up', amount: 200 },
    { daysAgo: 82, description: 'Monthly pass', amount: -85 },
    { daysAgo: 96, description: 'Downtown loop fare', amount: -18.5 },
    { daysAgo: 108, description: 'Account top-up', amount: 120 },
    { daysAgo: 117, description: 'Monthly pass', amount: -85 },
    { daysAgo: 129, description: 'Refund — cancelled trip', amount: 24 },
    { daysAgo: 141, description: 'Weekend shuttle fare', amount: -14.25 },
    { daysAgo: 155, description: 'Account top-up', amount: 180 },
    { daysAgo: 166, description: 'Monthly pass', amount: -80 },
    { daysAgo: 177, description: 'Airport express fare', amount: -32.75 },
    { daysAgo: 190, description: 'Account top-up', amount: 150 },
    { daysAgo: 201, description: 'Monthly pass', amount: -80 },
    { daysAgo: 213, description: 'Downtown loop fare', amount: -18.5 },
    { daysAgo: 224, description: 'Reserved seat fee', amount: -6 },
    { daysAgo: 236, description: 'Account top-up', amount: 100 },
    { daysAgo: 247, description: 'Monthly pass', amount: -80 },
    { daysAgo: 260, description: 'Weekend shuttle fare', amount: -14.25 },
    { daysAgo: 265, description: 'Account top-up', amount: 80 },
    { daysAgo: 272, description: 'Monthly pass', amount: -80 },
    { daysAgo: 276, description: 'Account funding', amount: 1499751.5 }
  ];

  const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  });

  const signedCurrency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    signDisplay: 'exceptZero'
  });

  const dateFormatter = new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  function formatCurrency(amount) {
    return currency.format(amount);
  }

  function formatSignedAmount(amount) {
    return signedCurrency.format(amount);
  }

  function formatDate(isoString) {
    return dateFormatter.format(new Date(isoString));
  }

  function roundMoney(value) {
    return Math.round(value * 100) / 100;
  }

  /* ---------- Account state ---------- */

  function dateFromDaysAgo(daysAgo) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - daysAgo);
    return date;
  }

  function buildSeedActivity() {
    const transactions = SEED_TRANSACTIONS.map(function (entry, index) {
      return {
        id: 'seed-' + index,
        date: dateFromDaysAgo(entry.daysAgo).toISOString(),
        description: entry.description,
        amount: entry.amount
      };
    }).sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });

    return { balance: SEED_BALANCE, transactions: transactions };
  }

  function isStoredActivity(value) {
    return Boolean(
      value &&
        typeof value.balance === 'number' &&
        Number.isFinite(value.balance) &&
        Array.isArray(value.transactions) &&
        value.transactions.every(function (transaction) {
          return (
            transaction &&
            typeof transaction.date === 'string' &&
            typeof transaction.description === 'string' &&
            typeof transaction.amount === 'number' &&
            Number.isFinite(transaction.amount)
          );
        })
    );
  }

  function readStoredActivity() {
    const raw = window.sessionStorage.getItem(ACTIVITY_KEY);

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw);
      return isStoredActivity(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  const activity = readStoredActivity() || buildSeedActivity();

  function persistActivity() {
    window.sessionStorage.setItem(ACTIVITY_KEY, JSON.stringify(activity));
  }

  function isValidAmount(amount) {
    return typeof amount === 'number' && Number.isFinite(amount) && amount > 0;
  }

  function record(description, amount) {
    activity.transactions.unshift({
      id: 'entry-' + Date.now(),
      date: new Date().toISOString(),
      description: description,
      amount: roundMoney(amount)
    });

    persistActivity();
  }

  const account = {
    get balance() {
      return activity.balance;
    },

    get transactions() {
      return activity.transactions;
    },

    deposit(amount) {
      if (!isValidAmount(amount)) {
        return { ok: false, error: 'Enter an amount greater than zero.' };
      }

      activity.balance = roundMoney(activity.balance + amount);
      record('Deposit', amount);
      return { ok: true };
    },

    // `description` names the transfer, e.g. "Withdrawal — Chase", so the
    // transaction list shows where the money went.
    withdraw(amount, description) {
      if (!isValidAmount(amount)) {
        return { ok: false, error: 'Enter an amount greater than zero.' };
      }

      if (roundMoney(amount) > activity.balance) {
        return { ok: false, error: 'That is more than your available balance.' };
      }

      activity.balance = roundMoney(activity.balance - amount);
      record(description || 'Withdrawal', -amount);
      return { ok: true };
    }
  };

  /* ---------- Session ---------- */

  function authenticate(accountNumber, password) {
    return accountNumber.trim() === user.accountNumber && password === user.password;
  }

  function readSession() {
    const raw =
      window.sessionStorage.getItem(SESSION_KEY) ||
      window.localStorage.getItem(SESSION_KEY);

    if (!raw) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw);
      return parsed && parsed.accountNumber === user.accountNumber ? parsed : null;
    } catch {
      return null;
    }
  }

  const session = {
    isActive() {
      return readSession() !== null;
    },

    // "Remember me" keeps the session across browser restarts; otherwise it
    // lasts for this tab only.
    start(remember) {
      const payload = JSON.stringify({ accountNumber: user.accountNumber });
      const persistentStore = remember ? window.localStorage : window.sessionStorage;
      const temporaryStore = remember ? window.sessionStorage : window.localStorage;

      temporaryStore.removeItem(SESSION_KEY);
      persistentStore.setItem(SESSION_KEY, payload);
    },

    // Signing out also drops any deposits or withdrawals made in this tab, so
    // the next sign-in starts from the seeded demo account again.
    clear() {
      window.sessionStorage.removeItem(SESSION_KEY);
      window.localStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(ACTIVITY_KEY);
    }
  };

  // Payout banks offered in the withdraw flow.
  const BANKS = [
    'Bank of America',
    'Capital One',
    'Chase',
    'Citibank',
    'U.S. Bank',
    'Wells Fargo'
  ];

  // Bitcoin address shown in the deposit dialog. The QR in
  // assets/bitcoin-qr.svg encodes exactly this value — regenerate the image if
  // the address changes.
  const BITCOIN_ADDRESS = 'bc1q5yyxvxdj8evtt85q3dprra084pgqumqxg9cj50';

  // Options shown on the loan application screen.
  const LOAN_TYPES = [
    'Car loan',
    'Small business loan',
    'Student loan',
    'Housing loan',
    'Micro business loan',
    'Insurance'
  ];

  const INCOME_RANGES = [
    '$0 – $1,000',
    '$1,000 – $9,000',
    '$10,000 – $49,000',
    '$50,000 – $99,000',
    '$100,000+'
  ];

  window.BrooksData = {
    user: user,
    profile: profile,
    banks: BANKS,
    loanTypes: LOAN_TYPES,
    incomeRanges: INCOME_RANGES,
    bitcoinAddress: BITCOIN_ADDRESS,
    account: account,
    authenticate: authenticate,
    formatCurrency: formatCurrency,
    formatSignedAmount: formatSignedAmount,
    formatDate: formatDate,
    session: session
  };
})();
