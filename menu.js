/* ---------------------------------------------------
   Goldman Sachs — side menu

   Opens and closes the navigation drawer. The menu is
   marked `inert` while closed so its links stay out of
   the tab order and the accessibility tree.
--------------------------------------------------- */

(function () {
  'use strict';

  const toggle = document.getElementById('menu-toggle');
  const menu = document.getElementById('side-menu');
  const scrim = document.getElementById('menu-scrim');
  const closeButton = document.getElementById('menu-close');
  const signOutButton = document.getElementById('sign-out');
  const applicationToggle = document.getElementById('application-toggle');
  const applicationLinks = document.getElementById('application-links');
  if (!toggle || !menu || !scrim || !closeButton || !signOutButton ||
      !applicationToggle || !applicationLinks) {
    return;
  }

  const data = window.BrooksData;
  let lastFocused = null;

  function isOpen() {
    return menu.classList.contains('is-open');
  }

  function open() {
    lastFocused = document.activeElement;

    menu.classList.add('is-open');
    scrim.classList.add('is-open');
    document.body.classList.add('menu-open');
    menu.removeAttribute('inert');
    toggle.setAttribute('aria-expanded', 'true');

    // The Application section starts closed every time the menu opens.
    applicationToggle.setAttribute('aria-expanded', 'false');
    applicationLinks.hidden = true;

    const firstLink = menu.querySelector('.side-menu__link');
    if (firstLink) {
      firstLink.focus();
    }
  }

  function close(restoreFocus) {
    menu.classList.remove('is-open');
    scrim.classList.remove('is-open');
    document.body.classList.remove('menu-open');
    menu.setAttribute('inert', '');
    toggle.setAttribute('aria-expanded', 'false');

    if (restoreFocus && lastFocused instanceof HTMLElement) {
      lastFocused.focus({ preventScroll: true });
    }

    lastFocused = null;
  }

  toggle.addEventListener('click', function () {
    if (isOpen()) {
      close(true);
    } else {
      open();
    }
  });

  closeButton.addEventListener('click', function () {
    close(true);
  });

  scrim.addEventListener('click', function () {
    close(true);
  });

  // Following a link moves focus into the page, so don't pull it back to the
  // toggle while the browser is scrolling to the target.
  menu.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      close(false);

      const href = link.getAttribute('href') || '';

      if (href.charAt(0) !== '#') {
        return;
      }

      const target = document.getElementById(href.slice(1));

      if (!target) {
        return;
      }

      // The browser scrolls to the anchor first; move focus there afterwards so
      // keyboard and screen-reader users land in the right section.
      window.setTimeout(function () {
        target.focus({ preventScroll: true });
      }, 0);
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      close(true);
    }
  });

  applicationToggle.addEventListener('click', function () {
    const expanded = applicationToggle.getAttribute('aria-expanded') === 'true';

    applicationToggle.setAttribute('aria-expanded', String(!expanded));
    applicationLinks.hidden = expanded;
  });

  signOutButton.addEventListener('click', function () {
    data.session.clear();
    window.location.href = 'index.html';
  });
})();
