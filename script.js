// Mengimpor layanan Firebase Authentication dan Firestore dari firebase.js
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
  collection,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, googleProvider, db } from "./firebase.js";

// Elemen utama Login / Daftar & Aplikasi
const authScreen = document.getElementById("auth-screen");
const appShell = document.getElementById("app-shell");
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const loginPasswordInput = document.getElementById("login-password");
const registerPasswordInput = document.getElementById("register-password");
const toggleLoginPasswordBtn = document.getElementById("toggle-login-password");
const toggleRegisterPasswordBtn = document.getElementById("toggle-register-password");
const loginSubmitBtn = document.getElementById("login-submit-btn");
const registerSubmitBtn = document.getElementById("register-submit-btn");
const googleAuthBtn = document.getElementById("google-auth-btn");
const loginFeedback = document.getElementById("login-feedback");
const registerFeedback = document.getElementById("register-feedback");

// Profil Akun & Statistik
const accountName = document.getElementById("account-name");
const accountEmail = document.getElementById("account-email");
const accountUid = document.getElementById("account-uid");
const editNameBtn = document.getElementById("edit-name-btn");
const editNameForm = document.getElementById("edit-name-form");
const accountNameInput = document.getElementById("account-name-input");
const cancelNameBtn = document.getElementById("cancel-name-btn");
const accountNameFeedback = document.getElementById("account-name-feedback");
const sendResetEmailBtn = document.getElementById("send-reset-email-btn");
const accountSecurityFeedback = document.getElementById("account-security-feedback");
const toggleAccountEmailBtn = document.getElementById("toggle-account-email");
const toggleAccountUidBtn = document.getElementById("toggle-account-uid");
const logoutBtn = document.getElementById("logout-btn");
const statDiaryCount = document.getElementById("stat-diary-count");
const statDayoneCount = document.getElementById("stat-dayone-count");
const statArchiveCount = document.getElementById("stat-archive-count");
const themeStatusLabel = document.getElementById("theme-status-label");
const prefThemeLight = document.getElementById("pref-theme-light");
const prefThemeDark = document.getElementById("pref-theme-dark");

// Navigasi & Toast
const pageTitle = document.getElementById("page-title");
const themeToggle = document.getElementById("theme-toggle");
const navItems = document.querySelectorAll(".nav-item");
const viewSections = document.querySelectorAll(".view-section");
const openAddActivityBtn = document.getElementById("open-add-activity-btn");
const closeAddActivityBtn = document.getElementById("close-add-activity-btn");
const addActivityModal = document.getElementById("add-activity-modal");
const addActivityForm = document.getElementById("add-activity-form");
const activityFeedback = document.getElementById("activity-feedback");
const successToast = document.getElementById("success-toast");
const successToastText = document.getElementById("success-toast-text");

// Jurnal (Hari Ini)
const todayDisplay = document.getElementById("today-display");
const modeGridBtn = document.getElementById("mode-grid-btn");
const modeListBtn = document.getElementById("mode-list-btn");
const journalGridView = document.getElementById("journal-grid-view");
const journalListView = document.getElementById("journal-list-view");
const journalForm = document.getElementById("journal-form");
const journalContent = document.getElementById("journal-content");
const journalFeedback = document.getElementById("journal-feedback");
const prevMonthBtn = document.getElementById("prev-month-btn");
const nextMonthBtn = document.getElementById("next-month-btn");
const calendarMonthLabel = document.getElementById("calendar-month-label");
const calendarGrid = document.getElementById("calendar-grid");
const journalListContainer = document.getElementById("journal-list-container");
const readJournalModal = document.getElementById("read-journal-modal");
const closeReadJournalBtn = document.getElementById("close-read-journal-btn");
const readJournalDate = document.getElementById("read-journal-date");
const readJournalStatus = document.getElementById("read-journal-status");
const readJournalBody = document.getElementById("read-journal-body");

// Day One & Arsip
const dayoneTodayLabel = document.getElementById("dayone-today-label");
const dayoneListContainer = document.getElementById("dayone-list-container");
const archiveListContainer = document.getElementById("archive-list-container");
const archiveFilterAll = document.getElementById("archive-filter-all");
const archiveFilterDiary = document.getElementById("archive-filter-diary");
const archiveFilterStreak = document.getElementById("archive-filter-streak");
const dayoneNoteModal = document.getElementById("dayone-note-modal");
const closeDayoneNoteBtn = document.getElementById("close-dayone-note-btn");
const dayoneNoteTitle = document.getElementById("dayone-note-title");
const dayoneNoteSubtitle = document.getElementById("dayone-note-subtitle");
const dayoneNoteForm = document.getElementById("dayone-note-form");
const dayoneNoteInput = document.getElementById("dayone-note-input");
const skipDayoneNoteBtn = document.getElementById("skip-dayone-note-btn");

const THEME_STORAGE_KEY = "diary-stride-theme";

// =========================================================================
// LOGIKA KEAMANAN LOGIN (Rate limit bertingkat di localStorage + validasi daftar)
// =========================================================================
const LOGIN_SECURITY_KEY = "diary-stride-login-security";
const MAX_ATTEMPTS_BEFORE_LOCK = 5;
const BASE_LOCK_SECONDS = 30;
const MIN_REGISTER_PASSWORD_LENGTH = 8;

