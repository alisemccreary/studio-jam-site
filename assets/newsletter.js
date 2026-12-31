// Sunday Jam Session signup, bottom of every page.
(function () {
  var form = document.querySelector('.sj-news form'); if (!form) return;
  var input = form.querySelector('#news-email'), btn = form.querySelector('button'), msg = form.querySelector('.n-msg');
  form.noValidate = true;
  function say(text, bad) {
    msg.textContent = text;
    msg.classList.toggle('bad', !!bad);
    if (bad === 'email') { input.setAttribute('aria-invalid', 'true'); input.focus(); } else input.removeAttribute('aria-invalid');
  }
  function down() {
    say('That didn\u2019t go through. Email me and I\u2019ll add you myself: ', true);
    var a = document.createElement('a');
    a.href = 'mailto:alise@studiojamcreatives.com?subject=Sunday%20Jam%20Sesh'; a.textContent = 'alise@studiojamcreatives.com';
    msg.appendChild(a);
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (btn.disabled) return;
    input.value = input.value.trim();
    if (!input.value) return say('Pop your email in first.', 'email');
    if (!input.checkValidity()) return say('That email doesn\u2019t look right. Mind checking it?', 'email');
    btn.disabled = true; say('Adding you\u2026');
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: input.value, website: form.elements.website.value })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.ok) { form.reset(); say('You\u2019re on the list! See you Sunday.'); }
      else if (d.code === 'invalid') say('That email doesn\u2019t look right. Mind checking it?', 'email');
      else down();
    }).catch(down).then(function () { btn.disabled = false; });
  });
})();
