const state = {
  tab: 'home',
  health: null,
  notices: [],
  events: [],
  prayers: [],
  chat: [],
  donations: []
};

const $ = (s) => document.querySelector(s);

function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => { t.hidden = true; }, 2800);
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    ...opts
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

function updateCountdown() {
  const now = new Date();
  const nextSunday = new Date(now);
  const daysUntilSunday = (7 - now.getDay()) % 7;
  nextSunday.setDate(now.getDate() + daysUntilSunday);
  nextSunday.setHours(8, 0, 0, 0);
  if (nextSunday <= now) nextSunday.setDate(nextSunday.getDate() + 7);
  const diff = Math.max(0, nextSunday - now);
  const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  $('#countdown').textContent = `${h}:${m}:${s}`;
}

async function syncAll() {
  try {
    const [health, notices, events, prayers, chat] = await Promise.all([
      api('/api/health'),
      api('/api/notices'),
      api('/api/events'),
      api('/api/prayers'),
      api('/api/chat')
    ]);
    state.health = health;
    state.notices = notices.items || [];
    state.events = events.items || [];
    state.prayers = prayers.items || [];
    state.chat = chat.items || [];
    $('#statusBtn').style.color = '#177e5b';
    $('#statusBtn').title = `API Online (${health.storage})`;
  } catch (e) {
    $('#statusBtn').style.color = '#e5243b';
    $('#statusBtn').title = 'API Offline (demo mode)';
  }
  renderMain();
}