let loginLockIntervalId = null;

function readLoginSecurityState() {
  try {
    const raw = localStorage.getItem(LOGIN_SECURITY_KEY);
    if (!raw) {
      return { failedAttempts: 0, lockCount: 0, lockUntil: 0 };
    }
    const parsed = JSON.parse(raw);
    return {
      failedAttempts: Number(parsed?.failedAttempts) || 0,
      lockCount: Number(parsed?.lockCount) || 0,
      lockUntil: Number(parsed?.lockUntil) || 0
    };
  } catch (_) {
    return { failedAttempts: 0, lockCount: 0, lockUntil: 0 };
  }
}

function writeLoginSecurityState(state) {
  try {
    localStorage.setItem(
      LOGIN_SECURITY_KEY,
      JSON.stringify({
        failedAttempts: Math.max(0, Number(state.failedAttempts) || 0),
        lockCount: Math.max(0, Number(state.lockCount) || 0),
        lockUntil: Math.max(0, Number(state.lockUntil) || 0)
      })
    );
  } catch (_) {}
}

function resetLoginSecurityState() {
  writeLoginSecurityState({ failedAttempts: 0, lockCount: 0, lockUntil: 0 });
  if (loginLockIntervalId) {
    clearInterval(loginLockIntervalId);
    loginLockIntervalId = null;
  }
  if (loginSubmitBtn) {
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.textContent = "Masuk";
  }
}

function getRemainingLockSeconds() {
  const secState = readLoginSecurityState();
  const diffMs = secState.lockUntil - Date.now();
  return diffMs > 0 ? Math.ceil(diffMs / 1000) : 0;
}

function syncLoginLockUI() {
  if (!loginSubmitBtn) return;
  const remaining = getRemainingLockSeconds();

  if (remaining > 0) {
    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = `Terkunci (${remaining}d)`;
    if (!loginLockIntervalId) {
      loginLockIntervalId = setInterval(() => {
        const left = getRemainingLockSeconds();
        if (left > 0) {
          loginSubmitBtn.disabled = true;
          loginSubmitBtn.textContent = `Terkunci (${left}d)`;
        } else {
          clearInterval(loginLockIntervalId);
          loginLockIntervalId = null;
          loginSubmitBtn.disabled = false;
          loginSubmitBtn.textContent = "Masuk";
          if (loginFeedback && loginFeedback.textContent.startsWith("Terlalu banyak percobaan")) {
            loginFeedback.textContent = "";
          }
        }
      }, 500);
    }
    return true;
  }

  if (loginLockIntervalId) {
    clearInterval(loginLockIntervalId);
    loginLockIntervalId = null;
  }
  loginSubmitBtn.disabled = false;
  loginSubmitBtn.textContent = "Masuk";
  return false;
}

function recordFailedLoginAttempt() {
  const current = readLoginSecurityState();
  const nextFailed = current.failedAttempts + 1;

  if (nextFailed >= MAX_ATTEMPTS_BEFORE_LOCK) {
    const nextLockCount = current.lockCount + 1;
    // Kunci pertama 30 detik, lalu berlipat dua setiap kali terkunci lagi: 30, 60, 120, dst.
    const lockSeconds = BASE_LOCK_SECONDS * Math.pow(2, nextLockCount - 1);
    const lockUntil = Date.now() + lockSeconds * 1000;

    writeLoginSecurityState({
      failedAttempts: 0,
      lockCount: nextLockCount,
      lockUntil
    });
    syncLoginLockUI();
    return `Email atau kata sandi salah. Tombol Masuk dikunci selama ${lockSeconds} detik.`;
  }

  writeLoginSecurityState({
    failedAttempts: nextFailed,
    lockCount: current.lockCount,
    lockUntil: 0
  });
  const remainingAttempts = MAX_ATTEMPTS_BEFORE_LOCK - nextFailed;
  return `Email atau kata sandi salah. Sisa percobaan: ${remainingAttempts}.`;
}
// =========================================================================

const EYE_OPEN_SVG = `
  <svg class="eye-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>
`;
const EYE_CLOSED_SVG = `
  <svg class="eye-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94"></path>
    <path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-3.17 4.46"></path>
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"></path>
    <line x1="1" y1="1" x2="23" y2="23"></line>
  </svg>
`;

let currentUser = null;
let journalsMap = {};
let dayOneItems = [];
let archiveItems = [];
let pendingNoteActivityId = null;
let activeArchiveFilter = "all";

let isAccountEmailVisible = false;
let isAccountUidVisible = false;

const todayDate = new Date();
let viewYear = todayDate.getFullYear();
let viewMonth = todayDate.getMonth();

// Sinkronkan status kunci saat halaman dimuat ulang
syncLoginLockUI();

function setEyeButtonState(btn, visible) {
  if (!btn) return;
  btn.setAttribute("aria-pressed", visible ? "true" : "false");
  btn.innerHTML = visible ? EYE_CLOSED_SVG : EYE_OPEN_SVG;
}

