const REPLIES = {
  code: `Here's a clean, idiomatic approach. I'll walk you through the structure first, then drop in a complete reference implementation.

**The shape of the solution**

1. Validate the input at the boundary — never trust upstream.
2. Keep the core pure: a function in, a value out, no side effects.
3. Wrap side effects (network, IO, persistence) in a thin adapter.

\`\`\`javascript
const PaymentInput = {
  parse(raw) {
    if (!raw.amount || raw.amount <= 0) throw new Error("Invalid amount");
    if (!["USD","EUR","GBP"].includes(raw.currency)) throw new Error("Invalid currency");
    return raw;
  }
};

async function chargeCustomer(raw) {
  const parsed = PaymentInput.parse(raw);
  const result = await stripe.charges.create(parsed);
  return { ok: true, value: result };
}
\`\`\`

Want me to adapt this for a specific framework — Express, Hono, Next.js?`,

  explain: `Great question. Let me unpack this carefully.

## The short version

The behavior you're seeing is a consequence of how the event loop schedules microtasks vs. macrotasks. Promises run in the microtask queue, which drains *completely* between every macrotask — so a chain of \`.then()\` callbacks will finish before the next \`setTimeout\` fires, even if that timeout was scheduled first.

## Why this matters

| Queue | Examples | Priority |
| --- | --- | --- |
| Microtask | Promises, \`queueMicrotask\` | Drained between every macrotask |
| Macrotask | \`setTimeout\`, IO, rendering | One per loop tick |

## A practical example

\`\`\`javascript
console.log("1");
setTimeout(() => console.log("2"), 0);
Promise.resolve().then(() => console.log("3"));
console.log("4");
// Logs: 1, 4, 3, 2
\`\`\`

Anything specific you'd like me to dig deeper on?`,

  write: `Of course. Here's a draft you can adapt:

---

**Subject:** Quick follow-up on Tuesday's review

Hi Sarah,

Thanks for walking through the proposal yesterday. Your point about phasing the rollout regionally was sharp — it changes the timeline in a useful direction.

I'm reworking the deck with three things in mind:

- A staged rollout map (Q2: NA → Q3: EMEA → Q4: APAC)
- Clearer dependencies on the data team's migration
- A revised cost projection that accounts for the longer support tail

I'll have the new draft circulated by Friday.

Best, Alex

---

Want me to tighten this further or adjust the tone?`,

  plan: `Let's break this down into something you can actually execute on.

### Phase 1 — Foundation (Week 1)
- Audit the current state. Document what works and what doesn't.
- Pick the success metric **now**, not later.
- Lock the scope. Write down what you're explicitly *not* doing.

### Phase 2 — Build (Weeks 2–4)
- Ship the smallest version that proves the hypothesis.
- Daily check against the success metric — not weekly.

### Phase 3 — Validate (Week 5)
- Put it in front of *real* users, not the team.
- Measure, don't ask. What people *do* is the signal.

If any phase feels off, tell me where and I'll re-spec.`,

  greeting: `Welcome — glad to have you here.

Feel free to ask me anything: writing, code, planning, or explanations. Try keywords like *code*, *explain*, *write*, or *plan* to see different response styles.

What would you like to work on?`,

  default: [
    `That's an interesting thread to pull on. Let me think through it with you.

There are usually two ways to approach a question like this — pragmatically (what unblocks you today) or structurally (what stops the question from coming back).

**Pragmatic path:** patch the surface, ship, move on.
**Structural path:** trace the cause to the root and design it out.

Which mode feels right for your situation?`,

    `Good prompt. Here's how I'd frame this:

1. **Define the boundary.** What's inside scope, and what's deliberately outside?
2. **State the constraint.** Time, budget, technical debt — name the binding one.
3. **Pick the metric.** How will you know the answer was right?

Once those three are pinned, the answer usually narrows itself.`,
  ],
};

const MATCHERS = [
  { re: /\b(hi|hello|hey)\b/i,                                              key: 'greeting' },
  { re: /\b(code|function|implement|javascript|typescript|python|api)\b/i,  key: 'code'     },
  { re: /\b(explain|why|how does|how do|what is|describe)\b/i,              key: 'explain'  },
  { re: /\b(write|draft|email|message|copy)\b/i,                            key: 'write'    },
  { re: /\b(plan|roadmap|strategy|approach|steps)\b/i,                      key: 'plan'     },
];

