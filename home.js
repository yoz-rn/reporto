const tablist = document.querySelector('#experience [role="tablist"]');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];

function select(tab) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
}

tablist.hidden = false;   // JavaScript aktif: tampilkan tab
select(tabs[0]);          // bawaan: Professional

tablist.addEventListener('click', e => {
  const tab = e.target.closest('[role="tab"]');
  if (tab) select(tab);
});

tablist.addEventListener('keydown', e => {
  const i = tabs.indexOf(document.activeElement);
  if (i < 0) return;
  let next = null;
  if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
  if (e.key === 'ArrowLeft')  next = tabs[(i - 1 + tabs.length) % tabs.length];
  if (e.key === 'Home') next = tabs[0];
  if (e.key === 'End')  next = tabs[tabs.length - 1];
  if (next) { e.preventDefault(); next.focus(); select(next); }
});