function bindPasswordToggle(inputEl, btnEl) {
  if (!inputEl || !btnEl) return;
  btnEl.addEventListener("click", () => {
    const showText = inputEl.type === "password";
    inputEl.type = showText ? "text" : "password";
    setEyeButtonState(btnEl, showText);
  });
}

bindPasswordToggle(loginPasswordInput, toggleLoginPasswordBtn);
bindPasswordToggle(registerPasswordInput, toggleRegisterPasswordBtn);

function maskEmail(email) {
  if (!email || email === "-") return "-";
  const parts = String(email).split("@");
  if (parts.length !== 2) return "••••••••••";
  const local = parts[0];
  const domain = parts[1];
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}${"•".repeat(Math.max(4, local.length - prefix.length))}@${domain}`;
}

function maskUid(uid) {
  if (!uid || uid === "-") return "UID: ••••••••";
  const str = String(uid);
  if (str.length <= 6) return `UID: ${"•".repeat(str.length)}`;
  return `UID: ${str.slice(0, 3)}${"•".repeat(8)}${str.slice(-3)}`;
}

function renderAccountSecrets() {
  const realEmail = currentUser?.email || "-";
  const realUid = currentUser?.uid || "-";

  if (accountEmail) {
    accountEmail.textContent = isAccountEmailVisible ? realEmail : maskEmail(realEmail);
  }
  if (accountUid) {
    accountUid.textContent = isAccountUidVisible ? `UID: ${realUid}` : maskUid(realUid);
  }
  setEyeButtonState(toggleAccountEmailBtn, isAccountEmailVisible);
  setEyeButtonState(toggleAccountUidBtn, isAccountUidVisible);
}

toggleAccountEmailBtn?.addEventListener("click", () => {
  isAccountEmailVisible = !isAccountEmailVisible;
  renderAccountSecrets();
});

toggleAccountUidBtn?.addEventListener("click", () => {
  isAccountUidVisible = !isAccountUidVisible;
  renderAccountSecrets();
});

editNameBtn?.addEventListener("click", () => {
  if (!currentUser) return;
  accountNameFeedback.textContent = "";
  accountNameInput.value = accountName.textContent === "-" ? "" : accountName.textContent;
  editNameForm.classList.remove("hidden");
  accountNameInput.focus();
});

cancelNameBtn?.addEventListener("click", () => {
  editNameForm.classList.add("hidden");
  accountNameFeedback.textContent = "";
});

editNameForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const nextName = accountNameInput.value.trim();
  if (!nextName) {
    accountNameFeedback.textContent = "Nama panggilan tidak boleh kosong.";
    triggerShake(editNameForm);
    return;
  }

  accountNameFeedback.textContent = "";
  accountName.textContent = nextName;
  editNameForm.classList.add("hidden");
  showToast("Nama panggilan diperbarui!");

  try {
    if (auth.currentUser) {
      await updateProfile(auth.currentUser, { displayName: nextName });
    }
  } catch (_) {}

  try {
    await setDoc(
      doc(db, "users", currentUser.uid),
      { displayName: nextName, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (_) {}
});

sendResetEmailBtn?.addEventListener("click", async () => {
  const targetEmail = currentUser?.email;
  if (!targetEmail) {
    accountSecurityFeedback.className = "feedback-msg";
    accountSecurityFeedback.textContent = "Email akun tidak tersedia untuk reset kata sandi.";
    return;
  }

  accountSecurityFeedback.className = "feedback-msg";
  accountSecurityFeedback.textContent = "";
  sendResetEmailBtn.disabled = true;

  try {
    await sendPasswordResetEmail(auth, targetEmail);
    accountSecurityFeedback.className = "feedback-msg success-text";
    accountSecurityFeedback.textContent = "Tautan reset kata sandi telah dikirim ke email kamu.";
    showToast("Email reset kata sandi terkirim!");
  } catch (_) {
    accountSecurityFeedback.className = "feedback-msg";
    accountSecurityFeedback.textContent = "Gagal mengirim email reset. Coba beberapa saat lagi.";
  } finally {
    sendResetEmailBtn.disabled = false;
  }
});

function applyTheme(theme, persistToServer = false) {
  const safeTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", safeTheme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
  } catch (_) {}

  if (themeStatusLabel) {
    themeStatusLabel.textContent =
      safeTheme === "dark" ? "Mode Gelap (Galaksi)" : "Mode Terang (Es Biru)";
  }
  if (prefThemeLight && prefThemeDark) {
    prefThemeLight.classList.toggle("active", safeTheme === "light");
    prefThemeDark.classList.toggle("active", safeTheme === "dark");
  }

  if (persistToServer && currentUser) {
    setDoc(
      doc(db, "users", currentUser.uid),
      { theme: safeTheme, updatedAt: serverTimestamp() },
      { merge: true }
    ).catch(() => {});
  }
}

try {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme, false);
  }
} catch (_) {}

function toDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayKey() {
  const d = new Date(todayDate);
  d.setDate(d.getDate() - 1);
  return toDateKey(d);
}

function diffDaysKey(olderKey, newerKey) {
  if (!olderKey || !newerKey) return 0;
  const [y1, m1, d1] = olderKey.split("-").map(Number);
  const [y2, m2, d2] = newerKey.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.max(1, Math.round((t2 - t1) / (1000 * 60 * 60 * 24)) + 1);
}

const todayKey = toDateKey(todayDate);
const yesterdayKey = getYesterdayKey();

function formatDateID(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

todayDisplay.textContent = formatDateID(todayKey);
dayoneTodayLabel.textContent = formatDateID(todayKey);

function triggerShake(el) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

function showToast(text) {
  successToastText.textContent = text;
  successToast.classList.remove("hidden");
  setTimeout(() => successToast.classList.add("hidden"), 2400);
}

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function updateStatsSummary() {
  if (statDiaryCount) statDiaryCount.textContent = String(Object.keys(journalsMap).length);
  if (statDayoneCount) statDayoneCount.textContent = String(dayOneItems.length);
  if (statArchiveCount) statArchiveCount.textContent = String(archiveItems.length);
}

function translateAuthError(errorCode, context = "login") {
  if (errorCode === "auth/too-many-requests") {
    return "Terlalu banyak percobaan. Coba lagi nanti.";
  }
  if (context === "login") {
    if (
      errorCode === "auth/invalid-email" ||
      errorCode === "auth/user-not-found" ||
      errorCode === "auth/wrong-password" ||
      errorCode === "auth/invalid-credential"
    ) {
      return recordFailedLoginAttempt();
    }
  }
  switch (errorCode) {
    case "auth/invalid-email":
      return "Format email belum benar.";
    case "auth/email-already-in-use":
      return "Email ini sudah terdaftar. Silakan masuk saja.";
    case "auth/weak-password":
      return `Kata sandi minimal harus ${MIN_REGISTER_PASSWORD_LENGTH} karakter.`;
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Jendela masuk ditutup sebelum selesai. Coba lagi.";
    case "auth/operation-not-allowed":
      return "Metode masuk ini belum diaktifkan di Firebase Console.";
    case "auth/unauthorized-domain":
      return "Alamat situs (domain) ini belum terdaftar di daftar domain resmi Firebase.";
    case "auth/network-request-failed":
      return "Koneksi internet sedang bermasalah. Coba lagi sebentar.";
    default:
      return context === "login"
        ? "Email atau kata sandi salah."
        : "Tidak dapat memproses pendaftaran. Periksa kembali data kamu.";
  }
}

async function archiveBrokenStreaksIfNeeded() {
  if (!currentUser) return;
  for (const item of dayOneItems) {
    const streak = Number(item.streak || 0);
    const lastChecked = item.lastCheckedDate || "";
    if (streak > 0 && lastChecked && lastChecked < yesterdayKey) {
      const startKey = item.streakStartDate || lastChecked;
      const totalDays = diffDaysKey(startKey, lastChecked);
      const archiveRecord = {
        type: "streak",
        title: item.title || "Tantangan Day One",
        icon: item.icon || "🔥",
        streakDays: streak,
        startDate: startKey,
        endDate: lastChecked,
        durationLabel: `Day 1 – Day ${totalDays}`,
        note: item.lastNote || "",
        archivedAt: serverTimestamp()
      };

      try {
        const ref = await addDoc(collection(db, "users", currentUser.uid, "archives"), archiveRecord);
        archiveItems.unshift({ id: ref.id, ...archiveRecord });
      } catch (_) {}

      item.streak = 0;
      item.streakStartDate = "";
      item.lastNote = "";
      try {
        await setDoc(doc(db, "users", currentUser.uid, "dayOneChallenges", item.id), {
          streak: 0,
          streakStartDate: "",
          lastNote: "",
          updatedAt: serverTimestamp()
        }, { merge: true });
      } catch (_) {}
    }
  }
}

async function loadAllUserData() {
  if (!currentUser) return;

  journalsMap = {};
  dayOneItems = [];
  archiveItems = [];

  try {
    const userDoc = await getDoc(doc(db, "users", currentUser.uid));
    if (userDoc.exists()) {
      const data = userDoc.data();
      if (data.displayName) {
        accountName.textContent = data.displayName;
      }
      if (data.theme === "dark" || data.theme === "light") {
        applyTheme(data.theme, false);
      }
    }
  } catch (_) {}

  try {
    const jSnap = await getDocs(collection(db, "users", currentUser.uid, "journals"));
    jSnap.forEach((docSnap) => {
      journalsMap[docSnap.id] = docSnap.data();
    });
  } catch (_) {
    journalFeedback.textContent = "Catatan jurnal belum tersinkron ke server. Pastikan Firestore aktif.";
  }

  try {
    const cSnap = await getDocs(collection(db, "users", currentUser.uid, "dayOneChallenges"));
    cSnap.forEach((docSnap) => {
      dayOneItems.push({ id: docSnap.id, ...docSnap.data() });
    });
    dayOneItems.sort((a, b) => (a.createdOrder || 0) - (b.createdOrder || 0));
  } catch (_) {}

  try {
    const aSnap = await getDocs(collection(db, "users", currentUser.uid, "archives"));
    aSnap.forEach((docSnap) => {
      archiveItems.push({ id: docSnap.id, ...docSnap.data() });
    });
  } catch (_) {}

  await archiveBrokenStreaksIfNeeded();

  journalContent.value = journalsMap[todayKey]?.content || "";
  renderCalendar();
  renderJournalList();
  renderDayOneList();
  renderArchiveList();
  updateStatsSummary();
}

function renderDayOneList(animatedId = null) {
  dayoneListContainer.innerHTML = "";

  if (dayOneItems.length === 0) {
    dayoneListContainer.innerHTML = `
      <div class="empty-state">
        <p class="empty-title">Belum ada tantangan Day One.</p>
        <p class="empty-desc">Tekan tombol + di tengah untuk menambah aktivitas.</p>
      </div>
    `;
    return;
  }

  dayOneItems.forEach((item) => {
    const isCheckedToday = item.lastCheckedDate === todayKey;
    const streakNum = Number(item.streak || 0);
    const dayLabel = streakNum > 0 ? `Day ${streakNum}` : "Belum mulai (Day 1 saat dicentang)";
    const popClass = item.id === animatedId ? "streak-pop" : "";

    const card = document.createElement("div");
    card.className = "dayone-card";
    card.innerHTML = `
      <div class="dayone-card-top">
        <div class="dayone-meta">
          <span class="dayone-icon" aria-hidden="true">${escapeHtml(item.icon || "🔥")}</span>
          <div>
            <p class="dayone-title">${escapeHtml(item.title || "")}</p>
            <p class="dayone-target">${escapeHtml(item.target || "Centang setiap hari")}</p>
          </div>
        </div>
        <button
          type="button"
          class="check-btn btn-press ${isCheckedToday ? "checked" : ""}"
          data-id="${item.id}"
        >
          ${isCheckedToday ? "✓ Selesai Hari Ini" : "Centang Hari Ini"}
        </button>
      </div>
      <div class="dayone-footer">
        <div class="dayone-streak-pill ${popClass}">
          <span>🔥</span>
          <span>${dayLabel}</span>
        </div>
        <button type="button" class="delete-mini-btn btn-press" data-delete-id="${item.id}">
          Hapus
        </button>
      </div>
      ${
        isCheckedToday && item.todayNote
          ? `<p class="dayone-today-note">Catatan hari ini: ${escapeHtml(item.todayNote)}</p>`
          : ""
      }
    `;

    card.querySelector(".check-btn").addEventListener("click", () => handleToggleTodayCheck(item.id));
    card.querySelector(".delete-mini-btn").addEventListener("click", () => handleDeleteDayOne(item.id));

    dayoneListContainer.appendChild(card);
  });
}

async function handleDeleteDayOne(activityId) {
  if (!currentUser) return;
  const item = dayOneItems.find((d) => d.id === activityId);
  if (!item) return;

  dayOneItems = dayOneItems.filter((d) => d.id !== activityId);
  renderDayOneList();
  updateStatsSummary();
  showToast("Tantangan dihapus");

  try {
    await deleteDoc(doc(db, "users", currentUser.uid, "dayOneChallenges", activityId));
  } catch (_) {}
}

async function handleToggleTodayCheck(activityId) {
  if (!currentUser) return;
  const item = dayOneItems.find((d) => d.id === activityId);
  if (!item) return;

  const alreadyCheckedToday = item.lastCheckedDate === todayKey;

  if (alreadyCheckedToday) {
    const prevStreak = Math.max(0, Number(item.streak || 1) - 1);
    item.streak = prevStreak;
    item.lastCheckedDate = item.prevCheckedDate || "";
    item.todayNote = "";
    if (prevStreak === 0) item.streakStartDate = "";

    renderDayOneList();
    showToast("Centang hari ini dibatalkan");

    try {
      await setDoc(doc(db, "users", currentUser.uid, "dayOneChallenges", item.id), {
        streak: item.streak,
        lastCheckedDate: item.lastCheckedDate,
        streakStartDate: item.streakStartDate,
        todayNote: "",
        updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (_) {}
    return;
  }

  const isConsecutive = item.lastCheckedDate === yesterdayKey && Number(item.streak || 0) > 0;
  const nextStreak = isConsecutive ? Number(item.streak || 0) + 1 : 1;
  const nextStartDate = isConsecutive ? (item.streakStartDate || todayKey) : todayKey;

  item.prevCheckedDate = item.lastCheckedDate || "";
  item.streak = nextStreak;
  item.lastCheckedDate = todayKey;
  item.streakStartDate = nextStartDate;
  item.todayNote = "";

  renderDayOneList(item.id);
  showToast(`Day ${nextStreak} tercapai!`);

  try {
    await setDoc(doc(db, "users", currentUser.uid, "dayOneChallenges", item.id), {
      prevCheckedDate: item.prevCheckedDate,
      streak: item.streak,
      lastCheckedDate: item.lastCheckedDate,
      streakStartDate: item.streakStartDate,
      todayNote: "",
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (_) {}

  pendingNoteActivityId = item.id;
  dayoneNoteTitle.textContent = `${item.icon || "🔥"} ${item.title} — Day ${nextStreak}`;
  dayoneNoteSubtitle.textContent = "Ingin menambah catatan singkat untuk hari ini? Boleh dikosongkan.";
  dayoneNoteInput.value = "";
  dayoneNoteModal.classList.remove("hidden");
  dayoneNoteInput.focus();
}

function closeNoteModal() {
  pendingNoteActivityId = null;
  dayoneNoteModal.classList.add("hidden");
}

closeDayoneNoteBtn.addEventListener("click", closeNoteModal);
skipDayoneNoteBtn.addEventListener("click", closeNoteModal);

dayoneNoteForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser || !pendingNoteActivityId) {
    closeNoteModal();
    return;
  }

  const noteText = dayoneNoteInput.value.trim();
  const item = dayOneItems.find((d) => d.id === pendingNoteActivityId);
  closeNoteModal();

  if (!item || !noteText) return;

  item.todayNote = noteText;
  item.lastNote = noteText;
  renderDayOneList(item.id);
  showToast("Catatan hari ini disimpan!");

  try {
    await setDoc(doc(db, "users", currentUser.uid, "dayOneChallenges", item.id), {
      todayNote: noteText,
      lastNote: noteText,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (_) {}
});

function setArchiveFilter(filterName) {
  activeArchiveFilter = filterName;
  archiveFilterAll.classList.toggle("active", filterName === "all");
  archiveFilterDiary.classList.toggle("active", filterName === "diary");
  archiveFilterStreak.classList.toggle("active", filterName === "streak");
  renderArchiveList();
}

archiveFilterAll.addEventListener("click", () => setArchiveFilter("all"));
archiveFilterDiary.addEventListener("click", () => setArchiveFilter("diary"));
archiveFilterStreak.addEventListener("click", () => setArchiveFilter("streak"));

function renderArchiveList() {
  archiveListContainer.innerHTML = "";

  const pastDiaryEntries = Object.keys(journalsMap)
    .filter((k) => k < todayKey)
    .sort((a, b) => b.localeCompare(a))
    .map((dateKey) => ({
      kind: "diary",
      sortKey: dateKey,
      dateKey,
      content: journalsMap[dateKey]?.content || ""
    }));

  const endedStreaks = archiveItems.map((arc) => ({
    kind: "streak",
    sortKey: arc.endDate || arc.startDate || "0000-00-00",
    ...arc
  }));

  let combined = [];
  if (activeArchiveFilter === "all") {
    combined = [...pastDiaryEntries, ...endedStreaks].sort((a, b) =>
      String(b.sortKey).localeCompare(String(a.sortKey))
    );
  } else if (activeArchiveFilter === "diary") {
    combined = pastDiaryEntries;
  } else {
    combined = endedStreaks;
  }

  if (combined.length === 0) {
    archiveListContainer.innerHTML = `
      <div class="empty-state">
        <p class="empty-title">Belum ada arsip pada kategori ini.</p>
        <p class="empty-desc">Diary hari sebelumnya dan streak yang berakhir akan muncul di sini.</p>
      </div>
    `;
    return;
  }

  combined.forEach((entry) => {
    const card = document.createElement("div");
    card.className = "archive-card";
    if (entry.kind === "diary") {
      card.innerHTML = `
        <div class="archive-card-head">
          <p class="archive-title">📖 ${formatDateID(entry.dateKey)}</p>
          <span class="archive-type-badge">Diary</span>
        </div>
        <p class="archive-note">${escapeHtml(entry.content)}</p>
      `;
    } else {
      card.innerHTML = `
        <div class="archive-card-head">
          <p class="archive-title">${escapeHtml(entry.icon || "🔥")} ${escapeHtml(entry.title || "Streak Berakhir")}</p>
          <span class="archive-type-badge">Streak</span>
        </div>
        <p class="archive-meta">Rentang: ${escapeHtml(entry.durationLabel || `${entry.startDate || "-"} s/d ${entry.endDate || "-"}`)}</p>
        ${entry.note ? `<p class="archive-note">Catatan: ${escapeHtml(entry.note)}</p>` : ""}
      `;
    }
    archiveListContainer.appendChild(card);
  });
}

function renderCalendar() {
  const monthDate = new Date(viewYear, viewMonth, 1);
  calendarMonthLabel.textContent = monthDate.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric"
  });

  calendarGrid.innerHTML = "";
  const firstDay = monthDate.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement("div");
    empty.className = "cal-cell empty";
    calendarGrid.appendChild(empty);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-cell btn-press";
    btn.textContent = String(day);

    if (journalsMap[dateKey]) btn.classList.add("filled");
    if (dateKey === todayKey) btn.classList.add("today");
    if (dateKey > todayKey) btn.classList.add("future");

    btn.addEventListener("click", () => {
      if (dateKey === todayKey) {
        journalContent.focus();
      } else if (dateKey > todayKey) {
        readJournalDate.textContent = formatDateID(dateKey);
        readJournalStatus.textContent = "Belum bisa diisi";
        readJournalBody.textContent = "Hari berikutnya belum bisa diisi. Fokus menulis untuk hari ini saja.";
        readJournalModal.classList.remove("hidden");
      } else {
        const entry = journalsMap[dateKey];
        readJournalDate.textContent = formatDateID(dateKey);
        readJournalStatus.textContent = "Terkunci (Hanya Baca)";
        readJournalBody.textContent = entry?.content || "Tidak ada catatan diary pada tanggal ini.";
        readJournalModal.classList.remove("hidden");
      }
    });

    calendarGrid.appendChild(btn);
  }
}

function renderJournalList() {
  const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-`;
  const entries = Object.keys(journalsMap)
    .filter((k) => k.startsWith(prefix))
    .sort((a, b) => a.localeCompare(b));

  journalListContainer.innerHTML = "";
  if (entries.length === 0) {
    journalListContainer.innerHTML = `
      <div class="empty-state">
        <p class="empty-title">Belum ada diary di bulan ini.</p>
        <p class="empty-desc">Tulis diary pertamamu untuk hari ini.</p>
      </div>
    `;
    return;
  }

  entries.forEach((key) => {
    const item = document.createElement("div");
    item.className = "journal-list-item";
    item.innerHTML = `
      <p class="journal-list-item-date">${formatDateID(key)}</p>
      <p class="journal-list-item-text">${escapeHtml(journalsMap[key].content || "")}</p>
    `;
    item.addEventListener("click", () => {
      if (key === todayKey) {
        journalContent.focus();
      } else {
        readJournalDate.textContent = formatDateID(key);
        readJournalStatus.textContent = "Terkunci (Hanya Baca)";
        readJournalBody.textContent = journalsMap[key].content || "";
        readJournalModal.classList.remove("hidden");
      }
    });
    journalListContainer.appendChild(item);
  });
}

journalForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const text = journalContent.value.trim();

  if (!text) {
    journalFeedback.textContent = "Tulis sedikit catatan sebelum menyimpan.";
    triggerShake(journalForm);
    return;
  }

  journalFeedback.textContent = "";
  try {
    await setDoc(doc(db, "users", currentUser.uid, "journals", todayKey), {
      date: todayKey,
      content: text,
      updatedAt: serverTimestamp()
    }, { merge: true });

    journalsMap[todayKey] = { date: todayKey, content: text };
    renderCalendar();
    renderJournalList();
    updateStatsSummary();
    showToast("Diary hari ini tersimpan!");
  } catch (err) {
    journalFeedback.textContent = "Gagal menyimpan diary. Pastikan Firestore sudah aktif dan aturan keamanannya benar.";
    triggerShake(journalForm);
  }
});

modeGridBtn.addEventListener("click", () => {
  modeGridBtn.classList.add("active");
  modeListBtn.classList.remove("active");
  journalGridView.classList.remove("hidden");
  journalListView.classList.add("hidden");
});

modeListBtn.addEventListener("click", () => {
  modeListBtn.classList.add("active");
  modeGridBtn.classList.remove("active");
  journalListView.classList.remove("hidden");
  journalGridView.classList.add("hidden");
});