let rotation = 0;
function pickReply(prompt) {
  for (const { re, key } of MATCHERS) {
    if (re.test(prompt)) return REPLIES[key];
  }
  return REPLIES.default[rotation++ % REPLIES.default.length];
}

async function* streamReply(prompt, signal) {
  await new Promise(r => setTimeout(r, 350 + Math.random() * 350));
  const full = pickReply(prompt);
  const tokens = full.split(/(\s+)/);
  let buf = '';
  for (let i = 0; i < tokens.length; i++) {
    if (signal?.aborted) return;
    buf += tokens[i];
    if (buf.length >= 3 || i === tokens.length - 1) {
      yield buf;
      buf = '';
      await new Promise(r => setTimeout(r, 12 + Math.random() * 28));
    }
  }
  if (buf) yield buf;
}

let chats = [];
let activeChatId = null;
let isStreaming = false;
let abortController = null;
let searchQuery = '';

const MAX_TOKENS = 128000;
const genId     = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const getChat   = () => chats.find(c => c.id === activeChatId) || null;
const escHtml   = s  => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const $         = id => document.getElementById(id);
const scrollEnd = () => { const s = $('chat-stage'); if (s) s.scrollTop = s.scrollHeight; };
const focusIn   = () => $('chat-input')?.focus();

function estimateTokens(text) { return Math.round((text || '').length / 4); }

function totalTokens() {
  const chat = getChat();
  if (!chat) return 0;
  return chat.messages.reduce((sum, m) => sum + estimateTokens(m.content), 0);
}

function updateTokenBar() {
  const fill  = $('token-bar-fill');
  const label = $('token-bar-label');
  if (!fill || !label) return;

  const total = totalTokens();
  const pct   = Math.min((total / MAX_TOKENS) * 100, 100);
  fill.style.width = pct + '%';

  const colorClass = pct > 80 ? 'danger' : pct > 60 ? 'warn' : '';
  fill.className = 'token-bar-fill' + (colorClass ? ' ' + colorClass : '');

  const remaining = MAX_TOKENS - total;
  const fmt = n => n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n;
  label.textContent = `${fmt(total)} used · ${fmt(remaining)} remaining`;
}

function renderMarkdown(text) {
  if (typeof marked !== 'undefined') return marked.parse(text, { breaks: true, gfm: true });
  return text
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,     '<em>$1</em>')
    .replace(/`(.+?)`/g,       '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function newChat() {
  const chat = { id: genId(), title: 'New conversation', messages: [], createdAt: Date.now() };
  chats.unshift(chat);
  activeChatId = chat.id;
  renderAll();
  focusIn();
}

function selectChat(id) { activeChatId = id; renderAll(); }

function deleteChat(id) {
  chats = chats.filter(c => c.id !== id);
  if (activeChatId === id) activeChatId = chats[0]?.id || null;
  renderAll();
}

function stopStreaming() {
  abortController?.abort();
  abortController = null;
  isStreaming = false;
  $('send-btn').style.display = '';
  $('stop-btn').style.display = 'none';
  document.querySelectorAll('.cursor-blink').forEach(el => el.remove());
}

function updateSendBtn() {
  const btn = $('send-btn'), input = $('chat-input');
  if (btn && input) btn.disabled = !input.value.trim();
}

