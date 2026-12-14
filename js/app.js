const STORAGE_KEY = 'mayon_duas_records_v2';
    let supabaseClient = null;
    let allDuas = [];
    let isMusicPlaying = false;
    let audioElement = null;
    let webAudioCtx = null;
    let melodyTimer = null;

    function showToast(msg) {
      const toast = document.getElementById('toast');
      toast.textContent = msg;
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 3000);
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    /* ---------------- PETALS & SPARKLES CANVAS ---------------- */
    function initPetalsCanvas() {
      const canvas = document.getElementById('petals-canvas');
      const ctx = canvas.getContext('2d');
      let w = (canvas.width = window.innerWidth);
      let h = (canvas.height = window.innerHeight);

      window.addEventListener('resize', () => {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
      });

      const count = w < 640 ? 18 : 30;
      const particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 3 + Math.random() * 5,
        vy: 0.45 + Math.random() * 0.85,
        vx: (Math.random() - 0.5) * 0.6,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.03,
        isSparkle: i % 4 === 0,
        color: ['#F6C324', '#FFD147', '#D4AF37', '#E69F00'][i % 4],
        alpha: 0.45 + Math.random() * 0.45
      }));

      function draw() {
        ctx.clearRect(0, 0, w, h);
        for (const p of particles) {
          p.y += p.vy;
          p.x += p.vx + Math.sin(p.y * 0.015) * 0.35;
          p.rot += p.vRot;
          if (p.y > h + 15) {
            p.y = -15;
            p.x = Math.random() * w;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          if (p.isSparkle) {
            ctx.beginPath();
            ctx.arc(0, 0, p.r * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r, p.r * 0.58, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        requestAnimationFrame(draw);
      }
      draw();
    }

    /* ---------------- BACKGROUND MUSIC (MP3 + WEB AUDIO FALLBACK) ---------------- */
    function startWebAudioMelody() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!webAudioCtx) {
        webAudioCtx = new AudioCtx();
      }
      if (webAudioCtx.state === 'suspended') {
        webAudioCtx.resume();
      }
      // Gentle celebratory pentatonic notes (C5, D5, E5, G5, A5, G5, E5, D5)
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
      let step = 0;

      const playNote = () => {
        if (!isMusicPlaying || !webAudioCtx) return;
        const now = webAudioCtx.currentTime;
        const osc = webAudioCtx.createOscillator();
        const gain = webAudioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
        osc.connect(gain);
        gain.connect(webAudioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
        step++;
      };

      playNote();
      clearInterval(melodyTimer);
      melodyTimer = setInterval(playNote, 750);
    }

    function stopAllMusic() {
      isMusicPlaying = false;
      clearInterval(melodyTimer);
      if (audioElement) {
        audioElement.pause();
      }
      updateMusicButtonUI();
    }

    function startMusic() {
      isMusicPlaying = true;
      updateMusicButtonUI();
      if (!audioElement) {
        audioElement = new Audio(CONFIG.audioSrc);
        audioElement.loop = true;
        audioElement.volume = 0.45;
        audioElement.addEventListener('error', () => {
          if (isMusicPlaying) startWebAudioMelody();
        });
      }
      audioElement.play().catch(() => {
        if (isMusicPlaying) startWebAudioMelody();
      });
    }

    function updateMusicButtonUI() {
      const btn = document.getElementById('music-toggle');
      const label = document.getElementById('music-label');
      if (isMusicPlaying) {
        btn.classList.add('is-playing');
        label.textContent = 'Pause Music';
      } else {
        btn.classList.remove('is-playing');
        label.textContent = 'Play Music';
      }
    }

    /* ---------------- COUNTDOWN TIMER ---------------- */
    function initCountdown() {
      const targetMs = new Date(CONFIG.targetIsoPkt).getTime();
      const daysEl = document.getElementById('cd-days');
      const hoursEl = document.getElementById('cd-hours');
      const minsEl = document.getElementById('cd-mins');
      const secsEl = document.getElementById('cd-secs');
      const statusEl = document.getElementById('countdown-status');

      function tick() {
        const diff = targetMs - Date.now();
        if (diff <= 0) {
          daysEl.textContent = '00';
          hoursEl.textContent = '00';
          minsEl.textContent = '00';
          secsEl.textContent = '00';
          statusEl.style.display = 'block';
          return;
        }
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        daysEl.textContent = String(d).padStart(2, '0');
        hoursEl.textContent = String(h).padStart(2, '0');
        minsEl.textContent = String(m).padStart(2, '0');
        secsEl.textContent = String(s).padStart(2, '0');
      }
      tick();
      setInterval(tick, 1000);
    }

    /* ---------------- CALENDAR (.ICS) DOWNLOAD ---------------- */
    function downloadIcs() {
      // Thursday, 24 December 2026 7:00 PM PKT (UTC+5) = 20261224T140000Z to 20261224T170000Z
      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Mayon Ceremony//Muhammad Awais Yousaf//EN',
        'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
        'UID:mayon-awais-20261224@invitation',
        'DTSTAMP:20261214T120000Z',
        'DTSTART:20261224T140000Z',
        'DTEND:20261224T170000Z',
        'SUMMARY:Mayon Ceremony - Muhammad Awais Yousaf',
        'DESCRIPTION:With the blessings of Allah Almighty, join us in celebrating the Mayon Ceremony of Muhammad Awais Yousaf.',
        'LOCATION:At Our Residence',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Mayon-Ceremony-24-Dec-2026.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Calendar invite downloaded!');
    }

    /* ---------------- SUPABASE & LOCAL STORAGE DUAS ---------------- */
    function initSupabase() {
      const statusText = document.getElementById('supabase-status-text');
      if (CONFIG.supabaseUrl && CONFIG.supabaseAnonKey && window.supabase) {
        try {
          supabaseClient = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey);
          statusText.textContent = 'Connected to Supabase (' + CONFIG.supabaseTable + ')';
        } catch (err) {
          supabaseClient = null;
        }
      }
    }

    function readLocalDuas() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (_) {}
      return [
        {
          id: 'seed-1',
          name: 'Yousaf Family',
          family_name: 'Host Family',
          dua: 'May Allah Almighty shower countless blessings, joy, and barakah upon Muhammad Awais Yousaf and both families. Ameen.',
          created_at: new Date().toISOString()
        }
      ];
    }

    function writeLocalDuas(list) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      } catch (_) {}
    }

    async function fetchDuas() {
      if (supabaseClient) {
        try {
          const { data, error } = await supabaseClient
            .from(CONFIG.supabaseTable)
            .select('*')
            .order('created_at', { ascending: false });
          if (!error && Array.isArray(data)) {
            allDuas = data;
            renderDuasWall();
            return;
          }
        } catch (_) {}
      }
      allDuas = readLocalDuas();
      renderDuasWall();
    }

    async function saveDua(name, familyName, duaText) {
      const newRecord = {
        id: 'dua-' + Date.now(),
        name,
        family_name: familyName,
        dua: duaText,
        created_at: new Date().toISOString()
      };

      if (supabaseClient) {
        try {
          const { data, error } = await supabaseClient
            .from(CONFIG.supabaseTable)
            .insert([{ name, family_name: familyName, dua: duaText }])
            .select();
          if (!error && data && data[0]) {
            allDuas.unshift(data[0]);
            renderDuasWall();
            return true;
          }
        } catch (_) {}
      }

      allDuas.unshift(newRecord);
      writeLocalDuas(allDuas);
      renderDuasWall();
      return true;
    }

    async function deleteDua(id) {
      if (supabaseClient) {
        try {
          await supabaseClient.from(CONFIG.supabaseTable).delete().eq('id', id);
        } catch (_) {}
      }
      allDuas = allDuas.filter((item) => String(item.id) !== String(id));
      writeLocalDuas(allDuas);
      renderDuasWall();
      renderAdminList();
      showToast('Prayer entry removed.');
    }

    function renderDuasWall() {
      const wall = document.getElementById('duas-wall');
      const badge = document.getElementById('duas-count-badge');
      badge.textContent = allDuas.length + (allDuas.length === 1 ? ' Dua' : ' Duas');

      if (!allDuas.length) {
        wall.innerHTML = '<p style="font-size: 0.9rem; color: var(--bronze-soft); text-align: center; padding: 2rem 0;">Be the first to share a heartfelt dua.</p>';
        return;
      }

      wall.innerHTML = allDuas
        .map(
          (item) => `
          <div class="dua-item">
            <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; margin-bottom: 0.35rem;">
              <strong style="color: var(--bronze); font-size: 0.95rem;">${escapeHtml(item.name)}</strong>
              <span style="font-size: 0.76rem; font-weight: 600; color: var(--mustard-deep);">${escapeHtml(item.family_name || '')}</span>
            </div>
            <p style="font-size: 0.9rem; color: var(--bronze-soft); line-height: 1.55;">“${escapeHtml(item.dua)}”</p>
          </div>
        `
        )
        .join('');
    }

    /* ---------------- ADMIN DASHBOARD ---------------- */
    function renderAdminList() {
      const container = document.getElementById('admin-duas-list');
      const q = (document.getElementById('admin-search-input').value || '').toLowerCase().trim();
      const filtered = allDuas.filter(
        (d) =>
          (d.name || '').toLowerCase().includes(q) ||
          (d.family_name || '').toLowerCase().includes(q) ||
          (d.dua || '').toLowerCase().includes(q)
      );

      if (!filtered.length) {
        container.innerHTML = '<p style="text-align: center; color: var(--bronze-soft); padding: 1.5rem 0;">No matching duas found.</p>';
        return;
      }

      container.innerHTML = filtered
        .map(
          (item) => `
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; padding: 0.9rem 1rem; border-radius: 14px; background: var(--cream); border: 1px solid rgba(212, 175, 55, 0.5);">
            <div>
              <p style="font-weight: 700; font-size: 0.92rem; color: var(--bronze);">
                ${escapeHtml(item.name)} <span style="font-weight: 500; color: var(--mustard-deep);">(${escapeHtml(item.family_name || 'Guest')})</span>
              </p>
              <p style="font-size: 0.86rem; color: var(--bronze-soft); margin-top: 0.25rem;">${escapeHtml(item.dua)}</p>
            </div>
            <button type="button" data-delete-id="${escapeHtml(item.id)}" style="background: #FEE2E2; color: #991B1B; border: 1px solid #FCA5A5; border-radius: 8px; padding: 0.35rem 0.7rem; font-size: 0.75rem; font-weight: 600; cursor: pointer; flex-shrink: 0;">
              Delete
            </button>
          </div>
        `
        )
        .join('');
    }

    function exportDuasCsv() {
      const rows = [['Name', 'Family Name', 'Dua', 'Created At']];
      for (const d of allDuas) {
        rows.push([
          '"' + String(d.name || '').replace(/"/g, '""') + '"',
          '"' + String(d.family_name || '').replace(/"/g, '""') + '"',
          '"' + String(d.dua || '').replace(/"/g, '""') + '"',
          '"' + String(d.created_at || '') + '"'
        ]);
      }
      const csv = rows.map((r) => r.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mayon-heartfelt-duas.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Duas exported to CSV!');
    }

    /* ---------------- INIT & EVENT LISTENERS ---------------- */
    document.addEventListener('DOMContentLoaded', () => {
      initPetalsCanvas();
      initCountdown();
      initSupabase();
      fetchDuas();

      // Scroll reveal observer
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) entry.target.classList.add('visible');
          });
        },
        { threshold: 0.12 }
      );
      document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

      // Open Invitation button
      document.getElementById('open-invitation-btn').addEventListener('click', () => {
        const screen = document.getElementById('opening-screen');
        screen.classList.add('is-opening');
        if (typeof confetti === 'function') {
          confetti({
            particleCount: 70,
            spread: 80,
            origin: { y: 0.55 },
            colors: ['#F6C324', '#FFD147', '#D4AF37', '#FFF9E8']
          });
        }
        startMusic();
        setTimeout(() => {
          screen.classList.add('is-hidden');
        }, 720);
      });

      // Music toggle
      document.getElementById('music-toggle').addEventListener('click', () => {
        if (isMusicPlaying) {
          stopAllMusic();
        } else {
          startMusic();
        }
      });

      // Calendar download
      document.getElementById('add-calendar-btn').addEventListener('click', downloadIcs);

      // Dua form submit
      document.getElementById('dua-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('dua-name');
        const familyInput = document.getElementById('dua-family');
        const msgInput = document.getElementById('dua-message');
        const btn = document.getElementById('submit-dua-btn');

        const name = nameInput.value.trim();
        const family = familyInput.value.trim();
        const msg = msgInput.value.trim();
        if (!name || !family || !msg) return;

        btn.disabled = true;
        await saveDua(name, family, msg);
        btn.disabled = false;

        nameInput.value = '';
        familyInput.value = '';
        msgInput.value = '';

        const successBox = document.getElementById('dua-success-box');
        successBox.style.display = 'block';
        if (typeof confetti === 'function') {
          confetti({
            particleCount: 55,
            spread: 65,
            origin: { y: 0.7 },
            colors: ['#F6C324', '#FFD147', '#D4AF37']
          });
        }
        setTimeout(() => {
          successBox.style.display = 'none';
        }, 5500);
      });

      // Admin Modal controls
      const adminModal = document.getElementById('admin-modal');
      document.getElementById('open-admin-btn').addEventListener('click', () => {
        adminModal.classList.add('open');
      });
      document.getElementById('close-admin-btn').addEventListener('click', () => {
        adminModal.classList.remove('open');
      });
      adminModal.addEventListener('click', (e) => {
        if (e.target === adminModal) adminModal.classList.remove('open');
      });

      document.getElementById('admin-login-btn').addEventListener('click', () => {
        const val = document.getElementById('admin-passcode-input').value;
        const err = document.getElementById('admin-auth-error');
        if (val === CONFIG.adminPasscode) {
          err.style.display = 'none';
          document.getElementById('admin-auth-gate').style.display = 'none';
          document.getElementById('admin-content').style.display = 'block';
          renderAdminList();
        } else {
          err.style.display = 'block';
        }
      });

      document.getElementById('admin-search-input').addEventListener('input', renderAdminList);
      document.getElementById('admin-export-btn').addEventListener('click', exportDuasCsv);
      document.getElementById('admin-refresh-btn').addEventListener('click', async () => {
        await fetchDuas();
        renderAdminList();
        showToast('Refreshed duas!');
      });

      document.getElementById('admin-duas-list').addEventListener('click', (e) => {
        const delBtn = e.target.closest('[data-delete-id]');
        if (delBtn) {
          deleteDua(delBtn.getAttribute('data-delete-id'));
        }
      });

      // Support ?admin=true query param
      if (new URLSearchParams(window.location.search).get('admin') === 'true') {
        document.getElementById('opening-screen').classList.add('is-hidden');
        adminModal.classList.add('open');
      }
    });