prevMonthBtn.addEventListener("click", () => {
  viewMonth -= 1;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  }
  renderCalendar();
  renderJournalList();
});

nextMonthBtn.addEventListener("click", () => {
  viewMonth += 1;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  renderCalendar();
  renderJournalList();
});

closeReadJournalBtn.addEventListener("click", () => {
  readJournalModal.classList.add("hidden");
});

function openAppForUser(user) {
  resetLoginSecurityState();
  currentUser = user;
  isAccountEmailVisible = false;
  isAccountUidVisible = false;
  authScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  accountName.textContent = user.displayName || "Pengguna Diary Stride";
  editNameForm.classList.add("hidden");
  accountSecurityFeedback.textContent = "";
  renderAccountSecrets();
  loadAllUserData();
}

getRedirectResult(auth)
  .then(async (result) => {
    if (result?.user) {
      openAppForUser(result.user);
      try {
        await setDoc(doc(db, "users", result.user.uid), {
          displayName: result.user.displayName || "Pengguna Diary Stride",
          email: result.user.email,
          lastLoginAt: serverTimestamp()
        }, { merge: true });
      } catch (_) {}
    }
  })
  .catch(() => {});

onAuthStateChanged(auth, (user) => {
  if (user) {
    openAppForUser(user);
  } else {
    currentUser = null;
    isAccountEmailVisible = false;
    isAccountUidVisible = false;
    appShell.classList.add("hidden");
    authScreen.classList.remove("hidden");
    syncLoginLockUI();
  }
});