async function sendMessage(text) {
  text = text.trim();
  if (!text || isStreaming) return;
  if (!activeChatId) newChat();
  const chat = getChat();
  if (!chat) return;

  const userMsg = { id: genId(), role: 'user', content: text, createdAt: Date.now() };
  chat.messages.push(userMsg);
  if (chat.messages.length === 1) chat.title = text.length > 42 ? text.slice(0, 42) + '…' : text;

  renderMessages();
  renderSidebar();
  updateTokenBar();

  isStreaming = true;
  abortController = new AbortController();
  const signal = abortController.signal;
  const chatInput = $('chat-input');

  $('send-btn').style.display = 'none';
  $('stop-btn').style.display = '';
  if (chatInput) { chatInput.value = ''; chatInput.style.height = 'auto'; chatInput.disabled = true; }

  const aiMsg = { id: genId(), role: 'assistant', content: '', createdAt: Date.now() };
  chat.messages.push(aiMsg);
  renderMessages();

  const bubbleEl = $('msg-' + aiMsg.id);
  if (bubbleEl) bubbleEl.appendChild(Object.assign(document.createElement('span'), { className: 'cursor-blink' }));

  try {
    for await (const chunk of streamReply(text, signal)) {
      if (signal.aborted) break;
      aiMsg.content += chunk;
      if (bubbleEl) {
        bubbleEl.innerHTML = renderMarkdown(aiMsg.content);
        bubbleEl.appendChild(Object.assign(document.createElement('span'), { className: 'cursor-blink' }));
      }
      scrollEnd();
    }
  } catch (_) {}

  if (bubbleEl) bubbleEl.innerHTML = renderMarkdown(aiMsg.content);
  isStreaming = false;
  abortController = null;
  $('send-btn').style.display = '';
  $('stop-btn').style.display = 'none';
  updateSendBtn();
  updateTokenBar();
  if (chatInput) { chatInput.disabled = false; chatInput.focus(); }
  scrollEnd();
}

function renderMessages() {
  const stage   = $('chat-stage');
  const emptyEl = $('chat-empty');
  if (!stage) return;

  const msgs = getChat()?.messages ?? [];
  if (!msgs.length) {
    if (emptyEl) emptyEl.style.display = '';
    stage.querySelectorAll('.msg-row').forEach(el => el.remove());
    return;
  }
  if (emptyEl) emptyEl.style.display = 'none';

  const existingIds = new Set([...stage.querySelectorAll('.msg-row')].map(el => el.dataset.id));
  const currentIds  = new Set(msgs.map(m => m.id));
  stage.querySelectorAll('.msg-row').forEach(el => { if (!currentIds.has(el.dataset.id)) el.remove(); });

  msgs.forEach(msg => {
    if (existingIds.has(msg.id)) return;
    const row    = Object.assign(document.createElement('div'), { className: `msg-row ${msg.role}` });
    row.dataset.id = msg.id;
    const bubble = Object.assign(document.createElement('div'), { className: `msg-bubble ${msg.role}`, id: `msg-${msg.id}` });
    if (msg.role === 'user') bubble.textContent = msg.content;
    else bubble.innerHTML = renderMarkdown(msg.content);
    row.appendChild(bubble);
    stage.appendChild(row);
  });
  scrollEnd();
}

function renderSidebar() {
  const list    = $('chat-list');
  const emptyEl = $('chat-list-empty');
  const titleEl = $('topbar-title');
  if (!list) return;

  const chat = getChat();
  if (titleEl) titleEl.textContent = chat?.title || 'New conversation';
  list.innerHTML = '';

  const filtered = searchQuery
    ? chats.filter(c => c.title.toLowerCase().includes(searchQuery.toLowerCase()))
    : chats;

  if (!filtered.length) { if (emptyEl) emptyEl.style.display = ''; return; }
  if (emptyEl) emptyEl.style.display = 'none';

  const now = Date.now();
  const todayCutoff     = now - 86400000;
  const yesterdayCutoff = now - 172800000;

  const groups = [
    { label: 'Today',     items: filtered.filter(c => c.createdAt > todayCutoff) },
    { label: 'Yesterday', items: filtered.filter(c => c.createdAt <= todayCutoff && c.createdAt > yesterdayCutoff) },
    { label: 'Earlier',   items: filtered.filter(c => c.createdAt <= yesterdayCutoff) },
  ];

  groups.forEach(({ label, items }) => {
    if (!items.length) return;
    const labelEl = Object.assign(document.createElement('span'), { className: 'chat-list-group-label', textContent: label });
    list.appendChild(labelEl);
    items.forEach(c => {
      const item = document.createElement('div');
      item.className = 'chat-list-item' + (c.id === activeChatId ? ' active' : '');
      item.innerHTML = `
        <span class="chat-list-item-text">${escHtml(c.title)}</span>
        <button class="chat-list-delete" title="Delete">
          <svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </button>`;
      item.addEventListener('click', e => { if (!e.target.closest('.chat-list-delete')) selectChat(c.id); });
      item.querySelector('.chat-list-delete').addEventListener('click', e => { e.stopPropagation(); deleteChat(c.id); });
      list.appendChild(item);
    });
  });
}

const renderAll = () => { renderMessages(); renderSidebar(); updateTokenBar(); };

