/* ---------------------------------------------------
   Goldman Sachs — account details

   Read-only view of the signed-in demo account: holder,
   bank, type, number, state and contact information.

   The inline guard in account.html has already sent
   signed-out visitors back to the sign-in screen.
--------------------------------------------------- */

(function () {
  'use strict';

  const data = window.BrooksData;

  if (!data.session.isActive()) {
    return;
  }

  const user = data.user;

  document.getElementById('account-holder').textContent = data.profile.holder;
  document.getElementById('account-bank').textContent = data.profile.bankName;
  document.getElementById('account-type').textContent = data.profile.type;
  document.getElementById('account-number').textContent = data.profile.number;
  document.getElementById('account-state').textContent = data.profile.state;
  document.getElementById('detail-email').textContent = user.email;
  document.getElementById('detail-phone').textContent = user.phone;
  document.getElementById('detail-member-since').textContent = user.memberSince;
})();