tabLogin.addEventListener("click", () => {
  tabLogin.classList.add("active");
  tabRegister.classList.remove("active");
  loginForm.classList.add("active");
  registerForm.classList.remove("active");
  loginFeedback.textContent = "";
  registerFeedback.textContent = "";
  syncLoginLockUI();
});

tabRegister.addEventListener("click", () => {
  tabRegister.classList.add("active");
  tabLogin.classList.remove("active");
  registerForm.classList.add("active");
  loginForm.classList.remove("active");
  loginFeedback.textContent = "";
  registerFeedback.textContent = "";
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (syncLoginLockUI()) {
    const left = getRemainingLockSeconds();
    loginFeedback.textContent = `Terlalu banyak percobaan. Coba lagi dalam ${left} detik.`;
    triggerShake(loginForm);
    return;
  }

  const email = document.getElementById("login-email").value.trim();
  const password = loginPasswordInput.value;

  if (!email || !password) {
    loginFeedback.textContent = recordFailedLoginAttempt();
    triggerShake(loginForm);
    return;
  }

  loginFeedback.textContent = "";
  loginSubmitBtn.disabled = true;
  loginSubmitBtn.textContent = "Memproses...";

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    openAppForUser(cred.user);
  } catch (err) {
    loginFeedback.textContent = translateAuthError(err?.code, "login");
    triggerShake(loginForm);
  } finally {
    syncLoginLockUI();
  }
});

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("register-name").value.trim();
  const email = document.getElementById("register-email").value.trim();
  const password = registerPasswordInput.value;

  if (!name || !email || !password) {
    registerFeedback.textContent = "Lengkapi nama, email, dan kata sandi untuk mendaftar.";
    triggerShake(registerForm);
    return;
  }

  if (password.length < MIN_REGISTER_PASSWORD_LENGTH) {
    registerFeedback.textContent = `Kata sandi minimal ${MIN_REGISTER_PASSWORD_LENGTH} karakter.`;
    triggerShake(registerForm);
    return;
  }

  registerFeedback.textContent = "";
  registerSubmitBtn.disabled = true;
  registerSubmitBtn.textContent = "Membuat akun...";

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    try {
      await updateProfile(credential.user, { displayName: name });
    } catch (_) {}

    openAppForUser({
      ...credential.user,
      displayName: name
    });

    try {
      await setDoc(doc(db, "users", credential.user.uid), {
        displayName: name,
        email: credential.user.email,
        createdAt: serverTimestamp()
      }, { merge: true });
    } catch (_) {}
  } catch (err) {
    registerFeedback.textContent = translateAuthError(err?.code, "register");
    triggerShake(registerForm);
  } finally {
    registerSubmitBtn.disabled = false;
    registerSubmitBtn.textContent = "Buat Akun";
  }
});