function renderMain() {
  const main = $('#main');
  if (state.tab === 'home') {
    main.innerHTML = `
      <section class="panel">
        <h3>Latest Notices</h3>
        ${state.notices.map(n => `<div class="item"><b>${esc(n.title)} <span class="badge">${esc(n.tag || 'Parish')}</span></b><small>${esc(n.date || '')}</small><p>${esc(n.body)}</p></div>`).join('') || '<p>No notices yet.</p>'}
      </section>
      <section class="panel">
        <h3>Upcoming Events</h3>
        ${state.events.map(e => `<div class="item"><b>${esc(e.title)}</b><small>${esc(e.date)} · ${esc(e.location || 'Okuvu Parish')}</small></div>`).join('') || '<p>No events yet.</p>'}
      </section>
    `;
  } else if (state.tab === 'services') {
    main.innerHTML = `
      <section class="panel">
        <h3>Live Fellowship Chat</h3>
        <div class="chat-log" id="chatLog">
          ${state.chat.map(c => `<div class="chat-msg"><b>${esc(c.author)}:</b> ${esc(c.message)}</div>`).join('') || '<div class="chat-msg">No messages yet. Say hello!</div>'}
        </div>
        <form id="chatForm" class="row-inline">
          <input name="author" placeholder="Name" required style="max-width:120px;padding:10px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg)">
          <input name="message" placeholder="Share a greeting..." required style="flex:1;padding:10px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg)">
          <button class="btn" type="submit">Send</button>
        </form>
      </section>
    `;
    $('#chatForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const item = await api('/api/chat', {
        method: 'POST',
        body: JSON.stringify({ author: fd.get('author'), message: fd.get('message') })
      });
      state.chat.push(item.item);
      renderMain();
      showToast('Message posted');
    });
  } else if (state.tab === 'notices') {
    main.innerHTML = `
      <section class="panel">
        <h3>Post a Parish Notice</h3>
        <form id="noticeForm">
          <div class="f"><label>Title</label><input name="title" required></div>
          <div class="f"><label>Category</label><input name="tag" value="Announcement"></div>
          <div class="f"><label>Details</label><textarea name="body" required></textarea></div>
          <button class="btn full" type="submit">Publish Notice</button>
        </form>
      </section>
      <section class="panel">
        <h3>All Notices (${state.notices.length})</h3>
        ${state.notices.map(n => `<div class="item"><b>${esc(n.title)}</b><small>${esc(n.date || '')}</small><p>${esc(n.body)}</p></div>`).join('')}
      </section>
    `;
    $('#noticeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const created = await api('/api/notices', {
        method: 'POST',
        body: JSON.stringify({ title: fd.get('title'), tag: fd.get('tag'), body: fd.get('body') })
      });
      state.notices.unshift(created.item);
      renderMain();
      showToast('Notice published');
    });
  } else if (state.tab === 'prayers') {
    main.innerHTML = `
      <section class="panel">
        <h3>Submit Prayer Request</h3>
        <form id="prayerForm">
          <div class="f"><label>Name (optional)</label><input name="author" placeholder="Anonymous"></div>
          <div class="f"><label>Request</label><textarea name="request" required></textarea></div>
          <button class="btn full" type="submit">Share Prayer</button>
        </form>
      </section>
      <section class="panel">
        <h3>Prayer Wall</h3>
        ${state.prayers.map(p => `
          <div class="item">
            <b>${esc(p.author || 'Anonymous')}</b>
            <p>${esc(p.request)}</p>
            <button class="btn sec-btn" type="button" data-pray="${esc(p.id)}">Prayed (${p.prayedCount || 0})</button>
          </div>
        `).join('')}
      </section>
    `;
    $('#prayerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const created = await api('/api/prayers', {
        method: 'POST',
        body: JSON.stringify({ author: fd.get('author') || 'Anonymous', request: fd.get('request') })
      });
      state.prayers.unshift(created.item);
      renderMain();
      showToast('Prayer submitted');
    });
    main.querySelectorAll('[data-pray]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-pray');
        const updated = await api(`/api/prayers/${encodeURIComponent(id)}/pray`, { method: 'POST' });
        const target = state.prayers.find(x => x.id === id);
        if (target) target.prayedCount = updated.item.prayedCount;
        renderMain();
        showToast('Amen — prayer recorded');
      });
    });
  } else if (state.tab === 'give') {
    main.innerHTML = `
      <section class="panel">
        <h3>Tithe, Offering &amp; Giving</h3>
        <form id="giveForm">
          <div class="f"><label>Member Name</label><input name="donorName" required placeholder="Grace Mukasa"></div>
          <div class="f"><label>Amount (UGX)</label><input name="amount" type="number" min="500" step="500" required value="20000"></div>
          <div class="f"><label>Fund</label>
            <select name="fund">
              <option value="Tithe">Tithe</option>
              <option value="Sunday Offering">Sunday Offering</option>
              <option value="Parish Building">Parish Building</option>
              <option value="Missions">Missions</option>
            </select>
          </div>
          <div class="f"><label>Method</label>
            <select name="method">
              <option value="MTN MoMo">MTN MoMo</option>
              <option value="Airtel Money">Airtel Money</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>
          <button class="btn full" type="submit">Record Giving &amp; Generate Receipt</button>
        </form>
        <div id="receiptBox" style="margin-top:12px"></div>
      </section>
    `;
    $('#giveForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await api('/api/donations', {
        method: 'POST',
        body: JSON.stringify({
          donorName: fd.get('donorName'),
          amount: Number(fd.get('amount')),
          currency: 'UGX',
          fund: fd.get('fund'),
          method: fd.get('method')
        })
      });
      const d = res.item;
      $('#receiptBox').innerHTML = `<div class="item"><b>Receipt: ${esc(d.reference)}</b><small>${esc(d.donorName)} · ${Number(d.amount).toLocaleString()} ${esc(d.currency)} · ${esc(d.fund)}</small></div>`;
      showToast('Giving recorded');
    });
  }
}

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

function setTab(tab) {
  state.tab = tab;
  document.querySelectorAll('nav button[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  renderMain();
}

document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('okuvu_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);

  $('#themeBtn').addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('okuvu_theme', next);
  });

  document.querySelectorAll('[data-tab]').forEach(el => {
    el.addEventListener('click', () => setTab(el.dataset.tab));
  });

  $('#refreshAllBtn').addEventListener('click', syncAll);

  setTimeout(() => $('#splash').classList.add('off'), 600);
  updateCountdown();
  setInterval(updateCountdown, 1000);
  syncAll();
});