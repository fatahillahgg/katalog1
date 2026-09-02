(() => {
  "use strict";

  const EVENT_DATE = "2026-12-12T08:00:00+07:00";
  const GUEST_DEFAULT = "Bapak/Ibu/Saudara/i";

  // Google Apps Script Web App URL (see backend/AppsScript.gs for setup steps).
  // Leave empty to run RSVP in local-only/demo mode (nothing is saved server-side).
  const RSVP_ENDPOINT =
    "https://script.google.com/macros/s/AKfycbwx0g93sIDZ9ByD07ys1bhQNrQpphHwgGXi4xYbiYWI6VUvv28U3-mxVIKpodqVcR4n/exec";

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[c]);
  }

  const BANKS = [
    { name: "Bank Mandiri", number: "1370 0099 8877 21", holder: "Rara Ayu Wulandari" },
    { name: "Bank BCA", number: "8820 4471 6633", holder: "Bagas Prasetya Nugroho" },
  ];

  const GIFT_ADDRESS =
    "Kediaman Keluarga Hardjo Sasmito, Jl. Parangtritis Km. 4 No. 88, Sewon, Bantul, DIY 55188";

  function pad(n) {
    return String(Math.max(0, n)).padStart(2, "0");
  }

  const MONTHS_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];

  function renderCalendar() {
    const target = new Date(EVENT_DATE);
    const y = target.getFullYear();
    const mo = target.getMonth();
    const day = target.getDate();
    const first = (new Date(y, mo, 1).getDay() + 6) % 7;
    const total = new Date(y, mo + 1, 0).getDate();

    document.getElementById("calMonthLabel").textContent = MONTHS_ID[mo] + " " + y;

    const cells = ["S", "S", "R", "K", "J", "S", "M"].map(
      (d) => `<div class="cal-cell-wrap"><span class="cal-cell cal-cell-head">${d}</span></div>`
    );
    for (let i = 0; i < first; i++) {
      cells.push(`<div class="cal-cell-wrap"><span class="cal-cell cal-cell-blank"></span></div>`);
    }
    for (let d = 1; d <= total; d++) {
      const active = d === day ? " cal-cell-active" : "";
      cells.push(`<div class="cal-cell-wrap"><span class="cal-cell${active}">${d}</span></div>`);
    }
    document.getElementById("calGrid").innerHTML = cells.join("");
  }

  function updateCountdown() {
    const target = new Date(EVENT_DATE).getTime();
    const diff = Math.max(0, target - Date.now());
    const s = Math.floor(diff / 1000);
    document.getElementById("cd-d").textContent = pad(Math.floor(s / 86400));
    document.getElementById("cd-h").textContent = pad(Math.floor(s / 3600) % 24);
    document.getElementById("cd-m").textContent = pad(Math.floor(s / 60) % 60);
    document.getElementById("cd-s").textContent = pad(s % 60);
  }

  function calUrl(title, start, end) {
    const p = new URLSearchParams({
      action: "TEMPLATE",
      text: title,
      dates: start + "/" + end,
      details: "Undangan pernikahan Rara Ayu Wulandari & Bagas Prasetya Nugroho",
      location: "Pendopo Djoyokusumo, Jl. Suryodiningratan No. 21, Yogyakarta",
    });
    return "https://calendar.google.com/calendar/render?" + p.toString();
  }

  let toastTimer;
  function showToast(msg) {
    const toast = document.getElementById("toast");
    document.getElementById("toastMsg").textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  function copyText(text, msg) {
    const done = () => showToast(msg);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch (e) {}
    document.body.removeChild(ta);
    done();
  }

  function renderBanks() {
    const container = document.getElementById("banks");
    container.innerHTML = BANKS.map(
      (bank, i) => `
      <div class="reveal bank-card" data-bank-index="${i}">
        <div class="bank-card-inset"></div>
        <div class="bank-top">
          <div>
            <p class="bank-name">${bank.name}</p>
            <p class="bank-number">${bank.number}</p>
            <p class="bank-holder">a.n. ${bank.holder}</p>
          </div>
          <img src="assets/wayang.webp" alt="" style="width:26px;height:auto;display:block;opacity:.9">
        </div>
        <button type="button" class="btn-outline-gold-full" data-copy-bank="${i}">Salin Nomor Rekening</button>
      </div>`
    ).join("");

    container.querySelectorAll("[data-copy-bank]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bank = BANKS[Number(btn.dataset.copyBank)];
        copyText(bank.number.replace(/\s/g, ""), "Nomor " + bank.name + " tersalin");
      });
    });
  }

  function setGuestName() {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("to") || params.get("tamu") || params.get("kepada");
    const name = raw ? decodeURIComponent(raw).trim() : "";
    document.getElementById("guestName").textContent = name || GUEST_DEFAULT;
  }

  function setupReveal() {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("ud-in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    const scan = () =>
      document.querySelectorAll(".reveal:not(.ud-in)").forEach((n) => io.observe(n));
    scan();
    setInterval(scan, 1200);
  }

  function setupCover() {
    document.getElementById("openInvite").addEventListener("click", () => {
      const card = document.querySelector(".card");
      document.getElementById("cover").classList.add("opened");
      card.classList.remove("is-locked");
      card.scrollTop = 0;
      playMusic();
    });
  }

  function playMusic() {
    const audio = document.getElementById("bgMusic");
    const toggle = document.getElementById("musicToggle");
    if (!toggle.classList.contains("is-muted")) {
      audio.play().catch(() => {});
    }
  }

  function setupMusicToggle() {
    const audio = document.getElementById("bgMusic");
    const toggle = document.getElementById("musicToggle");
    toggle.addEventListener("click", () => {
      const muted = toggle.classList.toggle("is-muted");
      toggle.setAttribute("aria-pressed", muted ? "true" : "false");
      toggle.setAttribute("aria-label", muted ? "Nyalakan musik" : "Matikan musik");
      if (muted) {
        audio.pause();
      } else {
        audio.play().catch(() => {});
      }
    });
  }

  function setupCalendarLinks() {
    const mainUrl = calUrl("Pernikahan Rara & Bagas", "20261212T010000Z", "20261212T070000Z");
    document.getElementById("calLinkMain").href = mainUrl;
    document.getElementById("calLinkSchedule").href = mainUrl;
  }

  function setupGiftAddressCopy() {
    document.getElementById("copyAddress").addEventListener("click", () => {
      copyText(GIFT_ADDRESS, "Alamat berhasil disalin");
    });
  }

  function setupRsvp() {
    const nameInput = document.getElementById("rsvpName");
    const msgInput = document.getElementById("rsvpMsg");
    const hadirBtn = document.getElementById("rsvpHadir");
    const tidakBtn = document.getElementById("rsvpTidak");
    const guestField = document.getElementById("rsvpGuestField");
    const guestCount = document.getElementById("rsvpGuestCount");
    const decBtn = document.getElementById("rsvpDec");
    const incBtn = document.getElementById("rsvpInc");
    const form = document.getElementById("rsvpForm");
    const sentCard = document.getElementById("rsvpSentCard");
    const sentName = document.getElementById("rsvpSentName");
    const sentSummary = document.getElementById("rsvpSentSummary");
    const editBtn = document.getElementById("rsvpEdit");
    const wishesBlock = document.getElementById("rsvpWishes");
    const wishesList = document.getElementById("rsvpWishesList");

    let attend = "hadir";
    let guests = 2;
    let wishes = [];

    function setAttend(next) {
      attend = next;
      hadirBtn.classList.toggle("is-active", attend === "hadir");
      tidakBtn.classList.toggle("is-active", attend === "tidak");
      guestField.hidden = attend !== "hadir";
    }

    function renderWishes() {
      wishesBlock.hidden = wishes.length === 0;
      wishesList.innerHTML = wishes
        .map(
          (w) => `
        <div class="wish-item">
          <p class="wish-name">${escapeHtml(w.name)}</p>
          <p class="wish-msg">${escapeHtml(w.msg)}</p>
          <p class="wish-status">${escapeHtml(w.status)}</p>
        </div>`
        )
        .join("");
    }

    async function loadWishes() {
      if (!RSVP_ENDPOINT) return;
      try {
        const res = await fetch(RSVP_ENDPOINT);
        const data = await res.json();
        if (Array.isArray(data.wishes)) {
          wishes = data.wishes;
          renderWishes();
        }
      } catch (err) {
        // Sheet unreachable (offline, not deployed yet, etc.) — fail silently,
        // the RSVP form itself still works locally.
      }
    }

    function submitToBackend(payload) {
      if (!RSVP_ENDPOINT) return Promise.resolve({ ok: false });
      // text/plain avoids a CORS preflight against the Apps Script endpoint;
      // the script still parses the body as JSON on its side.
      return fetch(RSVP_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      })
        .then((res) => res.json())
        .catch(() => ({ ok: false }));
    }

    hadirBtn.addEventListener("click", () => setAttend("hadir"));
    tidakBtn.addEventListener("click", () => setAttend("tidak"));

    decBtn.addEventListener("click", () => {
      guests = Math.max(1, guests - 1);
      guestCount.textContent = guests;
    });
    incBtn.addEventListener("click", () => {
      guests = Math.min(10, guests + 1);
      guestCount.textContent = guests;
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = nameInput.value.trim();
      if (!name) {
        showToast("Mohon isi nama terlebih dahulu");
        return;
      }
      const status = attend === "hadir" ? "Hadir · " + guests + " orang" : "Tidak dapat hadir";
      const msg = msgInput.value.trim() || "Turut berbahagia, semoga samawa.";

      wishes.unshift({ name, msg, status });
      wishes.length = Math.min(wishes.length, 6);
      renderWishes();

      sentName.textContent = name;
      sentSummary.textContent =
        attend === "hadir"
          ? "Kehadiran dikonfirmasi untuk " + guests + " orang."
          : "Terima kasih atas doa dan restunya.";
      form.hidden = true;
      sentCard.hidden = false;

      submitToBackend({ name, attend, guests, msg }).then((res) => {
        showToast(
          RSVP_ENDPOINT && !res.ok
            ? "Tersimpan di perangkat ini, gagal sinkron ke server"
            : "Konfirmasi kehadiran terkirim"
        );
      });
    });

    editBtn.addEventListener("click", () => {
      sentCard.hidden = true;
      form.hidden = false;
    });

    setAttend(attend);
    guestCount.textContent = guests;
    loadWishes();
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelector(".card").classList.add("is-locked");
    setGuestName();
    renderBanks();
    renderCalendar();
    setupCover();
    setupMusicToggle();
    setupCalendarLinks();
    setupGiftAddressCopy();
    setupRsvp();
    setupReveal();
    updateCountdown();
    setInterval(updateCountdown, 1000);
  });
})();