function initUser() {
  const profile   = JSON.parse(localStorage.getItem('lumen_profile') || '{}');
  const user      = JSON.parse(localStorage.getItem('lumen_user')    || '{}');
  const name      = profile.name  || user.name  || 'Lumen User';
  const email     = profile.email || user.email || 'user@lumen.app';
  const firstName = profile.firstName || name.split(' ')[0] || 'there';

  const initials = ([(profile.firstName || name.split(' ')[0] || 'L')[0], profile.lastName?.[0]]
    .filter(Boolean).join('').toUpperCase()) || 'L';

  if ($('profile-avatar')) {
    if (profile.avatarDataUrl) {
      const avatarEl = $('profile-avatar');
      avatarEl.innerHTML = `<img src="${profile.avatarDataUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" />`;
    } else {
      $('profile-avatar').textContent = initials;
    }
  }
  if ($('profile-name'))     $('profile-name').textContent     = name;
  if ($('modal-greeting'))   $('modal-greeting').textContent   = `Welcome, ${firstName}`;
  if ($('chat-hero-title'))  $('chat-hero-title').textContent  = `Your move, ${firstName}.`;

  if (!localStorage.getItem('lumen_onboarded')) $('onboarding-modal')?.classList.remove('hidden');
}

function initStars() {
  const container = $('chat-stars');
  if (!container) return;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 55; i++) {
    const el   = document.createElement('span');
    el.className = 'chat-star';
    const size = (.6 + Math.random() * 1.6).toFixed(2);
    el.style.cssText = [
      `left:${(Math.random() * 100).toFixed(2)}%`,
      `top:${(Math.random() * 100).toFixed(2)}%`,
      `width:${size}px`,
      `height:${size}px`,
      `animation-delay:${(Math.random() * 9).toFixed(2)}s`,
      `animation-duration:${(3 + Math.random() * 6).toFixed(2)}s`,
    ].join(';');
    frag.appendChild(el);
  }
  container.appendChild(frag);
}

function initVoice() {
  const voiceBtn = $('voice-btn');
  if (!voiceBtn) return;

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    voiceBtn.title = 'Voice not supported in this browser';
    voiceBtn.style.opacity = '.3';
    voiceBtn.style.pointerEvents = 'none';
    return;
  }

  const recognition  = new SpeechRecognition();
  recognition.continuous      = false;
  recognition.interimResults  = true;
  recognition.lang            = 'en-US';

  let isRecording = false;
  let releaseTimer = null;

  function startRecording() {
    if (isRecording) return;
    isRecording = true;
    clearTimeout(releaseTimer);
    try { recognition.start(); } catch (_) {}
    voiceBtn.classList.add('listening');
    voiceBtn.title = 'Release to send';
  }

  function stopRecording() {
    if (!isRecording) return;
    isRecording = false;
    try { recognition.stop(); } catch (_) {}
    voiceBtn.classList.remove('listening');
    voiceBtn.title = 'Hold to speak';
  }

  // Desktop: press & hold
  voiceBtn.addEventListener('mousedown', e => { e.preventDefault(); startRecording(); });
  document.addEventListener('mouseup',  () => { if (isRecording) stopRecording(); });

  // Mobile: touch & hold
  voiceBtn.addEventListener('touchstart', e => { e.preventDefault(); startRecording(); }, { passive: false });
  voiceBtn.addEventListener('touchend',   e => { e.preventDefault(); stopRecording(); },  { passive: false });
  voiceBtn.addEventListener('touchcancel',() => stopRecording());

  recognition.onresult = e => {
    const transcript = Array.from(e.results).map(r => r[0].transcript).join('');
    const inp = $('chat-input');
    if (inp) {
      inp.value = transcript;
      inp.style.height = 'auto';
      inp.style.height = Math.min(inp.scrollHeight, 192) + 'px';
      updateSendBtn();
    }
  };

  recognition.onend = () => {
    isRecording = false;
    voiceBtn.classList.remove('listening');
    voiceBtn.title = 'Hold to speak';
    const inp = $('chat-input');
    if (inp?.value.trim()) {
      releaseTimer = setTimeout(() => { if ($('chat-input')?.value.trim()) sendMessage($('chat-input').value); }, 320);
    }
  };

  recognition.onerror = () => {
    isRecording = false;
    voiceBtn.classList.remove('listening');
    voiceBtn.title = 'Hold to speak';
  };
}

