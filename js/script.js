// js/script.js — robust, defensive, fully functional (replace your existing file)

(function () {
  // Helpers
  function pad(n) { return String(n).padStart(2, '0'); }

  // Fix mobile viewport height (especially iPhone Safari)
  function setRealViewportHeight() {
    const vh = window.innerHeight * 0.01;
    document.documentElement.style.setProperty('--real-vh', `${vh}px`);
  }

  // Acquire parts for a specific timezone using Intl.formatToParts (preferred)
  function tzParts(date = new Date(), tz = 'UTC', opts = {}) {
    try {
      const formatter = new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: tz }, opts));
      const parts = formatter.formatToParts(date);
      const map = {};
      for (const p of parts) {
        if (p.type && p.value) map[p.type] = p.value;
      }
      return map;
    } catch (e) {
      // graceful degrade: return undefined to let caller fallback to local Date pieces
      return undefined;
    }
  }

  // Fallback gregorian->hijri (Kuwaiti algorithm)
  function gregorianToHijriFromYMD(y, m, d) {
    const jd = Math.floor((1461 * (y + 4800 + Math.floor((m - 14) / 12))) / 4)
      + Math.floor((367 * (m - 2 - 12 * Math.floor((m - 14) / 12))) / 12)
      - Math.floor((3 * Math.floor((y + 4900 + Math.floor((m - 14) / 12)) / 100)) / 4)
      + d - 32075;

    let l = jd - 1948440 + 10632;
    let n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    let j = (Math.floor((10985 - l) / 5316)) * (Math.floor((50 * l) / 17719))
      + (Math.floor(l / 5670)) * (Math.floor((43 * l) / 15238));
    l = l - (Math.floor((30 - j) / 15)) * (Math.floor((17719 * j) / 50)) - (Math.floor(j / 16)) * (Math.floor((15238 * j) / 43)) + 29;
    let mm = Math.floor((24 * l) / 709);
    let dd = l - Math.floor((709 * mm) / 24);
    let yy = 30 * n + j - 30;

    return { day: dd, month: mm, year: yy };
  }

  // Hijri month names (English transliteration)
  const HIJRI_MONTHS = [
    'Muharram', 'Safar', "Rabiʻ I", "Rabiʻ II",
    'Jumada I', 'Jumada II', 'Rajab', "Shaʻban",
    'Ramadan', 'Shawwal', "Dhuʻl-Qiʻdah", "Dhuʻl-Hijjah"
  ];

  // Main boot after DOM loaded
  document.addEventListener('DOMContentLoaded', () => {
    setRealViewportHeight();
    window.addEventListener('resize', setRealViewportHeight);

    // ---- Slide / swipe logic (defensive) ----
    try {
      const slidesWrapper = document.getElementById('slidesWrapper');
      const slides = document.getElementById('slides');

      if (slidesWrapper && slides) {
        const slideEls = Array.from(slides.querySelectorAll('.slide'));
        const dots = Array.from(document.querySelectorAll('.dot'));

        let current = 0;
        const total = slideEls.length || 1;

        function update() {
          const percent = -current * 100;
          slides.style.transform = `translateX(${percent}%)`;
          dots.forEach(d => d.classList.remove('active'));
          const dot = dots[current];
          if (dot) dot.classList.add('active');

          slideEls.forEach((s, i) => s.setAttribute('aria-hidden', i !== current));
        }

        // clickable dots
        dots.forEach(d => {
          d.addEventListener('click', () => {
            const i = Number(d.dataset.index) || 0;
            goTo(i);
          });
        });

        function goTo(i) {
          if (i < 0) i = 0;
          if (i >= total) i = total - 1;
          current = i;
          update();
        }

        // CTA buttons (data-action) inside slides area
        document.querySelectorAll('[data-action]').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const action = btn.dataset.action;
            if (action === 'next') goTo(current + 1);
            else if (action === 'enter') {
              const homeScreen = document.getElementById('homeScreen');
              if (homeScreen) {
                homeScreen.classList.add('visible');
                homeScreen.setAttribute('aria-hidden', 'false');
              }
              slidesWrapper.style.opacity = '0';
              slidesWrapper.style.pointerEvents = 'none';
            }
          });
        });

        // touch/swipe
        let startX = 0, delta = 0, isTouch = false;
        slidesWrapper.addEventListener('touchstart', function (e) {
          if (document.getElementById('homeScreen')?.classList.contains('visible')) return;
          isTouch = true;
          startX = e.touches[0].clientX;
          slides.style.transition = 'none';
        }, { passive: true });

        slidesWrapper.addEventListener('touchmove', function (e) {
          if (!isTouch) return;
          const x = e.touches[0].clientX;
          delta = x - startX;
          const width = slidesWrapper.clientWidth || 1;
          const movePercent = (delta / width) * 100;
          const base = -current * 100;
          slides.style.transform = `translateX(${base + movePercent}%)`;
        }, { passive: true });

        slidesWrapper.addEventListener('touchend', function () {
          if (!isTouch) return;
          slides.style.transition = '';
          if (Math.abs(delta) > 40) {
            if (delta < 0) {
              if (current === total - 1) {
                // open homepage
                const homeScreen = document.getElementById('homeScreen');
                if (homeScreen) {
                  homeScreen.classList.add('visible');
                  homeScreen.setAttribute('aria-hidden', 'false');
                }
                slidesWrapper.style.opacity = '0';
                slidesWrapper.style.pointerEvents = 'none';
              } else goTo(current + 1);
            } else goTo(current - 1);
          } else update();
          isTouch = false; delta = 0; startX = 0;
        }, { passive: true });

        // keyboard navigation
        window.addEventListener('keydown', (e) => {
          if (document.getElementById('homeScreen')?.classList.contains('visible')) return;
          if (e.key === 'ArrowLeft') goTo(current - 1);
          if (e.key === 'ArrowRight') {
            if (current === total - 1) {
              const homeScreen = document.getElementById('homeScreen');
              if (homeScreen) {
                homeScreen.classList.add('visible');
                homeScreen.setAttribute('aria-hidden', 'false');
              }
              slidesWrapper.style.opacity = '0';
              slidesWrapper.style.pointerEvents = 'none';
            } else goTo(current + 1);
          }
          if (e.key === 'Enter') {
            if (current === total - 1) {
              const homeScreen = document.getElementById('homeScreen');
              if (homeScreen) {
                homeScreen.classList.add('visible');
                homeScreen.setAttribute('aria-hidden', 'false');
              }
              slidesWrapper.style.opacity = '0';
              slidesWrapper.style.pointerEvents = 'none';
            } else goTo(current + 1);
          }
        });

        // init
        if (typeof update === 'function') update();
      } // end slides guard
    } catch (err) {
      // don't break the app if slides logic fails
      console.warn('Slides logic skipped due to error:', err);
    }

    // ---- Buttons (defensive) ----
    const affirmBtn = document.getElementById('affirmationBtn');
    const motivateBtn = document.getElementById('motivateBtn');
    if (affirmBtn) affirmBtn.addEventListener('click', () => alert('Affirmation: You are steady. You are enough.'));
    if (motivateBtn) motivateBtn.addEventListener('click', () => alert('Motivation: Do the next smallest action toward your mission.'));

    // ---- Clock (Alexandria / Africa/Cairo) ----
    (function () {
      const timeEl = document.getElementById('alexTime');
      const dateEl = document.getElementById('alexDate');
      const hijriEl = document.getElementById('alexHijri');
      const TZ = 'Africa/Cairo';

      if (!timeEl || !dateEl || !hijriEl) {
        console.warn('Clock elements not found: ensure #alexTime, #alexDate, #alexHijri exist in DOM.');
        return;
      }

      function updateClock() {
        const now = new Date();

        // Use Intl for time and date, with timezone — prefer formatToParts for stability
        try {
          // Time (HH:MM:SS 24h)
          const timeFmt = new Intl.DateTimeFormat('en-GB', {
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false, timeZone: TZ
          });
          timeEl.textContent = timeFmt.format(now);
        } catch (e) {
          // fallback to local time visually adjusted: attempt to get parts
          const parts = tzParts(now, TZ, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
          if (parts && parts.hour) {
            timeEl.textContent = `${parts.hour}:${parts.minute || '00'}:${parts.second || '00'}`;
          } else {
            const d = new Date();
            timeEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
          }
        }

        // Gregorian date (weekday, day month year)
        try {
          const dateFmt = new Intl.DateTimeFormat('en-GB', {
            weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', timeZone: TZ
          });
          dateEl.textContent = dateFmt.format(now);
        } catch (e) {
          const parts = tzParts(now, TZ, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
          if (parts && parts.weekday) {
            dateEl.textContent = `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
          } else {
            dateEl.textContent = now.toLocaleDateString();
          }
        }

        // Hijri date: try Intl with islamic calendar, otherwise fallback to algorithm using TZ date pieces
        try {
          const hijriFmt = new Intl.DateTimeFormat('en-GB-u-ca-islamic', {
            day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ
          });
          const text = hijriFmt.format(now);
          hijriEl.textContent = `Hijri: ${text}`;
        } catch (e) {
          // fallback: get TZ's y/m/d and convert
          const parts = tzParts(now, TZ, { year: 'numeric', month: 'numeric', day: 'numeric' });
          if (parts && parts.year && parts.month && parts.day) {
            const y = parseInt(parts.year, 10);
            const m = parseInt(parts.month, 10);
            const d = parseInt(parts.day, 10);
            const h = gregorianToHijriFromYMD(y, m, d);
            const mName = HIJRI_MONTHS[(h.month - 1) % 12] || `M${h.month}`;
            hijriEl.textContent = `Hijri: ${h.day} ${mName} ${h.year} AH`;
          } else {
            // last-resort: convert using local date
            const local = new Date();
            const h = gregorianToHijriFromYMD(local.getFullYear(), local.getMonth() + 1, local.getDate());
            const mName = HIJRI_MONTHS[(h.month - 1) % 12] || `M${h.month}`;
            hijriEl.textContent = `Hijri: ${h.day} ${mName} ${h.year} AH`;
          }
        }
      }

      // initial + interval
      updateClock();
      setInterval(updateClock, 1000);
    })();

  }); // end DOMContentLoaded
})(); // end wrapper







