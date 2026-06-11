const $ = id => document.getElementById(id);

function loadProfile() {
  const p = JSON.parse(localStorage.getItem('lumen_profile') || '{}');
  if ($('s-firstname')) $('s-firstname').value = p.firstName || '';
  if ($('s-lastname'))  $('s-lastname').value  = p.lastName  || '';
  if ($('s-email'))     $('s-email').value     = p.email     || '';
  if ($('s-phone'))     $('s-phone').value     = p.phone     || '';

  const initials = ([(p.firstName || 'L')[0], p.lastName?.[0]].filter(Boolean).join('').toUpperCase()) || 'L';
  if ($('avatar-initials')) $('avatar-initials').textContent = initials;

  if (p.avatarDataUrl) {
    const img = $('avatar-img');
    if (img) { img.src = p.avatarDataUrl; img.style.display = ''; }
    if ($('avatar-initials')) $('avatar-initials').style.display = 'none';
  }
}

function loadPersona() {
  const p = JSON.parse(localStorage.getItem('lumen_persona') || '{}');
  if ($('s-persona-about')) $('s-persona-about').value = p.about || '';
  if ($('s-persona-tone'))  $('s-persona-tone').value  = p.tone  || '';
}

function flashSaved(id) {
  const el = $(id);
  if (!el) return;
  el.style.display = '';
  el.classList.add('visible');
  setTimeout(() => { el.classList.remove('visible'); setTimeout(() => el.style.display = 'none', 400); }, 2200);
}

document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
  loadPersona();

  // Nav switching
  document.querySelectorAll('.settings-nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      document.querySelectorAll('.settings-nav-item').forEach(i => i.classList.remove('active'));
      document.querySelectorAll('.settings-section').forEach(s => s.classList.add('hidden'));
      item.classList.add('active');
      const sectionId = 'section-' + item.dataset.section;
      $( sectionId)?.classList.remove('hidden');
    });
  });

  // Avatar upload
  $('avatar-upload-trigger')?.addEventListener('click', () => $('avatar-file')?.click());
  $('avatar-file')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const dataUrl = ev.target.result;
      const img = $('avatar-img');
      if (img) { img.src = dataUrl; img.style.display = ''; }
      if ($('avatar-initials')) $('avatar-initials').style.display = 'none';
      const p = JSON.parse(localStorage.getItem('lumen_profile') || '{}');
      p.avatarDataUrl = dataUrl;
      localStorage.setItem('lumen_profile', JSON.stringify(p));
    };
    reader.readAsDataURL(file);
  });

  $('remove-avatar')?.addEventListener('click', () => {
    const img = $('avatar-img');
    if (img) { img.src = ''; img.style.display = 'none'; }
    const initEl = $('avatar-initials');
    if (initEl) initEl.style.display = '';
    const p = JSON.parse(localStorage.getItem('lumen_profile') || '{}');
    delete p.avatarDataUrl;
    localStorage.setItem('lumen_profile', JSON.stringify(p));
  });

  // Save profile
  $('save-profile')?.addEventListener('click', () => {
    const p = JSON.parse(localStorage.getItem('lumen_profile') || '{}');
    p.firstName = $('s-firstname')?.value.trim() || '';
    p.lastName  = $('s-lastname')?.value.trim()  || '';
    p.email     = $('s-email')?.value.trim()      || '';
    p.phone     = $('s-phone')?.value.trim()      || '';
    p.name      = [p.firstName, p.lastName].filter(Boolean).join(' ') || 'Lumen User';
    localStorage.setItem('lumen_profile', JSON.stringify(p));
    localStorage.setItem('lumen_user', JSON.stringify({ name: p.name, email: p.email }));
    const initials = ([(p.firstName || 'L')[0], p.lastName?.[0]].filter(Boolean).join('').toUpperCase()) || 'L';
    if ($('avatar-initials')) $('avatar-initials').textContent = initials;
    flashSaved('profile-saved');
  });

  // Save persona
  $('save-persona')?.addEventListener('click', () => {
    const persona = {
      about: $('s-persona-about')?.value.trim() || '',
      tone:  $('s-persona-tone')?.value.trim()  || '',
    };
    localStorage.setItem('lumen_persona', JSON.stringify(persona));
    flashSaved('persona-saved');
  });

  // Accent swatches
  document.querySelectorAll('.accent-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.accent-swatch').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  // Font size
  document.querySelectorAll('.font-size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.font-size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  $('save-appearance')?.addEventListener('click', () => flashSaved('appearance-saved'));
});