function showToast(msg) {
  let toast = document.querySelector('.lumen-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'lumen-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('visible');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('visible'), 2800);
}

function initModelPicker() {
  const pickerBtn  = $('model-picker-btn');
  const dropdown   = $('model-dropdown');
  const nameDisplay = $('model-name-display');
  const modelBadge = $('model-badge');
  if (!pickerBtn || !dropdown) return;

  pickerBtn.addEventListener('click', e => {
    e.stopPropagation();
    dropdown.classList.toggle('hidden');
  });

  document.querySelectorAll('.model-option').forEach(opt => {
    opt.addEventListener('click', () => {
      const model = opt.dataset.model;
      document.querySelectorAll('.model-option').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      if (nameDisplay) nameDisplay.textContent = model;
      if (modelBadge)  modelBadge.textContent  = model;
      dropdown.classList.add('hidden');
    });
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('#model-picker')) dropdown.classList.add('hidden');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initUser();
  initVoice();
  initModelPicker();
  initStars();
  newChat();

  const chatInput   = $('chat-input');
  const profileMenu = $('profile-menu');

  chatInput?.addEventListener('input', updateSendBtn);
  chatInput?.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(chatInput.value); }
  });

  $('send-btn')?.addEventListener('click',       () => sendMessage($('chat-input').value));
  $('stop-btn')?.addEventListener('click',       stopStreaming);
  $('new-chat-btn')?.addEventListener('click',   newChat);
  $('sidebar-toggle')?.addEventListener('click', () => $('sidebar')?.classList.toggle('collapsed'));

  $('sidebar-search')?.addEventListener('input', e => {
    searchQuery = e.target.value;
    renderSidebar();
  });

  // Search row toggle (Gemini-style: click "Search chats" row to reveal input)
  $('search-row-btn')?.addEventListener('click', () => {
    const wrap = $('sidebar-search-wrap');
    if (!wrap) return;
    const hidden = wrap.classList.toggle('hidden');
    if (!hidden) $('sidebar-search')?.focus();
    else { $('sidebar-search').value = ''; searchQuery = ''; renderSidebar(); }
  });

  // Gear button opens settings popup
  $('sidebar-gear-btn')?.addEventListener('click', e => {
    e.stopPropagation();
    profileMenu?.classList.toggle('hidden');
  });

  // Profile button → go to settings
  $('profile-btn')?.addEventListener('click', () => {
    window.location.href = 'settings.html';
  });

  // Close popup when clicking elsewhere
  document.addEventListener('click', () => profileMenu?.classList.add('hidden'));

  $('menu-settings')?.addEventListener('click', () => { window.location.href = 'settings.html'; });
  $('menu-activity')?.addEventListener('click', () => {
    profileMenu?.classList.add('hidden');
    alert('Activity — coming soon.');
  });
  $('menu-help')?.addEventListener('click', () => {
    profileMenu?.classList.add('hidden');
    alert('Help & Support — coming soon.');
  });
  $('menu-signout')?.addEventListener('click', () => {
    localStorage.removeItem('lumen_user');
    localStorage.removeItem('lumen_onboarded');
    window.location.href = '../main-page/auth/login.html';
  });

  // New nav items (sidebar)
  $('new-chat-nav-btn')?.addEventListener('click', newChat);
  $('nav-projects')?.addEventListener('click', () => showToast('Projects — coming soon!'));
  $('nav-think')?.addEventListener('click',    () => showToast('Think mode — coming soon!'));
  $('nav-images')?.addEventListener('click',   () => showToast('Images — coming soon!'));

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); newChat(); }
    if (e.key === 'Escape') { document.activeElement?.blur(); profileMenu?.classList.add('hidden'); $('model-dropdown')?.classList.add('hidden'); }
  });

  document.querySelectorAll('.suggestion-chip').forEach(chip =>
    chip.addEventListener('click', () => sendMessage(chip.dataset.prompt)));

  const closeModal = () => {
    localStorage.setItem('lumen_onboarded', '1');
    $('onboarding-modal')?.classList.add('hidden');
    focusIn();
  };
  document.querySelectorAll('.modal-option').forEach(opt => opt.addEventListener('click', closeModal));
  $('modal-skip')?.addEventListener('click', closeModal);
});