googleAuthBtn.addEventListener("click", async () => {
  loginFeedback.textContent = "";
  googleAuthBtn.disabled = true;

  try {
    const result = await signInWithPopup(auth, googleProvider);
    openAppForUser(result.user);
    try {
      await setDoc(doc(db, "users", result.user.uid), {
        displayName: result.user.displayName || "Pengguna Diary Stride",
        email: result.user.email,
        lastLoginAt: serverTimestamp()
      }, { merge: true });
    } catch (_) {}
  } catch (err) {
    if (err?.code === "auth/popup-blocked") {
      try {
        await signInWithRedirect(auth, googleProvider);
        return;
      } catch (redirErr) {
        loginFeedback.textContent = translateAuthError(redirErr?.code, "google");
        triggerShake(loginForm);
      }
    } else {
      loginFeedback.textContent = translateAuthError(err?.code, "google");
      triggerShake(loginForm);
    }
  } finally {
    googleAuthBtn.disabled = false;
  }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
});

themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next, true);
});

prefThemeLight.addEventListener("click", () => applyTheme("light", true));
prefThemeDark.addEventListener("click", () => applyTheme("dark", true));

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.getAttribute("data-target");
    const titleText = btn.getAttribute("data-title");

    navItems.forEach((item) => item.classList.remove("active"));
    btn.classList.add("active");

    viewSections.forEach((sec) => sec.classList.remove("active"));
    const targetSec = document.getElementById(targetId);
    if (targetSec) targetSec.classList.add("active");

    if (titleText) pageTitle.textContent = titleText;
  });
});

openAddActivityBtn.addEventListener("click", () => {
  activityFeedback.textContent = "";
  addActivityForm.reset();
  addActivityModal.classList.remove("hidden");
  document.getElementById("activity-title").focus();
});

closeAddActivityBtn.addEventListener("click", () => {
  addActivityModal.classList.add("hidden");
});

addActivityForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  const title = document.getElementById("activity-title").value.trim();
  const icon = document.getElementById("activity-icon").value.trim() || "🔥";
  const target = document.getElementById("activity-target").value.trim() || "Centang setiap hari";

  if (!title) {
    activityFeedback.textContent = "Judul tantangan wajib diisi.";
    triggerShake(addActivityForm);
    return;
  }

  activityFeedback.textContent = "";
  const newItem = {
    title,
    icon,
    target,
    streak: 0,
    lastCheckedDate: "",
    prevCheckedDate: "",
    streakStartDate: "",
    todayNote: "",
    lastNote: "",
    createdOrder: Date.now()
  };

  addActivityModal.classList.add("hidden");

  try {
    const docRef = await addDoc(collection(db, "users", currentUser.uid, "dayOneChallenges"), {
      ...newItem,
      createdAt: serverTimestamp()
    });
    dayOneItems.push({ id: docRef.id, ...newItem });
  } catch (_) {
    dayOneItems.push({ id: "local-" + Date.now(), ...newItem });
  }

  renderDayOneList();
  updateStatsSummary();
  showToast("Aktivitas Day One ditambahkan!");

  const dayOneNavBtn = document.querySelector('.nav-item[data-target="view-daftar-day-one"]');
  if (dayOneNavBtn) dayOneNavBtn.click();
});
