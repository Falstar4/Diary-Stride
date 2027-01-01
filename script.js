// Mengimpor layanan Firebase Authentication dan Firestore dari firebase.js
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  fetchSignInMethodsForEmail,
  updateProfile,
  EmailAuthProvider,
  linkWithCredential,
  updatePassword,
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

const accountName = document.getElementById("account-name");
const accountEmail = document.getElementById("account-email");
const editNameBtn = document.getElementById("edit-name-btn");
const editNameForm = document.getElementById("edit-name-form");
const accountNameInput = document.getElementById("account-name-input");
const cancelNameBtn = document.getElementById("cancel-name-btn");
const accountNameFeedback = document.getElementById("account-name-feedback");
const sendResetEmailBtn = document.getElementById("send-reset-email-btn");
const openSetPasswordBtn = document.getElementById("open-set-password-btn");
const setPasswordForm = document.getElementById("set-password-form");
const accountNewPasswordInput = document.getElementById("account-new-password-input");
const cancelSetPasswordBtn = document.getElementById("cancel-set-password-btn");
const saveSetPasswordBtn = document.getElementById("save-set-password-btn");
const accountPasswordFeedback = document.getElementById("account-password-feedback");
const passwordLinkStatusDesc = document.getElementById("password-link-status-desc");
const accountSecurityFeedback = document.getElementById("account-security-feedback");
const toggleAccountEmailBtn = document.getElementById("toggle-account-email");
const logoutBtn = document.getElementById("logout-btn");
const statDiaryCount = document.getElementById("stat-diary-count");
const statDayoneCount = document.getElementById("stat-dayone-count");
const statArchiveCount = document.getElementById("stat-archive-count");
const themeStatusLabel = document.getElementById("theme-status-label");
const prefThemeSystem = document.getElementById("pref-theme-system");
const prefThemeLight = document.getElementById("pref-theme-light");
const prefThemeDark = document.getElementById("pref-theme-dark");

const dailyReminderBanner = document.getElementById("daily-reminder-banner");
const dailyReminderDesc = document.getElementById("daily-reminder-desc");
const focusJournalReminderBtn = document.getElementById("focus-journal-reminder-btn");
const reminderTimeInput = document.getElementById("reminder-time-input");
const toggleReminderBtn = document.getElementById("toggle-reminder-btn");
const exportDiaryPdfBtn = document.getElementById("export-diary-pdf-btn");
const accountExportPdfBtn = document.getElementById("account-export-pdf-btn");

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

const todayDisplay = document.getElementById("today-display");
const modeGridBtn = document.getElementById("mode-grid-btn");
const modeListBtn = document.getElementById("mode-list-btn");
const journalGridView = document.getElementById("journal-grid-view");
const journalListView = document.getElementById("journal-list-view");
const journalForm = document.getElementById("journal-form");
const journalContent = document.getElementById("journal-content");
const journalFeedback = document.getElementById("journal-feedback");
const moodChoiceBtns = document.querySelectorAll(".mood-choice-btn");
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
const REMINDER_STORAGE_KEY = "diary-stride-reminder";
const MOOD_EMOJIS = { 1: "😔", 2: "😕", 3: "😐", 4: "🙂", 5: "😄" };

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


const MAX_LOCK_SECONDS = 3600;
const MIN_HUMAN_INTERACTION_MS = 350;
let loginFormFirstInteractionAt = 0;

function markLoginHumanInteraction() {
  if (!loginFormFirstInteractionAt) {
    loginFormFirstInteractionAt = Date.now();
  }
}

document.getElementById("login-email")?.addEventListener("input", markLoginHumanInteraction);
loginPasswordInput?.addEventListener("input", markLoginHumanInteraction);
loginForm?.addEventListener("focusin", markLoginHumanInteraction);

function isLikelyAutomatedBotSubmission() {
  if (!loginFormFirstInteractionAt) return true;
  return Date.now() - loginFormFirstInteractionAt < MIN_HUMAN_INTERACTION_MS;
}

async function syncSecurityStateToUserDoc(state) {
  if (!currentUser) return;
  try {
    await setDoc(
      doc(db, "users", currentUser.uid),
      {
        loginSecurity: {
          failedAttempts: Math.max(0, Number(state.failedAttempts) || 0),
          lockCount: Math.max(0, Number(state.lockCount) || 0),
          lockUntil: Math.max(0, Number(state.lockUntil) || 0),
          updatedAt: serverTimestamp()
        }
      },
      { merge: true }
    );
  } catch (_) {}
}

function recordFailedLoginAttempt(botDetected = false) {
  const current = readLoginSecurityState();
  const nextFailed = botDetected ? MAX_ATTEMPTS_BEFORE_LOCK : current.failedAttempts + 1;

  if (nextFailed >= MAX_ATTEMPTS_BEFORE_LOCK) {
    const nextLockCount = current.lockCount + 1;
    const rawSeconds = BASE_LOCK_SECONDS * Math.pow(2, nextLockCount - 1);
    const lockSeconds = Math.min(MAX_LOCK_SECONDS, rawSeconds);
    const lockUntil = Date.now() + lockSeconds * 1000;

    const nextState = {
      failedAttempts: 0,
      lockCount: nextLockCount,
      lockUntil
    };
    writeLoginSecurityState(nextState);
    syncSecurityStateToUserDoc(nextState);
    syncLoginLockUI();
    return botDetected
      ? `Aktivitas tidak wajar terdeteksi. Tombol Masuk dikunci selama ${lockSeconds} detik.`
      : `Email atau kata sandi salah. Tombol Masuk dikunci selama ${lockSeconds} detik.`;
  }

  const nextState = {
    failedAttempts: nextFailed,
    lockCount: current.lockCount,
    lockUntil: 0
  };
  writeLoginSecurityState(nextState);
  syncSecurityStateToUserDoc(nextState);
  const remainingAttempts = MAX_ATTEMPTS_BEFORE_LOCK - nextFailed;
  return `Email atau kata sandi salah. Sisa percobaan: ${remainingAttempts}.`;
}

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
let selectedTodayMood = null;
let dayOneItems = [];
let archiveItems = [];
let pendingNoteActivityId = null;
let activeArchiveFilter = "all";

let isAccountEmailVisible = false;
let isAccountUidVisible = false;

const todayDate = new Date();
let viewYear = todayDate.getFullYear();
let viewMonth = todayDate.getMonth();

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

const PENDING_GOOGLE_PASSWORD_LINK_KEY = "diary-stride-pending-pw-link";

function savePendingPasswordLink(email, password) {
  try {
    sessionStorage.setItem(
      PENDING_GOOGLE_PASSWORD_LINK_KEY,
      JSON.stringify({ email: String(email || "").trim().toLowerCase(), password })
    );
  } catch (_) {}
}

function readPendingPasswordLink() {
  try {
    const raw = sessionStorage.getItem(PENDING_GOOGLE_PASSWORD_LINK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.email || !parsed?.password) return null;
    return { email: String(parsed.email).trim().toLowerCase(), password: String(parsed.password) };
  } catch (_) {
    return null;
  }
}

function clearPendingPasswordLink() {
  try {
    sessionStorage.removeItem(PENDING_GOOGLE_PASSWORD_LINK_KEY);
  } catch (_) {}
}

function updatePasswordProviderStatusUI(user) {
  if (!passwordLinkStatusDesc || !openSetPasswordBtn) return;
  const hasPassword = Array.isArray(user?.providerData) &&
    user.providerData.some((p) => p?.providerId === "password");
  const hasGoogle = Array.isArray(user?.providerData) &&
    user.providerData.some((p) => p?.providerId === "google.com");

  if (hasPassword && hasGoogle) {
    passwordLinkStatusDesc.textContent = "Terhubung dengan Google & Kata Sandi (bisa login keduanya)";
    openSetPasswordBtn.textContent = "Ubah Sandi";
  } else if (hasPassword) {
    passwordLinkStatusDesc.textContent = "Login dengan Email & Kata Sandi aktif";
    openSetPasswordBtn.textContent = "Ubah Sandi";
  } else if (hasGoogle) {
    passwordLinkStatusDesc.textContent = "Akun Google belum memiliki kata sandi — klik Atur Sandi untuk mengaktifkan";
    openSetPasswordBtn.textContent = "Atur Sandi";
  } else {
    passwordLinkStatusDesc.textContent = "Hubungkan atau perbarui kata sandi untuk masuk tanpa Google";
    openSetPasswordBtn.textContent = "Atur Sandi";
  }
}

async function linkPasswordToCurrentGoogleUserIfNeeded(user) {
  if (!user || !user.email) return;
  const pending = readPendingPasswordLink();
  if (!pending) return;

  const userEmailNorm = String(user.email).trim().toLowerCase();
  if (pending.email !== userEmailNorm) {
    clearPendingPasswordLink();
    return;
  }

  const hasPasswordProvider = Array.isArray(user.providerData) &&
    user.providerData.some((p) => p?.providerId === "password");

  if (hasPasswordProvider) {
    try {
      await updatePassword(user, pending.password);
      clearPendingPasswordLink();
      showToast("Kata sandi akun berhasil diperbarui!");
    } catch (_) {
      clearPendingPasswordLink();
    }
    return;
  }

  try {
    const cred = EmailAuthProvider.credential(user.email, pending.password);
    await linkWithCredential(user, cred);
    clearPendingPasswordLink();
    showToast("Kata sandi berhasil dihubungkan ke akun Google!");
  } catch (err) {
    if (err?.code === "auth/provider-already-linked") {
      try {
        await updatePassword(user, pending.password);
      } catch (_) {}
      clearPendingPasswordLink();
    } else if (err?.code === "auth/credential-already-in-use") {
      clearPendingPasswordLink();
      if (accountSecurityFeedback) {
        accountSecurityFeedback.className = "feedback-msg";
        accountSecurityFeedback.textContent =
          "Kata sandi tersebut sudah dipakai akun email lain. Gunakan kata sandi yang berbeda atau masuk langsung dengan email & sandi.";
      }
    }
  }
}

openSetPasswordBtn?.addEventListener("click", () => {
  if (!currentUser || !setPasswordForm) return;
  if (accountPasswordFeedback) accountPasswordFeedback.textContent = "";
  if (accountNewPasswordInput) accountNewPasswordInput.value = "";
  setPasswordForm.classList.remove("hidden");
  accountNewPasswordInput?.focus();
});

cancelSetPasswordBtn?.addEventListener("click", () => {
  setPasswordForm?.classList.add("hidden");
  if (accountPasswordFeedback) accountPasswordFeedback.textContent = "";
});

setPasswordForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const activeUser = auth.currentUser || currentUser;
  if (!activeUser) return;

  const newPass = accountNewPasswordInput?.value || "";
  if (newPass.length < MIN_REGISTER_PASSWORD_LENGTH) {
    if (accountPasswordFeedback) {
      accountPasswordFeedback.className = "feedback-msg";
      accountPasswordFeedback.textContent = `Kata sandi minimal ${MIN_REGISTER_PASSWORD_LENGTH} karakter.`;
    }
    triggerShake(setPasswordForm);
    return;
  }

  if (saveSetPasswordBtn) {
    saveSetPasswordBtn.disabled = true;
    saveSetPasswordBtn.textContent = "Menyimpan...";
  }
  if (accountPasswordFeedback) accountPasswordFeedback.textContent = "";

  try {
    const hasPasswordProvider = Array.isArray(activeUser.providerData) &&
      activeUser.providerData.some((p) => p?.providerId === "password");

    if (hasPasswordProvider) {
      await updatePassword(activeUser, newPass);
      showToast("Kata sandi berhasil diperbarui!");
    } else if (activeUser.email) {
      const cred = EmailAuthProvider.credential(activeUser.email, newPass);
      await linkWithCredential(activeUser, cred);
      showToast("Kata sandi berhasil dihubungkan ke akun!");
    }

    setPasswordForm.classList.add("hidden");
    updatePasswordProviderStatusUI(activeUser);
  } catch (err) {
    if (accountPasswordFeedback) {
      accountPasswordFeedback.className = "feedback-msg";
      if (err?.code === "auth/requires-recent-login") {
        accountPasswordFeedback.textContent =
          "Demi keamanan, keluar lalu masuk kembali dengan Google terlebih dahulu sebelum mengatur kata sandi.";
      } else if (err?.code === "auth/credential-already-in-use") {
        accountPasswordFeedback.textContent =
          "Kredensial email & sandi ini sudah terhubung ke akun lain.";
      } else {
        accountPasswordFeedback.textContent =
          "Tidak dapat menyimpan kata sandi saat ini. Coba masuk ulang lewat Google lalu coba lagi.";
      }
    }
    triggerShake(setPasswordForm);
  } finally {
    if (saveSetPasswordBtn) {
      saveSetPasswordBtn.disabled = false;
      saveSetPasswordBtn.textContent = "Simpan Sandi";
    }
  }
});

async function getSignInMethodsSafe(email) {
  try {
    return await fetchSignInMethodsForEmail(auth, email);
  } catch (_) {
    return [];
  }
}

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
  setEyeButtonState(toggleAccountEmailBtn, isAccountEmailVisible);
}

toggleAccountEmailBtn?.addEventListener("click", () => {
  isAccountEmailVisible = !isAccountEmailVisible;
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

sendResetEmailBtn?.addEventListener("click", () => {
  accountSecurityFeedback.className = "feedback-msg";
  accountSecurityFeedback.textContent = "Password tidak dapat di reset.";
});

const systemDarkMedia =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

function getSystemPrefersDark() {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  return false;
}

function resolveEffectiveTheme(mode) {
  if (mode === "light" || mode === "dark") return mode;
  return getSystemPrefersDark() ? "dark" : "light";
}

function getCurrentThemeMode() {
  return document.documentElement.getAttribute("data-theme-mode") || "system";
}

function applyThemeMode(mode, persistToServer = false) {
  const safeMode = mode === "light" || mode === "dark" ? mode : "system";
  const effectiveTheme = resolveEffectiveTheme(safeMode);
  document.documentElement.setAttribute("data-theme", effectiveTheme);
  document.documentElement.setAttribute("data-theme-mode", safeMode);

  try {
    localStorage.setItem(THEME_STORAGE_KEY, safeMode);
  } catch (_) {}

  if (themeStatusLabel) {
    if (safeMode === "system") {
      themeStatusLabel.textContent = `Menyesuaikan Sistem (${effectiveTheme === "dark" ? "Gelap" : "Terang"})`;
    } else {
      themeStatusLabel.textContent =
        effectiveTheme === "dark" ? "Mode Gelap (Galaksi)" : "Mode Terang (Es Biru)";
    }
  }

  if (themeToggle) {
    themeToggle.textContent =
      safeMode === "system"
        ? `Sistem (${effectiveTheme === "dark" ? "Gelap" : "Terang"})`
        : effectiveTheme === "dark"
          ? "Gelap"
          : "Terang";
  }

  prefThemeSystem?.classList.toggle("active", safeMode === "system");
  prefThemeLight?.classList.toggle("active", safeMode === "light");
  prefThemeDark?.classList.toggle("active", safeMode === "dark");

  if (persistToServer && currentUser) {
    setDoc(
      doc(db, "users", currentUser.uid),
      { themeMode: safeMode, theme: effectiveTheme, updatedAt: serverTimestamp() },
      { merge: true }
    ).catch(() => {});
  }
}

function getSavedThemeModeOrSystem() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
  } catch (_) {}
  return "system";
}

function syncThemeWithSystemIfNeeded() {
  if (getCurrentThemeMode() === "system") {
    applyThemeMode("system", false);
  }
}

try {
  applyThemeMode(getSavedThemeModeOrSystem(), false);
} catch (_) {
  applyThemeMode("system", false);
}

if (systemDarkMedia) {
  if (typeof systemDarkMedia.addEventListener === "function") {
    systemDarkMedia.addEventListener("change", syncThemeWithSystemIfNeeded);
  } else if (typeof systemDarkMedia.addListener === "function") {
    systemDarkMedia.addListener(syncThemeWithSystemIfNeeded);
  }
}

window.addEventListener("focus", syncThemeWithSystemIfNeeded);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    syncThemeWithSystemIfNeeded();
  }
});

function readReminderSettings() {
  try {
    const raw = localStorage.getItem(REMINDER_STORAGE_KEY);
    if (!raw) return { enabled: true, time: "20:00", lastNotifiedDate: "" };
    const parsed = JSON.parse(raw);
    return {
      enabled: parsed?.enabled !== false,
      time: typeof parsed?.time === "string" && parsed.time ? parsed.time : "20:00",
      lastNotifiedDate: typeof parsed?.lastNotifiedDate === "string" ? parsed.lastNotifiedDate : ""
    };
  } catch (_) {
    return { enabled: true, time: "20:00", lastNotifiedDate: "" };
  }
}

function writeReminderSettings(next) {
  try {
    localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(next));
  } catch (_) {}
}

function updateReminderUI() {
  const settings = readReminderSettings();
  if (reminderTimeInput) reminderTimeInput.value = settings.time;
  if (toggleReminderBtn) {
    toggleReminderBtn.textContent = settings.enabled ? "Aktif" : "Nonaktif";
    toggleReminderBtn.setAttribute("aria-pressed", settings.enabled ? "true" : "false");
  }

  const hasTodayJournal = Boolean(journalsMap[todayKey]?.content?.trim());
  if (!dailyReminderBanner) return;

  if (!settings.enabled || hasTodayJournal) {
    dailyReminderBanner.classList.add("hidden");
    return;
  }

  dailyReminderBanner.classList.remove("hidden");
  if (dailyReminderDesc) {
    dailyReminderDesc.textContent = `Pengingat harian pukul ${settings.time} — belum ada diary untuk hari ini.`;
  }
}

function checkScheduledReminderNotification() {
  const settings = readReminderSettings();
  if (!settings.enabled) return;
  const hasTodayJournal = Boolean(journalsMap[todayKey]?.content?.trim());
  if (hasTodayJournal || settings.lastNotifiedDate === todayKey) return;

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const nowHM = `${hh}:${mm}`;

  if (nowHM >= settings.time) {
    settings.lastNotifiedDate = todayKey;
    writeReminderSettings(settings);
    showToast(`Pengingat: saatnya menulis diary hari ini (${settings.time})`);
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      try {
        new Notification("Diary Stride", {
          body: "Jangan lupa tulis jurnal harianmu hari ini."
        });
      } catch (_) {}
    }
  }
}

toggleReminderBtn?.addEventListener("click", async () => {
  const settings = readReminderSettings();
  const nextEnabled = !settings.enabled;
  if (nextEnabled && typeof Notification !== "undefined" && Notification.permission === "default") {
    try {
      await Notification.requestPermission();
    } catch (_) {}
  }
  writeReminderSettings({ ...settings, enabled: nextEnabled });
  updateReminderUI();
  showToast(nextEnabled ? "Pengingat harian diaktifkan" : "Pengingat harian dimatikan");
});

reminderTimeInput?.addEventListener("change", () => {
  const settings = readReminderSettings();
  const nextTime = reminderTimeInput.value || "20:00";
  writeReminderSettings({ ...settings, time: nextTime, lastNotifiedDate: "" });
  updateReminderUI();
  showToast(`Waktu pengingat diatur ke ${nextTime}`);
});

focusJournalReminderBtn?.addEventListener("click", () => {
  const homeNav = document.querySelector('.nav-item[data-target="view-hari-ini"]');
  if (homeNav) homeNav.click();
  journalContent?.focus();
});

setInterval(checkScheduledReminderNotification, 30000);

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

const appSkeletonScreen = document.getElementById("app-skeleton-screen");



function runSharedElementAppLaunch() {
  const originEl = document.querySelector('[data-shared-origin="brand"]');
  const targetEl = pageTitle;

  if (appShell) {
    appShell.classList.remove("app-launch-enter");
    void appShell.offsetWidth;
    appShell.classList.add("app-launch-enter");
    setTimeout(() => appShell.classList.remove("app-launch-enter"), 400);
  }

  if (!originEl || !targetEl) return;
  const startRect = originEl.getBoundingClientRect();
  const endRect = targetEl.getBoundingClientRect();
  if (!startRect.width || !endRect.width) return;

  const flyer = document.createElement("div");
  flyer.className = "shared-element-flyer";
  flyer.innerHTML = `<img src="logo.jpg" alt="" /><span>Diary Stride</span>`;
  flyer.style.left = `${startRect.left}px`;
  flyer.style.top = `${startRect.top}px`;
  flyer.style.transform = "translate(0px, 0px) scale(1)";
  flyer.style.opacity = "0.95";
  document.body.appendChild(flyer);

  requestAnimationFrame(() => {
    const dx = endRect.left - startRect.left;
    const dy = endRect.top - startRect.top;
    flyer.style.transform = `translate(${dx}px, ${dy}px) scale(0.86)`;
    flyer.style.opacity = "0";
  });

  setTimeout(() => {
    flyer.remove();
  }, 400);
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

function setSelectedMood(moodValue) {
  const parsed = Number(moodValue);
  selectedTodayMood = parsed >= 1 && parsed <= 5 ? parsed : null;
  moodChoiceBtns.forEach((btn) => {
    const val = Number(btn.getAttribute("data-mood"));
    btn.classList.toggle("active", selectedTodayMood === val);
  });
}

moodChoiceBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const val = Number(btn.getAttribute("data-mood"));
    setSelectedMood(selectedTodayMood === val ? null : val);
  });
});



function exportDiaryToPDF() {
  const entries = Object.keys(journalsMap)
    .sort((a, b) => a.localeCompare(b))
    .map((key) => ({
      dateKey: key,
      dateLabel: formatDateID(key),
      mood: Number(journalsMap[key]?.mood) || 0,
      content: journalsMap[key]?.content || ""
    }))
    .filter((item) => item.content.trim().length > 0);

  if (entries.length === 0) {
    showToast("Belum ada isi diary untuk diekspor");
    return;
  }

  const authorName = escapeHtml(accountName?.textContent || "Pengguna Diary Stride");
  const rowsHtml = entries
    .map((item) => {
      const moodBadge = item.mood >= 1 && item.mood <= 5
        ? ` — Mood: ${MOOD_EMOJIS[item.mood]} (${item.mood}/5)`
        : "";
      return `
        <article style="border:1px solid #cbd5e1;border-radius:10px;padding:14px 16px;margin-bottom:14px;page-break-inside:avoid;">
          <div style="font-weight:700;font-size:14px;margin-bottom:6px;color:#0f172a;">
            ${escapeHtml(item.dateLabel)}${moodBadge}
          </div>
          <div style="font-size:13px;line-height:1.6;white-space:pre-wrap;color:#1e293b;">
            ${escapeHtml(item.content)}
          </div>
        </article>
      `;
    })
    .join("");

  const printWin = window.open("", "_blank", "width=820,height=680");
  if (!printWin) {
    showToast("Izinkan pop-up untuk mengekspor PDF");
    return;
  }

  printWin.document.open();
  printWin.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8" />
      <title>Buku Harian - Diary Stride</title>
      <style>
        body { font-family: system-ui, -apple-system, sans-serif; margin: 28px; color: #0f172a; }
        h1 { font-size: 20px; margin-bottom: 4px; }
        .sub { font-size: 12px; color: #475569; margin-bottom: 20px; }
      </style>
    </head>
    <body>
      <h1>Buku Harian — Diary Stride</h1>
      <p class="sub">Penulis: ${authorName} · Total Entri: ${entries.length}</p>
      ${rowsHtml}
    </body>
    </html>
  `);
  printWin.document.close();
  printWin.focus();
  setTimeout(() => {
    printWin.print();
  }, 200);
}

exportDiaryPdfBtn?.addEventListener("click", exportDiaryToPDF);
accountExportPdfBtn?.addEventListener("click", exportDiaryToPDF);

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
  showSkeletonScreen();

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
      if (data.themeMode === "system" || data.themeMode === "light" || data.themeMode === "dark") {
        applyThemeMode(data.themeMode, false);
      } else if (data.theme === "dark" || data.theme === "light") {
        applyThemeMode(data.theme, false);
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

  await Promise.race([archiveBrokenStreaksIfNeeded().catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);

  journalContent.value = journalsMap[todayKey]?.content || journalContent.value;
  setPostSaveActionsVisible(Boolean(journalsMap[todayKey]));
  setSelectedMood(journalsMap[todayKey]?.mood || null);
  renderCalendar();
  renderJournalList();
  renderDayOneList();
  renderArchiveList();
  updateStatsSummary();
  updateReminderUI();
  checkScheduledReminderNotification();
  hideSkeletonScreen();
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

closeDayoneNoteBtn?.addEventListener("click", closeNoteModal);
skipDayoneNoteBtn?.addEventListener("click", closeNoteModal);

dayoneNoteForm?.addEventListener("submit", async (e) => {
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

archiveFilterAll?.addEventListener("click", () => setArchiveFilter("all"));
archiveFilterDiary?.addEventListener("click", () => setArchiveFilter("diary"));
archiveFilterStreak?.addEventListener("click", () => setArchiveFilter("streak"));

function renderArchiveList() {
  archiveListContainer.innerHTML = "";

  const pastDiaryEntries = Object.keys(journalsMap)
    .filter((k) => k < todayKey)
    .sort((a, b) => b.localeCompare(a))
    .map((dateKey) => ({
      kind: "diary",
      sortKey: dateKey,
      dateKey,
      mood: Number(journalsMap[dateKey]?.mood) || 0,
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
      const moodSuffix = entry.mood >= 1 && entry.mood <= 5 ? ` · ${MOOD_EMOJIS[entry.mood]}` : "";
      card.innerHTML = `
        <div class="archive-card-head">
          <p class="archive-title">📖 ${formatDateID(entry.dateKey)}${moodSuffix}</p>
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
  if (!calendarMonthLabel || !calendarGrid) return;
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
        const moodLine = entry?.mood >= 1 && entry?.mood <= 5 ? `Mood: ${MOOD_EMOJIS[entry.mood]} (${entry.mood}/5)

` : "";
        readJournalDate.textContent = formatDateID(dateKey);
        readJournalStatus.textContent = "Terkunci (Hanya Baca)";
        readJournalBody.textContent = moodLine + (entry?.content || "Tidak ada catatan diary pada tanggal ini.");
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
    const moodVal = Number(journalsMap[key]?.mood) || 0;
    const moodTag = moodVal >= 1 && moodVal <= 5 ? ` ${MOOD_EMOJIS[moodVal]}` : "";
    const item = document.createElement("div");
    item.className = "journal-list-item";
    item.innerHTML = `
      <p class="journal-list-item-date">${formatDateID(key)}${moodTag}</p>
      <p class="journal-list-item-text">${escapeHtml(journalsMap[key].content || "")}</p>
    `;
    item.addEventListener("click", () => {
      if (key === todayKey) {
        journalContent.focus();
      } else {
        const mLine = moodVal >= 1 && moodVal <= 5 ? `Mood: ${MOOD_EMOJIS[moodVal]} (${moodVal}/5)

` : "";
        readJournalDate.textContent = formatDateID(key);
        readJournalStatus.textContent = "Terkunci (Hanya Baca)";
        readJournalBody.textContent = mLine + (journalsMap[key].content || "");
        readJournalModal.classList.remove("hidden");
      }
    });
    journalListContainer.appendChild(item);
  });
}

const postSaveDiaryActions = document.getElementById("post-save-diary-actions");
const postSaveViewBtn = document.getElementById("post-save-view-btn");
const postSaveEditBtn = document.getElementById("post-save-edit-btn");
const postSaveRemoveBtn = document.getElementById("post-save-remove-btn");
const postSaveCloseBtn = document.getElementById("post-save-close-btn");
const saveJournalBtn = document.getElementById("save-journal-btn");

function setPostSaveActionsVisible(visible) {
  if (!postSaveDiaryActions) return;
  postSaveDiaryActions.classList.toggle("hidden", !visible);
}

function setTodayJournalEditorClosed(closed) {
  journalContent?.classList.toggle("hidden", closed);
  saveJournalBtn?.classList.toggle("hidden", closed);
  document.querySelector(".mood-selector-row")?.classList.toggle("hidden", closed);
  postSaveCloseBtn?.classList.toggle("hidden", closed);
  if (postSaveDiaryActions && !postSaveDiaryActions.classList.contains("hidden")) {
    postSaveViewBtn?.classList.remove("hidden");
    postSaveEditBtn?.classList.remove("hidden");
    postSaveRemoveBtn?.classList.remove("hidden");
  }
}

postSaveViewBtn?.addEventListener("click", () => {
  const entry = journalsMap[todayKey];
  const contentText = entry?.content || journalContent?.value?.trim() || "";
  if (!contentText) {
    journalFeedback.textContent = "Belum ada isi diary untuk dilihat.";
    return;
  }
  const moodVal = Number(entry?.mood ?? selectedTodayMood) || 0;
  const moodLine = moodVal >= 1 && moodVal <= 5 ? `Mood: ${MOOD_EMOJIS[moodVal]} (${moodVal}/5)\n\n` : "";
  readJournalDate.textContent = formatDateID(todayKey);
  readJournalStatus.textContent = "Diary Hari Ini";
  readJournalBody.textContent = moodLine + contentText;
  readJournalModal.classList.remove("hidden");
});

postSaveEditBtn?.addEventListener("click", () => {
  setTodayJournalEditorClosed(false);
  journalContent.value = journalsMap[todayKey]?.content || journalContent.value || "";
  journalContent?.focus();
});

postSaveRemoveBtn?.addEventListener("click", async () => {
  if (!currentUser || !confirm("Hapus diary hari ini?")) return;
  delete journalsMap[todayKey];
  journalContent.value = "";
  setSelectedMood(null);
  setTodayJournalEditorClosed(false);
  setPostSaveActionsVisible(false);
  journalFeedback.textContent = "";
  renderCalendar();
  renderJournalList();
  updateStatsSummary();
  updateReminderUI();
  showToast("Diary hari ini dihapus");

  try {
    await deleteDoc(doc(db, "users", currentUser.uid, "journals", todayKey));
  } catch (_) {}
});

postSaveCloseBtn?.addEventListener("click", () => {
  setTodayJournalEditorClosed(true);
  setPostSaveActionsVisible(true);
});

journalForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;
  const text = journalContent.value.trim();

  if (!text) {
    journalFeedback.textContent = "Tulis sedikit catatan sebelum menyimpan.";
    triggerShake(journalForm);
    return;
  }

  journalFeedback.textContent = "";
  const prevMood = journalsMap[todayKey]?.mood ?? null;
  const moodToSave = selectedTodayMood ?? prevMood;

  setDoc(doc(db, "users", currentUser.uid, "journals", todayKey), {
    date: todayKey,
    content: text,
    mood: moodToSave,
    updatedAt: serverTimestamp()
  }, { merge: true }).catch(() => {
    journalFeedback.textContent = "Gagal mengirim ke server. Periksa Firestore dan aturan keamanannya, lalu simpan lagi.";
    showToast("Diary belum tersimpan di server");
  });

  journalsMap[todayKey] = { ...(journalsMap[todayKey] || {}), date: todayKey, content: text, mood: moodToSave };
  setTodayJournalEditorClosed(false);
  setPostSaveActionsVisible(true);
  renderCalendar();
  renderJournalList();
  updateStatsSummary();
  updateReminderUI();
  showToast("Diary hari ini tersimpan!");
  saveJournalBtn.textContent = "Tersimpan ✓";
  setTimeout(() => (saveJournalBtn.textContent = "Simpan Diary"), 1500);
});

modeGridBtn?.addEventListener("click", () => {
  modeGridBtn.classList.add("active");
  modeListBtn.classList.remove("active");
  journalGridView.classList.remove("hidden");
  journalListView.classList.add("hidden");
});

modeListBtn?.addEventListener("click", () => {
  modeListBtn.classList.add("active");
  modeGridBtn.classList.remove("active");
  journalListView.classList.remove("hidden");
  journalGridView.classList.add("hidden");
});

prevMonthBtn?.addEventListener("click", () => {
  viewMonth -= 1;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  }
  renderCalendar();
  renderJournalList();
});

nextMonthBtn?.addEventListener("click", () => {
  viewMonth += 1;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  renderCalendar();
  renderJournalList();
});

closeReadJournalBtn?.addEventListener("click", () => {
  readJournalModal.classList.add("hidden");
});

function openAppForUser(user) {
  resetLoginSecurityState();
  currentUser = user;
  isAccountEmailVisible = false;
  isAccountUidVisible = false;
  authScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  runSharedElementAppLaunch();
  accountName.textContent = user.displayName || "Pengguna Diary Stride";
  editNameForm.classList.add("hidden");
  setPasswordForm?.classList.add("hidden");
  updatePasswordProviderStatusUI(user);
  accountSecurityFeedback.textContent = "";
  renderAccountSecrets();
  loadAllUserData();
  if (typeof pastikanKalenderMuncul === "function") pastikanKalenderMuncul();
}

getRedirectResult(auth)
  .then(async (result) => {
    if (result?.user) {
      await linkPasswordToCurrentGoogleUserIfNeeded(result.user);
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
    linkPasswordToCurrentGoogleUserIfNeeded(user).finally(() => {
      openAppForUser(user);
    });
  } else {
    currentUser = null;
    journalContent.value = "";
    hideSkeletonScreen();
    isAccountEmailVisible = false;
    isAccountUidVisible = false;
    appShell.classList.add("hidden");
    authScreen.classList.remove("hidden");
    syncLoginLockUI();
  }
});

tabLogin?.addEventListener("click", () => {
  tabLogin.classList.add("active");
  tabRegister.classList.remove("active");
  loginForm.classList.add("active");
  registerForm.classList.remove("active");
  loginFeedback.textContent = "";
  registerFeedback.textContent = "";
  syncLoginLockUI();
});

tabRegister?.addEventListener("click", () => {
  tabRegister.classList.add("active");
  tabLogin.classList.remove("active");
  registerForm.classList.add("active");
  loginForm.classList.remove("active");
  loginFeedback.textContent = "";
  registerFeedback.textContent = "";
});

loginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (syncLoginLockUI()) {
    const left = getRemainingLockSeconds();
    tampilPesan("error", `Terlalu banyak percobaan. Coba lagi dalam ${left} detik.`, "login-feedback");
    triggerShake(loginForm);
    return;
  }

  const email = document.getElementById("login-email").value.trim();
  const password = loginPasswordInput.value;

  if (!email) {
    tampilPesan("error", "Waduh Kamu Belum Mengisi Email nya 😨, tolong du isi dulu.", "login-feedback");
    triggerShake(loginForm);
    document.getElementById("login-email")?.focus();
    return;
  }

  if (!password) {
    tampilPesan("error", "Kata sandi belum diisi. Silakan masukkan kata sandi kamu dulu.", "login-feedback");
    triggerShake(loginForm);
    loginPasswordInput?.focus();
    return;
  }

  if (isLikelyAutomatedBotSubmission()) {
    tampilPesan("error", recordFailedLoginAttempt(true), "login-feedback");
    triggerShake(loginForm);
    return;
  }

  loginFeedback.textContent = "";
  loginSubmitBtn.disabled = true;
  loginSubmitBtn.textContent = "Memproses...";

  try {
    const cred = await signInWithEmailAndPassword(auth, email.toLowerCase(), password);
    clearPendingPasswordLink();
    openAppForUser(cred.user);
  } catch (err) {
    loginFeedback.className = "feedback-msg";
    if (
      err?.code === "auth/invalid-credential" ||
      err?.code === "auth/wrong-password" ||
      err?.code === "auth/user-not-found"
    ) {
      if (password.length >= MIN_REGISTER_PASSWORD_LENGTH) {
        savePendingPasswordLink(email, password);
      }
      const methods = await getSignInMethodsSafe(email);
      const hasPassword = Array.isArray(methods) && methods.includes("password");
      const hasGoogle = Array.isArray(methods) && methods.includes("google.com");

      if (hasGoogle && !hasPassword) {
        tampilPesan("info", "Akun ini terdaftar lewat Google. Klik 'Lanjutkan dengan Google' sekarang agar kata sandi yang kamu ketik langsung terhubung ke akun ini.", "login-feedback");
      } else {
        const baseMsg = translateAuthError(err?.code, "login");
        tampilPesan("error", `${baseMsg} Jika akun ini sebelumnya login lewat Google, klik 'Lanjutkan dengan Google' agar kata sandi yang kamu ketik langsung terhubung.`, "login-feedback");
      }
      triggerShake(loginForm);
    } else {
      tampilPesan("error", translateAuthError(err?.code, "login"), "login-feedback");
      triggerShake(loginForm);
    }
  } finally {
    syncLoginLockUI();
  }
});

registerForm?.addEventListener("submit", async (e) => {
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
    if (err?.code === "auth/email-already-in-use") {
      savePendingPasswordLink(email, password);
      registerFeedback.className = "feedback-msg success-text";
      registerFeedback.textContent =
        "Email ini sudah terdaftar. Jika akun memakai Google, klik 'Lanjutkan dengan Google' agar kata sandi ini langsung terhubung.";
    } else {
      registerFeedback.className = "feedback-msg";
      registerFeedback.textContent = translateAuthError(err?.code, "register");
    }
    triggerShake(registerForm);
  } finally {
    registerSubmitBtn.disabled = false;
    registerSubmitBtn.textContent = "Buat Akun";
  }
});

googleAuthBtn?.addEventListener("click", async () => {
  loginFeedback.textContent = "";
  googleAuthBtn.disabled = true;

  try {
    const result = await signInWithPopup(auth, googleProvider);
    await linkPasswordToCurrentGoogleUserIfNeeded(result.user);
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
    } else if (err?.code === "auth/account-exists-with-different-credential") {
      loginFeedback.className = "feedback-msg";
      loginFeedback.textContent =
        "Email ini sudah terdaftar. Masuk memakai kata sandi yang sudah dibuat, atau lanjutkan dengan Google untuk menghubungkan metode masuk.";
      triggerShake(loginForm);
    } else {
      loginFeedback.className = "feedback-msg";
      loginFeedback.textContent = translateAuthError(err?.code, "google");
      triggerShake(loginForm);
    }
  } finally {
    googleAuthBtn.disabled = false;
  }
});

logoutBtn?.addEventListener("click", async () => {
  await signOut(auth);
  const loginEmailEl = document.getElementById("login-email");
  if (loginEmailEl) loginEmailEl.value = "";
  if (loginPasswordInput) loginPasswordInput.value = "";
  if (typeof tampilPesan === "function") tampilPesan("", "", "login-feedback");
  if (loginFeedback) {
    loginFeedback.textContent = "";
    loginFeedback.className = "feedback-msg";
  }
});

themeToggle?.addEventListener("click", () => {
  const effective = document.documentElement.getAttribute("data-theme") || "light";
  const next = effective === "dark" ? "light" : "dark";
  applyThemeMode(next, true);
});

prefThemeSystem?.addEventListener("click", () => applyThemeMode("system", true));
prefThemeLight?.addEventListener("click", () => applyThemeMode("light", true));
prefThemeDark?.addEventListener("click", () => applyThemeMode("dark", true));

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.getAttribute("data-target");
    const titleText = btn.getAttribute("data-title");

    navItems.forEach((item) => item.classList.remove("active"));
    btn.classList.add("active");

    viewSections.forEach((sec) => sec.classList.remove("active"));
    const targetSec = targetId ? document.getElementById(targetId) : null;
    if (targetSec) {
      targetSec.classList.add("active");
      targetSec.querySelectorAll(".ds-fade-up").forEach((el) => {
        el.classList.add("is-visible");
      });
    }

    if (titleText && pageTitle) {
      pageTitle.textContent = titleText;
    }

    if (targetId === "view-hari-ini" && typeof pastikanKalenderMuncul === "function") {
      setTimeout(pastikanKalenderMuncul, 30);
    }
  });
});

openAddActivityBtn?.addEventListener("click", () => {
  activityFeedback.textContent = "";
  addActivityForm.reset();
  addActivityModal.classList.remove("hidden");
  document.getElementById("activity-title").focus();
});

closeAddActivityBtn?.addEventListener("click", () => {
  addActivityModal.classList.add("hidden");
});

addActivityForm?.addEventListener("submit", async (e) => {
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


if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

window.addEventListener("online", () => {
  syncConnectionStatusLabel();
  showToast("Koneksi kembali aktif — data offline tersinkron otomatis");
  if (currentUser) {
    loadAllUserData().catch(() => {});
  }
});

window.addEventListener("offline", () => {
  syncConnectionStatusLabel();
  showToast("Mode offline aktif — perubahan tetap tersimpan di perangkat");
});


const openingProgressCircle = document.getElementById("opening-progress-circle");
const openingProgressLabel = document.getElementById("opening-progress-label");
const connectionStatusBadge = document.getElementById("connection-status-badge");
const realtimeClockDisplay = document.getElementById("realtime-clock-display");
const notFound404Screen = document.getElementById("not-found-404-screen");
const backFrom404Btn = document.getElementById("back-from-404-btn");
const authCardEl = document.querySelector(".auth-card");

const RING_CIRCUMFERENCE = 2 * Math.PI * 26;
let progressRingTimerId = null;
let currentRingPercent = 0;

function setProgressRingValue(pct) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  currentRingPercent = clamped;
  if (openingProgressCircle) {
    const offset = RING_CIRCUMFERENCE - (clamped / 100) * RING_CIRCUMFERENCE;
    openingProgressCircle.style.strokeDashoffset = String(offset);
  }
  if (openingProgressLabel) {
    openingProgressLabel.textContent = `Memuat... ${Math.round(clamped)}%`;
  }
}

function showSkeletonScreen() {
  appSkeletonScreen?.classList.remove("hidden");
  setProgressRingValue(18);
  if (progressRingTimerId) clearInterval(progressRingTimerId);
  progressRingTimerId = setInterval(() => {
    if (currentRingPercent < 88) {
      setProgressRingValue(currentRingPercent + 12);
    }
  }, 120);
}

function hideSkeletonScreen() {
  if (progressRingTimerId) {
    clearInterval(progressRingTimerId);
    progressRingTimerId = null;
  }
  setProgressRingValue(100);
  setTimeout(() => {
    appSkeletonScreen?.classList.add("hidden");
  }, 140);
}

function syncRealtimeDateTime() {
  const now = new Date();
  if (todayDisplay) {
    todayDisplay.textContent = now.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }
  if (realtimeClockDisplay) {
    realtimeClockDisplay.textContent = now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }
}

syncRealtimeDateTime();
setInterval(syncRealtimeDateTime, 1000);

function syncConnectionStatusLabel() {
  const online = navigator.onLine;
  document.querySelectorAll(".connection-badge").forEach((badge) => {
    badge.textContent = online ? "Terhubung: live" : "Terputus: no internet";
    badge.classList.toggle("is-live", online);
    badge.classList.toggle("is-offline", !online);
  });
}

syncConnectionStatusLabel();

// Interaksi visual login
let typingClearTimeout = null;
function pulseAuthTyping() {
  if (!authCardEl) return;
  authCardEl.classList.add("is-typing");
  if (typingClearTimeout) clearTimeout(typingClearTimeout);
  typingClearTimeout = setTimeout(() => {
    authCardEl.classList.remove("is-typing");
  }, 350);
}

document.getElementById("login-email")?.addEventListener("input", pulseAuthTyping);
loginPasswordInput?.addEventListener("input", pulseAuthTyping);
document.getElementById("register-email")?.addEventListener("input", pulseAuthTyping);
registerPasswordInput?.addEventListener("input", pulseAuthTyping);

loginForm?.addEventListener("submit", () => {
  authCardEl?.classList.add("is-submitting");
  setTimeout(() => authCardEl?.classList.remove("is-submitting"), 300);
});

// Halaman 404 khusus dengan tombol kembali
function open404Page() {
  notFound404Screen?.classList.remove("hidden");
}

function close404Page() {
  notFound404Screen?.classList.add("hidden");
}

backFrom404Btn?.addEventListener("click", () => {
  close404Page();
  const homeNav = document.querySelector('.nav-item[data-target="view-hari-ini"]');
  if (homeNav && currentUser) {
    homeNav.click();
  }
});

window.addEventListener("hashchange", () => {
  if (window.location.hash && window.location.hash !== "#" && !window.location.hash.startsWith("#view-")) {
    open404Page();
  } else {
    close404Page();
  }
});


function triggerVisualFeedback(el, message) {
  if (el) {
    el.classList.remove("btn-press");
    void el.offsetWidth;
    el.classList.add("btn-press");
  }
  if (message) {
    showToast(message);
  }
}

document.querySelectorAll("button").forEach((btn) => {
  if (!btn.classList.contains("spring-btn")) {
    btn.classList.add("spring-btn");
  }
});

setProgressRingValue(25);


// Login interaktif: maskot bereaksi pada kolom yang dipakai
const loginBuddy = document.getElementById("login-buddy");
function updateLoginBuddy() {
  const el = document.activeElement;
  let face = "🙂";
  if (el?.id?.endsWith("-password")) face = el.type === "password" ? "🙈" : "🐵";
  else if (el?.id?.endsWith("-email") || el?.id === "register-name") face = el.value ? "😄" : "👀";
  if (loginBuddy && loginBuddy.textContent !== face) loginBuddy.textContent = face;
}
["focusin", "focusout", "input", "click"].forEach((type) =>
  authCardEl?.addEventListener(type, () => setTimeout(updateLoginBuddy, 0))
);

// Visual feedback: getar singkat saat tombol ditekan (HP yang mendukung)
document.addEventListener("click", (e) => {
  if (e.target.closest("button")) navigator.vibrate?.(10);
});


// =========================================================================
// TANGGAL LOKAL PENGGUNA (YYYY-MM-DD)
// =========================================================================
function getTanggalLokalHariIni(dateObj = new Date()) {
  const thn = dateObj.getFullYear();
  const bln = String(dateObj.getMonth() + 1).padStart(2, "0");
  const tgl = String(dateObj.getDate()).padStart(2, "0");
  return `${thn}-${bln}-${tgl}`;
}

let activeLocalDateKey = getTanggalLokalHariIni();

// =========================================================================
// 3. KOTAK PESAN ESTETIK DI HALAMAN LOGIN: tampilPesan(jenis, teks)
// =========================================================================
let pesanLoginTimer = null;

function tampilPesan(jenis, teks, targetContainerId = "login-feedback") {
  const box = document.getElementById(targetContainerId);
  if (!box) return;

  if (pesanLoginTimer) {
    clearTimeout(pesanLoginTimer);
    pesanLoginTimer = null;
  }

  if (!teks) {
    box.innerHTML = "";
    box.className = "";
    return;
  }

  const normalized = jenis === "sukses" || jenis === "info" ? jenis : "error";
  const ikonMap = {
    error: "!",
    sukses: "✓",
    info: "i"
  };

  box.className = `auth-msg-card auth-msg-${normalized}`;
  box.innerHTML = `
    <span class="auth-msg-icon" aria-hidden="true">${ikonMap[normalized]}</span>
    <span>${teks}</span>
  `;

  if (normalized === "sukses" || normalized === "info") {
    pesanLoginTimer = setTimeout(() => {
      if (box.classList.contains(`auth-msg-${normalized}`)) {
        box.innerHTML = "";
        box.className = "";
      }
    }, 4200);
  }
}

// =========================================================================
// 1. MODE UJI COBA (PENONTON TANPA DAFTAR - HANYA MEMORI / localStorage)
// =========================================================================
const DEMO_STORAGE_KEY = "diary_stride_demo_trial_v1";
let isDemoMode = false;

function kemarinUjiCoba() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function buatDataContohUjiCoba() {
  const hariIni = getTanggalLokalHariIni();
  return {
    journals: {
      [hariIni]: {
        date: hariIni,
        mood: 4,
        content: "Contoh diary hari ini: mulai membiasakan menulis singkat tanpa terburu-buru."
      },
      [kemarinUjiCoba()]: {
        date: kemarinUjiCoba(),
        mood: 5,
        content: "Contoh diary sebelumnya: konsisten menjaga langkah kecil sepanjang hari."
      }
    },
    challenges: [
      { id: "demo-c1", title: "Jurnal 5 Menit Sebelum Tidur", streak: 4, doneToday: true },
      { id: "demo-c2", title: "Jalan Kaki Santai 15 Menit", streak: 2, doneToday: false }
    ],
    moods: {
      [hariIni]: 4,
      [kemarinUjiCoba()]: 5
    }
  };
}

let demoState = buatDataContohUjiCoba();

function muatDataDemoDariLocalStorage() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      demoState = JSON.parse(raw);
    } else {
      demoState = buatDataContohUjiCoba();
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoState));
    }
  } catch (_) {
    demoState = buatDataContohUjiCoba();
  }
}

function bersihkanDataDemo() {
  demoState = buatDataContohUjiCoba();
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY);
  } catch (_) {}
}

function perbaruiBannerModeUjiCoba() {
  const banner = document.getElementById("demo-trial-banner");
  if (!banner) return;
  banner.classList.toggle("hidden", !isDemoMode);
}

function masukModeUjiCoba() {
  isDemoMode = true;
  muatDataDemoDariLocalStorage();
  perbaruiBannerModeUjiCoba();
  document.getElementById("auth-screen")?.classList.add("hidden");
  document.getElementById("app-shell")?.classList.remove("hidden");
  if (typeof journalsMap === "object") {
    Object.keys(journalsMap).forEach((k) => delete journalsMap[k]);
    Object.assign(journalsMap, demoState.journals);
  }
  dayOneItems = demoState.challenges.map((c) => ({ ...c, lastCheckedDate: c.doneToday ? todayKey : "" }));
  journalContent.value = journalsMap[todayKey]?.content || "";
  setTodayJournalEditorClosed(false);
  setPostSaveActionsVisible(Boolean(journalsMap[todayKey]));
  renderDayOneList();
  renderArchiveList();
  accountName.textContent = "Pengguna Uji Coba";
  accountEmail.textContent = "Belum daftar";
  if (typeof renderCalendar === "function") renderCalendar();
  if (typeof renderJournalList === "function") renderJournalList();
  if (typeof updateStatsSummary === "function") updateStatsSummary();
  renderStatusDiaryHariIni();
}

function keluarModeUjiCoba() {
  isDemoMode = false;
  bersihkanDataDemo();
  perbaruiBannerModeUjiCoba();
  document.getElementById("app-shell")?.classList.add("hidden");
  document.getElementById("auth-screen")?.classList.remove("hidden");
  tampilPesan("info", "Kamu keluar dari Mode Uji Coba.");
}

function tolakAksiSimpanDiModeUjiCoba() {
  tampilPesan("info", "Mode uji coba — data tidak disimpan. Daftar untuk menyimpan datamu.", "login-feedback");
  alert("Mode uji coba — data tidak disimpan. Daftar untuk menyimpan datamu.");
  return true;
}

// Mode uji coba: tombol yang mengubah data memberi pesan, bukan diam saja
["submit", "click"].forEach((type) =>
  document.addEventListener(type, (e) => {
    if (!isDemoMode) return;
    if (type === "click" && !e.target.closest(".check-btn, .delete-mini-btn, #post-save-remove-btn, #edit-name-btn, #toggle-reminder-btn, #open-set-password-btn")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    tolakAksiSimpanDiModeUjiCoba();
  }, true)
);

document.getElementById("demo-trial-btn")?.addEventListener("click", masukModeUjiCoba);
document.getElementById("demo-exit-btn")?.addEventListener("click", keluarModeUjiCoba);
document.getElementById("demo-register-btn")?.addEventListener("click", () => {
  keluarModeUjiCoba();
  document.getElementById("tab-register")?.click();
});

// Toggle ikon mata untuk kolom Buat Kata Sandi & Konfirmasi
function bindPasswordEyeToggle(btnId, inputId) {
  const btn = document.getElementById(btnId);
  const input = document.getElementById(inputId);
  if (!btn || !input) return;
  btn.addEventListener("click", () => {
    const isPass = input.type === "password";
    input.type = isPass ? "text" : "password";
  });
}
bindPasswordEyeToggle("toggle-link-new-password", "link-new-password-input");
bindPasswordEyeToggle("toggle-link-confirm-password", "link-confirm-password-input");

// =========================================================================
// 2. MENU "BUAT KATA SANDI" UNTUK PENGGUNA GOOGLE (linkWithCredential)
// =========================================================================
function perbaruiMenuBuatKataSandi(user) {
  const box = document.getElementById("google-set-password-box");
  const unlinkedPanel = document.getElementById("google-password-unlinked-panel");
  const linkedPanel = document.getElementById("google-password-linked-panel");
  if (!box || !unlinkedPanel || !linkedPanel || !user) return;

  const providerIds = (user.providerData || []).map((p) => p.providerId);
  const punyaGoogle = providerIds.includes("google.com");
  const punyaPassword = providerIds.includes("password");

  if (!punyaGoogle && !punyaPassword) {
    box.classList.add("hidden");
    return;
  }

  box.classList.remove("hidden");
  if (punyaPassword) {
    unlinkedPanel.classList.add("hidden");
    linkedPanel.classList.remove("hidden");
  } else {
    unlinkedPanel.classList.remove("hidden");
    linkedPanel.classList.add("hidden");
  }
}

document.getElementById("submit-link-password-btn")?.addEventListener("click", async () => {
  const user = auth.currentUser;
  const passInput = document.getElementById("link-new-password-input");
  const confirmInput = document.getElementById("link-confirm-password-input");
  const sandiBaru = passInput?.value || "";
  const konfirmasi = confirmInput?.value || "";

  if (!user || !user.email) {
    tampilPesan("error", "Email akun tidak ditemukan.", "link-password-feedback");
    return;
  }
  if (sandiBaru.length < 8) {
    tampilPesan("error", "Kata sandi minimal 8 karakter.", "link-password-feedback");
    return;
  }
  if (sandiBaru !== konfirmasi) {
    tampilPesan("error", "Konfirmasi kata sandi tidak cocok.", "link-password-feedback");
    return;
  }

  try {
    const credential = EmailAuthProvider.credential(user.email, sandiBaru);
    await linkWithCredential(user, credential);
    passInput.value = "";
    confirmInput.value = "";
    perbaruiMenuBuatKataSandi(auth.currentUser);
    tampilPesan(
      "sukses",
      "Kata sandi berhasil dibuat. Sekarang kamu bisa masuk pakai email + kata sandi juga.",
      "link-password-feedback"
    );
  } catch (err) {
    const code = err?.code || "";
    if (code === "auth/provider-already-linked") {
      perbaruiMenuBuatKataSandi(auth.currentUser);
      tampilPesan("info", "Kata sandi sudah aktif pada akun ini.", "link-password-feedback");
    } else if (code === "auth/weak-password") {
      tampilPesan("error", "Kata sandi terlalu lemah. Gunakan minimal 8 karakter.", "link-password-feedback");
    } else if (code === "auth/requires-recent-login") {
      tampilPesan(
        "error",
        "Sesi masuk sudah lama. Silakan masuk ulang pakai Google dulu, lalu coba lagi.",
        "link-password-feedback"
      );
    } else {
      tampilPesan("error", `Gagal membuat kata sandi: ${err?.message || code}`, "link-password-feedback");
    }
  }
});

// =========================================================================
// 4. ALUR SIMPAN DIARY HARI INI BERBASIS FIRESTORE + TANGGAL LOKAL
// =========================================================================
async function cekDokumenDiaryHariIni(uid, tanggalKey) {
  if (isDemoMode) {
    return demoState.journals?.[tanggalKey] || null;
  }
  if (!uid || !tanggalKey) return null;
  const snap = await getDoc(doc(db, "users", uid, "journals", tanggalKey));
  return snap.exists() ? snap.data() : null;
}

async function renderStatusDiaryHariIni() {
  const tanggalKey = getTanggalLokalHariIni();
  activeLocalDateKey = tanggalKey;

  const saveBtn = document.getElementById("save-journal-btn");
  const actionsGroup = document.getElementById("post-save-diary-actions");
  const textarea = document.getElementById("journal-content");
  const statusLabel = document.getElementById("today-write-status-label");

  let docHariIni = null;
  if (isDemoMode) {
    docHariIni = demoState.journals?.[tanggalKey] || null;
  } else if (auth.currentUser) {
    try {
      docHariIni = await cekDokumenDiaryHariIni(auth.currentUser.uid, tanggalKey);
      if (docHariIni && typeof journalsMap === "object") {
        journalsMap[tanggalKey] = docHariIni;
      } else if (!docHariIni && typeof journalsMap === "object") {
        delete journalsMap[tanggalKey];
      }
    } catch (_) {
      docHariIni = typeof journalsMap === "object" ? journalsMap[tanggalKey] || null : null;
    }
  }

  const sudahMenulis = Boolean(docHariIni);

  if (sudahMenulis) {
    if (statusLabel) statusLabel.textContent = "Sudah ditulis hari ini";
    saveBtn?.classList.add("hidden");
    actionsGroup?.classList.remove("hidden");
    if (textarea) {
      textarea.value = docHariIni.content || "";
      textarea.readOnly = true;
      textarea.classList.add("hidden");
    }
    document.querySelector(".mood-selector-row")?.classList.add("hidden");
    document.getElementById("post-save-close-btn")?.classList.add("hidden");
  } else {
    if (statusLabel) statusLabel.textContent = "Bisa diisi";
    if (saveBtn) {
      saveBtn.classList.remove("hidden");
      saveBtn.disabled = false;
      saveBtn.textContent = "Simpan Diary";
    }
    actionsGroup?.classList.add("hidden");
    if (textarea) {
      textarea.readOnly = false;
      textarea.classList.remove("hidden");
    }
    document.querySelector(".mood-selector-row")?.classList.remove("hidden");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderStatusDiaryHariIni();
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    isDemoMode = false;
    perbaruiBannerModeUjiCoba();
    perbaruiMenuBuatKataSandi(user);
    renderStatusDiaryHariIni();
  } else if (!isDemoMode) {
    document.getElementById("google-set-password-box")?.classList.add("hidden");
  }
});

setInterval(() => {
  const sekarangKey = getTanggalLokalHariIni();
  if (sekarangKey !== activeLocalDateKey) {
    activeLocalDateKey = sekarangKey;
    renderStatusDiaryHariIni();
  }
}, 30000);


// =========================================================================
// FITUR HARI ISTIRAHAT DAY ONE (Senin–Minggu, subkoleksi istirahat/[tanggal])
// =========================================================================
const DAYONE_MODE_LABELS = {
  umum: "Umum",
  olahraga: "Olahraga",
  belajar: "Belajar",
  tanpa_istirahat: "Tanpa Istirahat"
};

const DAYONE_MODE_DEFAULTS = {
  umum: 1,
  olahraga: 2,
  belajar: 1,
  tanpa_istirahat: 0
};

const BULAN_SHORT_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

function formatTanggalSingkatID(dateKey) {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return "-";
  const [y, m, d] = dateKey.split("-").map(Number);
  return `${d} ${BULAN_SHORT_ID[(m - 1) || 0]} ${y}`;
}

// Dapatkan rentang minggu Senin–Minggu untuk tanggal YYYY-MM-DD
function getMingguRange(dateKey = getTanggalLokalHariIni()) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Minggu, 1=Senin, ...
  const diffToMon = day === 0 ? -6 : 1 - day;
  const monday = new Date(dt);
  monday.setDate(dt.getDate() + diffToMon);
  const keys = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    keys.push(getTanggalLokalHariIni(cur));
  }
  return keys;
}

// Hitung ulang streak dari data centang selesai + hari istirahat
// Hari selesai dan hari istirahat sama-sama menjaga streak tetap jalan; hari bolong memutusnya.
function hitungUlangStreakDenganIstirahat(checkedDates = [], restDates = [], todayStr = getTanggalLokalHariIni()) {
  const doneSet = new Set(checkedDates.filter(Boolean));
  const restSet = new Set(restDates.filter(Boolean));
  if (doneSet.size === 0 && restSet.size === 0) return 0;

  let streak = 0;
  const [y, m, d] = todayStr.split("-").map(Number);
  const cursor = new Date(y, m - 1, d);

  // Jika hari ini belum selesai/istirahat, mulai cek dari kemarin agar streak hari ini belum langsung putus
  const todayKeyLocal = getTanggalLokalHariIni(cursor);
  if (!doneSet.has(todayKeyLocal) && !restSet.has(todayKeyLocal)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  for (let i = 0; i < 3650; i++) {
    const key = getTanggalLokalHariIni(cursor);
    if (doneSet.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (restSet.has(key)) {
      // Hari istirahat menjaga streak tetap jalan tapi tidak menambah hitungan hari selesai
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

// Hubungkan dropdown mode ke input angka awal istirahat (tetap bisa diubah manual 0-6)
const activityModeSelect = document.getElementById("activity-mode");
const activityRestInput = document.getElementById("activity-rest-per-week");
activityModeSelect?.addEventListener("change", () => {
  const modeVal = activityModeSelect.value;
  if (activityRestInput && modeVal in DAYONE_MODE_DEFAULTS) {
    activityRestInput.value = String(DAYONE_MODE_DEFAULTS[modeVal]);
  }
});

// Cache lokal data istirahat per tantangan: { [challengeId]: Set(["YYYY-MM-DD", ...]) }
const dayOneRestMap = {};

async function loadRestDatesForChallenge(uid, challengeId) {
  if (!uid || !challengeId) return new Set();
  try {
    const snap = await getDocs(collection(db, "users", uid, "dayOneChallenges", challengeId, "istirahat"));
    const set = new Set();
    snap.forEach((d) => set.add(d.id));
    dayOneRestMap[challengeId] = set;
    return set;
  } catch (_) {
    dayOneRestMap[challengeId] = dayOneRestMap[challengeId] || new Set();
    return dayOneRestMap[challengeId];
  }
}

async function setHariIstirahatHariIni(item) {
  if (!currentUser || !item?.id) return;
  const hariIni = getTanggalLokalHariIni();
  const restSet = dayOneRestMap[item.id] || new Set();
  const quotaMax = normalizeRestDays123(item.istirahatPerMinggu ?? 1);
  const weekKeys = getMingguRange(hariIni);
  const usedThisWeek = weekKeys.filter((k) => restSet.has(k)).length;

  // Hari istirahat tidak bisa diisi mundur untuk tanggal yang sudah lewat (hanya hariIni)
  if (restSet.has(hariIni)) {
    // Batalkan status istirahat hari ini
    try {
      await deleteDoc(doc(db, "users", currentUser.uid, "dayOneChallenges", item.id, "istirahat", hariIni));
      restSet.delete(hariIni);
      dayOneRestMap[item.id] = restSet;
      if (typeof renderDayOneList === "function") renderDayOneList();
      if (typeof showToast === "function") showToast("Hari istirahat hari ini dibatalkan");
    } catch (_) {}
    return;
  }

  if (usedThisWeek >= quotaMax) {
    if (typeof showToast === "function") showToast("Kuota istirahat minggu ini sudah habis.");
    return;
  }

  try {
    await setDoc(doc(db, "users", currentUser.uid, "dayOneChallenges", item.id, "istirahat", hariIni), {
      tanggal: hariIni,
      createdAt: serverTimestamp()
    });
    restSet.add(hariIni);
    dayOneRestMap[item.id] = restSet;

    // Hitung ulang streak dengan menjaga streak pada hari istirahat
    const checkedDates = item.lastCheckedDate ? [item.lastCheckedDate] : [];
    const newStreak = hitungUlangStreakDenganIstirahat(checkedDates, Array.from(restSet), hariIni);
    await setDoc(doc(db, "users", currentUser.uid, "dayOneChallenges", item.id), {
      streak: Math.max(Number(item.streak || 0), newStreak)
    }, { merge: true });

    if (typeof renderDayOneList === "function") renderDayOneList(item.id);
    if (typeof showToast === "function") showToast("🌙 Hari istirahat dicatat — streak tetap aman!");
  } catch (err) {
    if (typeof showToast === "function") showToast("Gagal mencatat hari istirahat.");
  }
}

// Perbarui data tantangan baru saat form tambah aktivitas disubmit (simpan mode, istirahatPerMinggu, tanggalMulai)
const _origAddActivityHandler = null;
addActivityForm?.addEventListener("submit", () => {
  const modeVal = activityModeSelect?.value || "umum";
  const restVal = normalizeRestDays123(activityRestInput?.value ?? 1);
  window.__pendingDayOneRestMeta = {
    mode: modeVal,
    istirahatPerMinggu: restVal,
    tanggalMulai: getTanggalLokalHariIni()
  };
}, true);

// Lengkapi rendering keterangan mode, kuota mingguan, tanggal mulai, dan tombol "Istirahat" di setiap kartu tantangan
function enhanceDayOneCardWithRestUI(card, item) {
  if (!card || !item) return;
  const hariIni = getTanggalLokalHariIni();
  const modeKey = item.mode || "umum";
  const modeLabel = DAYONE_MODE_LABELS[modeKey] || "Umum";
  const quotaMax = normalizeRestDays123(item.istirahatPerMinggu ?? 1);
  const tanggalMulai = item.tanggalMulai || item.streakStartDate || hariIni;

  const restSet = dayOneRestMap[item.id] || new Set();
  const weekKeys = getMingguRange(hariIni);
  const usedThisWeek = weekKeys.filter((k) => restSet.has(k)).length;
  const remaining = Math.max(0, quotaMax - usedThisWeek);
  const isRestToday = restSet.has(hariIni);

  // Keterangan: "Mode Olahraga • Istirahat 2x/minggu • Mulai 31 Des 2026"
  const metaEl = document.createElement("p");
  metaEl.className = "dayone-mode-meta";
  metaEl.textContent = `Mode ${modeLabel} • Istirahat ${quotaMax}x/minggu • Mulai ${formatTanggalSingkatID(tanggalMulai)}`;
  card.appendChild(metaEl);

  // Sisa kuota minggu ini
  const quotaEl = document.createElement("span");
  quotaEl.className = `dayone-rest-quota${remaining === 0 && !isRestToday ? " exhausted" : ""}`;
  quotaEl.textContent = `Istirahat tersisa: ${remaining} dari ${quotaMax}`;
  card.appendChild(quotaEl);

  // Tombol Istirahat hari ini (ikon bulan)
  const actionsRow = document.createElement("div");
  actionsRow.className = "dayone-actions-row";
  const restBtn = document.createElement("button");
  restBtn.type = "button";
  restBtn.className = `rest-day-btn spring-btn${isRestToday ? " active" : ""}`;
  restBtn.textContent = isRestToday ? "🌙 Istirahat (Aktif)" : "🌙 Istirahat";
  if (!isRestToday && remaining <= 0) {
    restBtn.disabled = true;
    restBtn.title = "Kuota istirahat minggu ini sudah habis";
  }
  restBtn.addEventListener("click", () => setHariIstirahatHariIni(item));
  actionsRow.appendChild(restBtn);
  card.appendChild(actionsRow);
}

// Hook ke renderDayOneList agar setiap kartu otomatis menampilkan info mode, kuota, dan tombol Istirahat
if (typeof renderDayOneList === "function") {
  const __origRenderDayOneList = renderDayOneList;
  renderDayOneList = function (animatedId = null) {
    __origRenderDayOneList(animatedId);
    const cards = dayoneListContainer?.querySelectorAll(".dayone-card") || [];
    dayOneItems.forEach((item, idx) => {
      if (cards[idx]) enhanceDayOneCardWithRestUI(cards[idx], item);
    });
  };
}


// =========================================================================
// UPDATE TEMA (🌞 / 🌛 / 🌗), BACKUP .JSON LOGIN, & UKURAN UI
// =========================================================================

// 1. Label ikon tombol tema pojok kanan: Light 🌞, Dark 🌛, Otomatis 🌗
function getThemeIconLabel(mode) {
  if (mode === "light") return "🌞";
  if (mode === "dark") return "🌛";
  return "🌗";
}

function syncThemeToggleIcon() {
  const savedMode = localStorage.getItem(typeof THEME_STORAGE_KEY !== "undefined" ? THEME_STORAGE_KEY : "diary_stride_theme_mode") || "system";
  const toggleEl = document.getElementById("theme-toggle") || document.querySelector("[data-theme-toggle]");
  if (toggleEl) {
    toggleEl.textContent = getThemeIconLabel(savedMode);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  syncThemeToggleIcon();
});

const _themeToggleBtn = document.getElementById("theme-toggle");
_themeToggleBtn?.addEventListener("click", () => {
  const storageKey = typeof THEME_STORAGE_KEY !== "undefined" ? THEME_STORAGE_KEY : "diary_stride_theme_mode";
  const current = localStorage.getItem(storageKey) || "system";
  const next = current === "system" ? "light" : current === "light" ? "dark" : "system";
  localStorage.setItem(storageKey, next);
  if (typeof applyThemeMode === "function") {
    applyThemeMode(next, true);
  }
  syncThemeToggleIcon();
});

// 2. Fitur Backup Data (.json) di halaman login: HANYA isi jurnal & isi day one
function ambilDataBackupJurnalDanDayOne() {
  const jurnalData = (typeof journalsMap === "object" && journalsMap !== null)
    ? journalsMap
    : ((typeof demoState === "object" && demoState?.journals) ? demoState.journals : {});

  const dayOneData = Array.isArray(typeof dayOneItems !== "undefined" ? dayOneItems : null)
    ? dayOneItems
    : ((typeof demoState === "object" && Array.isArray(demoState?.challenges)) ? demoState.challenges : []);

  // Pastikan hanya isi jurnal dan isi day one yang disertakan
  return {
    journals: jurnalData,
    dayOne: dayOneData
  };
}

document.getElementById("login-backup-btn")?.addEventListener("click", () => {
  alert("simpan data tanpa login😉");

  const payload = ambilDataBackupJurnalDanDayOne();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `diary-stride-backup-${getTanggalLokalHariIni()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// 3. Pengaturan Ukuran UI: Kecil, Sedang, Normal, Besar, Extra besar
const UI_SCALE_STORAGE_KEY = "diary_stride_ui_scale_v1";
const UI_SCALE_FACTORS = {
  "kecil": 0.88,
  "sedang": 0.94,
  "normal": 1,
  "besar": 1.12,
  "extra-besar": 1.24
};

function terapkanUkuranUI(scaleKey) {
  const key = scaleKey in UI_SCALE_FACTORS ? scaleKey : "normal";
  const factor = UI_SCALE_FACTORS[key];
  document.documentElement.style.setProperty("--ui-scale-factor", String(factor));
  document.documentElement.setAttribute("data-ui-scale", key);
  try {
    localStorage.setItem(UI_SCALE_STORAGE_KEY, key);
  } catch (_) {}

  document.querySelectorAll(".ui-scale-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-ui-scale") === key);
  });
}

document.querySelectorAll(".ui-scale-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const scaleKey = btn.getAttribute("data-ui-scale");
    terapkanUkuranUI(scaleKey);
  });
});

document.addEventListener("DOMContentLoaded", () => {
  let savedScale = "normal";
  try {
    savedScale = localStorage.getItem(UI_SCALE_STORAGE_KEY) || "normal";
  } catch (_) {}
  terapkanUkuranUI(savedScale);
});


// =========================================================================
// ATURAN APK: MODE UJI COBA HANYA BERLAKU DI WEB, TIDAK BERLAKU DI APK
// =========================================================================
function isRunningInNativeApk() {
  try {
    const cap = window.Capacitor;
    if (cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform()) {
      return true;
    }
    if (cap && cap.getPlatform && cap.getPlatform() === "android") {
      return true;
    }
  } catch (_) {}
  return false;
}

if (isRunningInNativeApk()) {
  if (typeof isDemoMode !== "undefined") {
    isDemoMode = false;
  }
  const demoBtn = document.getElementById("demo-trial-btn");
  if (demoBtn) {
    demoBtn.style.display = "none";
    demoBtn.setAttribute("disabled", "true");
  }
  const demoBanner = document.getElementById("demo-trial-banner");
  if (demoBanner) {
    demoBanner.classList.add("hidden");
    demoBanner.style.display = "none";
  }
}


// =========================================================================
// TAHAP 2: PILIHAN IKON STREAK (ONLINE CDN + FALLBACK OFFLINE) & PUASA RAMADHAN
// =========================================================================

const STREAK_ICON_CATALOG = {
  api: {
    label: "Api",
    emoji: "🔥",
    svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#f97316" aria-hidden="true"><path d="M12 2c.6 3.5-1.5 5.4-1.5 8 0 1.4 1 2.4 2.2 2.4 1.4 0 2.5-1.3 2.5-3.2 0-.6-.1-1.2-.3-1.8 2.4 1.6 4.1 4.4 4.1 7.6 0 4.1-3.1 7-7 7s-7-2.9-7-7c0-4.4 3.1-8.5 7-13z"/></svg>',
    onlineUrl: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f525.svg"
  },
  bintang: {
    label: "Bintang",
    emoji: "⭐",
    svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#facc15" aria-hidden="true"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>',
    onlineUrl: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/2b50.svg"
  },
  bulan: {
    label: "Bulan",
    emoji: "🌙",
    svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#a78bfa" aria-hidden="true"><path d="M15 3a9 9 0 1 0 6 15.7A7.5 7.5 0 0 1 15 3z"/></svg>',
    onlineUrl: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f319.svg"
  },
  petir: {
    label: "Petir",
    emoji: "⚡",
    svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#eab308" aria-hidden="true"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
    onlineUrl: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/26a1.svg"
  },
  kristal: {
    label: "Kristal",
    emoji: "💎",
    svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#38bdf8" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9l4-6z"/></svg>',
    onlineUrl: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f48e.svg"
  },
  mahkota: {
    label: "Mahkota",
    emoji: "👑",
    svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#fbbf24" aria-hidden="true"><path d="M3 18L5 7l4.5 4.5L12 5l2.5 6.5L19 7l2 11H3z"/></svg>',
    onlineUrl: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg/1f451.svg"
  }
};

function renderStreakIconMarkup(iconKey) {
  const item = STREAK_ICON_CATALOG[iconKey] || STREAK_ICON_CATALOG.api;
  if (typeof navigator !== "undefined" && navigator.onLine) {
    return `<img src="${item.onlineUrl}" alt="${item.label}" loading="lazy" decoding="async" onerror="this.outerHTML=this.getAttribute('data-fallback')" data-fallback="${item.emoji}">`;
  }
  return item.svg || item.emoji;
}

function terapkanFallbackIconStreak() {
  document.querySelectorAll("[data-icon-visual]").forEach((el) => {
    const key = el.getAttribute("data-icon-visual") || "api";
    el.innerHTML = renderStreakIconMarkup(key);
  });
}

// Deteksi apakah tanggal tertentu berada di bulan Ramadhan (kalender Islam / Hijriah)
function isTanggalDalamRamadhan(dateInput = new Date()) {
  try {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const fmt = new Intl.DateTimeFormat("en-TN-u-ca-islamic-umalqura", { month: "numeric" });
    const hijriMonth = Number(fmt.format(d));
    return hijriMonth === 9; // Bulan ke-9 dalam kalender Hijriah adalah Ramadhan
  } catch (_) {
    // Fallback rentang estimasi sederhana jika Intl islamic tidak tersedia di WebView lama
    return false;
  }
}

function getStatusPuasaRamadhan(streakValue = 0, dateInput = new Date()) {
  const aktif = isTanggalDalamRamadhan(dateInput);
  return {
    aktif,
    paused: !aktif,
    streak: streakValue, // Di luar Ramadhan streak tetap utuh (pause otomatis, bukan putus/hangus)
    label: aktif ? `🔥 Puasa Ramadhan (${streakValue} hari)` : `⏸️ Pause (di luar Ramadhan) • ${streakValue} hari tersimpan`
  };
}

function getSelectedStreakIconKey() {
  const hidden = document.getElementById("dayone-streak-icon");
  return hidden?.value || "api";
}

function initStreakIconPickerAndRamadhan() {
  const picker = document.getElementById("streak-icon-picker");
  const hidden = document.getElementById("dayone-streak-icon");
  const modeSelect = document.getElementById("dayone-mode");
  const ramadhanHint = document.getElementById("ramadhan-status-hint");

  if (picker && hidden) {
    picker.querySelectorAll(".streak-icon-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-icon-key") || "api";
        hidden.value = key;
        picker.querySelectorAll(".streak-icon-opt").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
      });
    });
  }

  if (modeSelect && ramadhanHint) {
    const syncRamadhanHint = () => {
      const isRam = modeSelect.value === "ramadhan";
      ramadhanHint.style.display = isRam ? "block" : "none";
      if (isRam) {
        const status = getStatusPuasaRamadhan(0, new Date());
        ramadhanHint.textContent = status.aktif
          ? "🌙 Bulan Ramadhan aktif — streak Puasa Ramadhan berjalan."
          : "⏸️ Di luar Ramadhan — streak otomatis pause (tidak hangus).";
      }
    };
    modeSelect?.addEventListener("change", syncRamadhanHint);
    syncRamadhanHint();
  }

  terapkanFallbackIconStreak();
}

window.addEventListener("online", terapkanFallbackIconStreak);
window.addEventListener("offline", terapkanFallbackIconStreak);
document.addEventListener("DOMContentLoaded", initStreakIconPickerAndRamadhan);


// =========================================================================
// TAHAP 3: 3 ANIMASI (FADE UP, GLASS SHIMMER, MICRO SPRING) & FIX TOMBOL TEMA
// =========================================================================

function pasangAnimasiTahap3() {
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Fade Up pada kartu/bagian saat di-scroll
  const fadeTargets = document.querySelectorAll(".card, .auth-card, .view-section > div");
  fadeTargets.forEach((el) => {
    el.classList.add("ds-fade-up");
    if (reduced) {
      el.classList.add("is-visible");
    }
  });

  if (!reduced && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });

    fadeTargets.forEach((el) => io.observe(el));
  } else {
    fadeTargets.forEach((el) => el.classList.add("is-visible"));
  }
}

// Perbaikan bug tombol tema agar siklus Light (🌞) -> Dark (🌛) -> Otomatis (🌗) konsisten
function perbaikiTombolTemaTahap3() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;

  const key = typeof THEME_STORAGE_KEY !== "undefined" ? THEME_STORAGE_KEY : "diary_stride_theme_mode";

  const bacaMode = () => {
    try {
      return localStorage.getItem(key) || "system";
    } catch (_) {
      return "system";
    }
  };

  const terapkanVisualMode = (mode) => {
    const resolved = mode === "system"
      ? (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : mode;

    document.documentElement.setAttribute("data-theme", resolved);
    document.documentElement.setAttribute("data-theme-mode", mode);
    btn.textContent = mode === "light" ? "🌞" : mode === "dark" ? "🌛" : "🌗";
    btn.setAttribute("title", mode === "light" ? "Tema: Light" : mode === "dark" ? "Tema: Dark" : "Tema: Otomatis");
  };

  const cloned = btn.cloneNode(true);
  btn.parentNode.replaceChild(cloned, btn);

  terapkanVisualMode(bacaMode());

  cloned.addEventListener("click", (e) => {
    e.preventDefault();
    const cur = bacaMode();
    const next = cur === "light" ? "dark" : cur === "dark" ? "system" : "light";
    try {
      localStorage.setItem(key, next);
    } catch (_) {}
    if (typeof applyThemeMode === "function") {
      try { applyThemeMode(next, true); } catch (_) {}
    }
    terapkanVisualMode(next);
  });

  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      if (bacaMode() === "system") {
        terapkanVisualMode("system");
      }
    };
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", onSystemChange);
    } else if (typeof mq.addListener === "function") {
      mq.addListener(onSystemChange);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  pasangAnimasiTahap3();
  perbaikiTombolTemaTahap3();
});


// =========================================================================
// PENYESUAIAN: KONTROL TEMA DI MENU AKUN & KEMUNCULAN KALENDER
// =========================================================================

function initAccountThemeControls() {
  const key = typeof THEME_STORAGE_KEY !== "undefined" ? THEME_STORAGE_KEY : "diary_stride_theme_mode";
  const readMode = () => {
    try {
      return localStorage.getItem(key) || "system";
    } catch (_) {
      return "system";
    }
  };

  const applyChoice = (mode) => {
    const valid = (mode === "light" || mode === "dark" || mode === "system") ? mode : "system";
    try {
      localStorage.setItem(key, valid);
    } catch (_) {}

    const resolved = valid === "system"
      ? (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : valid;

    document.documentElement.setAttribute("data-theme", resolved);
    document.documentElement.setAttribute("data-theme-mode", valid);

    if (typeof applyThemeMode === "function") {
      try { applyThemeMode(valid, true); } catch (_) {}
    }

    document.querySelectorAll(".account-theme-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-theme-choice") === valid);
    });
  };

  document.querySelectorAll(".account-theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyChoice(btn.getAttribute("data-theme-choice") || "system");
    });
  });

  applyChoice(readMode());
}


function pastikanKalenderMuncul() {
  const skeleton = document.getElementById("app-skeleton-screen");
  if (skeleton) skeleton.classList.add("hidden");
  const progScreen = document.getElementById("opening-progress-screen");
  if (progScreen) progScreen.classList.add("hidden");

  const grid = document.getElementById("calendar-grid");
  const label = document.getElementById("calendar-month-label");
  if (!grid || !label) return;

  const gridView = document.getElementById("journal-grid-view");
  const listView = document.getElementById("journal-list-view");
  if (gridView && (!listView || !listView.classList.contains("active"))) {
    gridView.style.display = "";
  }

  if (typeof renderCalendar === "function") {
    try {
      renderCalendar();
    } catch (_) {}
  }

  const now = new Date();
  const y = (typeof viewYear === "number" && !Number.isNaN(viewYear)) ? viewYear : now.getFullYear();
  const m = (typeof viewMonth === "number" && !Number.isNaN(viewMonth)) ? viewMonth : now.getMonth();

  if (!label.textContent || label.textContent.trim() === "-" || label.textContent.trim() === "") {
    label.textContent = new Date(y, m, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  }

  if (grid.children.length === 0) {
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const todayStr = (typeof todayKey === "string" && todayKey)
      ? todayKey
      : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    for (let i = 0; i < firstDay; i++) {
      const empty = document.createElement("div");
      empty.className = "cal-cell empty";
      grid.appendChild(empty);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cal-cell btn-press";
      cell.textContent = String(d);
      if (key === todayStr) cell.classList.add("today");
      grid.appendChild(cell);
    }
  }
}


document.addEventListener("DOMContentLoaded", () => {
  initAccountThemeControls();
  pastikanKalenderMuncul();
  setTimeout(pastikanKalenderMuncul, 120);
});

window.addEventListener("load", pastikanKalenderMuncul);

// Listener duplikat .nav-item dihapus; digabung ke handler utama navItems

// -------------------------------------------------------------------------
// TAHAP 4: SISTEM TEMA BULANAN (12 TEMA DARK + 12 TEMA LIGHT OTOMATIS)
// -------------------------------------------------------------------------
const MONTHLY_THEMES_DARK = {
  1:  { name: "Januari Midnight Frost",  primary: "#1e3a8a", secondary: "#0f172a", accent: "#60a5fa", surface: "rgba(15, 23, 42, 0.76)" },
  2:  { name: "Februari Velvet Dusk",    primary: "#6b21a8", secondary: "#1e1b4b", accent: "#e879f9", surface: "rgba(30, 27, 75, 0.76)" },
  3:  { name: "Maroko Emerald Night",    primary: "#065f46", secondary: "#042f2e", accent: "#34d399", surface: "rgba(4, 47, 46, 0.76)" },
  4:  { name: "April Sakura Twilight",   primary: "#9d174d", secondary: "#271022", accent: "#f472b6", surface: "rgba(39, 16, 34, 0.76)" },
  5:  { name: "Mei Deep Meadow",         primary: "#166534", secondary: "#052e16", accent: "#4ade80", surface: "rgba(5, 46, 22, 0.76)" },
  6:  { name: "Juni Solstice Indigo",    primary: "#3730a3", secondary: "#111827", accent: "#818cf8", surface: "rgba(17, 24, 39, 0.76)" },
  7:  { name: "Juli Solar Flare Night",  primary: "#9a3412", secondary: "#1c1917", accent: "#fb923c", surface: "rgba(28, 25, 23, 0.76)" },
  8:  { name: "Agustus Crimson Starlight", primary: "#991b1b", secondary: "#1f1215", accent: "#f87171", surface: "rgba(31, 18, 21, 0.76)" },
  9:  { name: "September Amber Nocturne", primary: "#92400e", secondary: "#1c160c", accent: "#fbbf24", surface: "rgba(28, 22, 12, 0.76)" },
  10: { name: "Oktober Shadow Plum",     primary: "#581c87", secondary: "#190c26", accent: "#c084fc", surface: "rgba(25, 12, 38, 0.76)" },
  11: { name: "November Slate Aurora",   primary: "#155e75", secondary: "#082f49", accent: "#22d3ee", surface: "rgba(8, 47, 73, 0.76)" },
  12: { name: "Desember Winter Pine",    primary: "#14532d", secondary: "#0c192c", accent: "#86efac", surface: "rgba(12, 25, 44, 0.76)" }
};

const MONTHLY_THEMES_LIGHT = {
  1:  { name: "Januari Ice Sky",         primary: "#0284c7", secondary: "#e0f2fe", accent: "#38bdf8", surface: "rgba(240, 249, 255, 0.84)" },
  2:  { name: "Februari Blossom Mist",   primary: "#db2777", secondary: "#fce7f3", accent: "#f472b6", surface: "rgba(253, 242, 248, 0.84)" },
  3:  { name: "Maret Spring Mint",       primary: "#0d9488", secondary: "#ccfbf1", accent: "#2dd4bf", surface: "rgba(240, 253, 250, 0.84)" },
  4:  { name: "April Petal Breeze",      primary: "#e11d48", secondary: "#ffe4e6", accent: "#fb7185", surface: "rgba(255, 241, 242, 0.84)" },
  5:  { name: "Mei Fresh Leaf",          primary: "#16a34a", secondary: "#dcfce7", accent: "#4ade80", surface: "rgba(240, 253, 244, 0.84)" },
  6:  { name: "Juni Sunny Lagoon",       primary: "#2563eb", secondary: "#dbeafe", accent: "#60a5fa", surface: "rgba(239, 246, 255, 0.84)" },
  7:  { name: "Juli Warm Citrus",        primary: "#ea580c", secondary: "#ffedd5", accent: "#fb923c", surface: "rgba(255, 247, 237, 0.84)" },
  8:  { name: "Agustus Coral Horizon",   primary: "#dc2626", secondary: "#fee2e2", accent: "#f87171", surface: "rgba(254, 242, 242, 0.84)" },
  9:  { name: "September Golden Wheat",  primary: "#d97706", secondary: "#fef3c7", accent: "#fbbf24", surface: "rgba(255, 251, 235, 0.84)" },
  10: { name: "Oktober Autumn Peach",    primary: "#c2410c", secondary: "#ffedd5", accent: "#fdba74", surface: "rgba(255, 247, 237, 0.84)" },
  11: { name: "November Soft Lavender",  primary: "#7c3aed", secondary: "#ede9fe", accent: "#a78bfa", surface: "rgba(245, 243, 255, 0.84)" },
  12: { name: "Desember Frosty Cloud",   primary: "#0369a1", secondary: "#e0f2fe", accent: "#7dd3fc", surface: "rgba(240, 249, 255, 0.84)" }
};

function terapkanTemaBulananOtomatis() {
  const now = new Date();
  const monthNum = now.getMonth() + 1; // 1..12
  let currentAttrTheme = document.documentElement.getAttribute("data-theme");
  if (!currentAttrTheme && window.matchMedia) {
    currentAttrTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", currentAttrTheme);
  }
  const isDark = currentAttrTheme === "dark";
  const palette = isDark ? MONTHLY_THEMES_DARK[monthNum] : MONTHLY_THEMES_LIGHT[monthNum];
  if (!palette) return;

  const root = document.documentElement;
  root.setAttribute("data-month-theme", String(monthNum));
  root.style.setProperty("--month-primary", palette.primary);
  root.style.setProperty("--month-secondary", palette.secondary);
  root.style.setProperty("--month-accent", palette.accent);
  root.style.setProperty("--month-surface", palette.surface);
}

const _monthThemeObserver = new MutationObserver(() => {
  terapkanTemaBulananOtomatis();
});

document.addEventListener("DOMContentLoaded", () => {
  terapkanTemaBulananOtomatis();
  _monthThemeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-theme-mode"]
  });
});

terapkanTemaBulananOtomatis();
pastikanKalenderMuncul();





function normalizeRestDays123(rawVal) {
  const cleaned = String(rawVal ?? "").replace(/[^0-9]/g, "");
  if (!cleaned) return 1;
  // Jika mengetik lebih dari 1 digit atau nilai di luar 1..3, ambil digit valid 1..3 atau kembalikan ke 1..3
  const num = Number(cleaned);
  if (num === 1 || num === 2 || num === 3) return num;
  // Jika mengetik misalnya "12" atau "23" atau "30" atau "88888888"
  const lastDigit = Number(cleaned.slice(-1));
  if (lastDigit === 1 || lastDigit === 2 || lastDigit === 3) return lastDigit;
  return 3;
}

(function enforceStrictRestDays123() {
  const syncInput123 = () => {
    const inp = document.getElementById("activity-rest-per-week");
    if (!inp) return;
    inp.min = "1";
    inp.max = "3";
    const norm = normalizeRestDays123(inp.value);
    if (String(inp.value) !== String(norm)) {
      inp.value = String(norm);
    }
  };

  document.addEventListener("DOMContentLoaded", syncInput123);
  document.addEventListener("input", (e) => {
    if (e.target && e.target.id === "activity-rest-per-week") {
      syncInput123();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target && e.target.id === "activity-rest-per-week") {
      syncInput123();
    }
  });
  syncInput123();
})();


// =========================================================================
// TAHAP 5: TEMA KHUSUS EVENT OTOMATIS & PARTIKEL RINGAN
// =========================================================================

function deteksiEventAktif(dateObj = new Date()) {
  const m = dateObj.getMonth() + 1; // 1..12
  const d = dateObj.getDate();

  // Cek Ramadhan via kalender Hijriah jika tersedia
  try {
    const hMonth = Number(new Intl.DateTimeFormat("en-TN-u-ca-islamic-umalqura", { month: "numeric" }).format(dateObj));
    if (hMonth === 9) {
      return {
        key: "ramadhan",
        label: "🌙 Event Ramadhan",
        particles: ["🌙", "✨", "⭐", " lantern".trim()]
      };
    }
  } catch (_) {}

  if (m === 1 && d <= 7) {
    return {
      key: "tahun-baru",
      label: "✨ Awal Tahun Baru",
      particles: ["✨", "🎉", "⭐", "🌟"]
    };
  }

  if (m === 8 && d >= 14 && d <= 20) {
    return {
      key: "kemerdekaan",
      label: "🇮🇩 Pekan Kemerdekaan",
      particles: ["✨", "⭐", "🔴", "⚪"]
    };
  }

  return {
    key: "standar",
    label: "",
    particles: ["✨", "·", "✦"]
  };
}

function renderPartikelEventRingan() {
  const layer = document.getElementById("ds-event-particle-layer");
  if (!layer) return;

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const eventInfo = deteksiEventAktif(new Date());
  document.documentElement.setAttribute("data-event-theme", eventInfo.key);

  layer.innerHTML = "";
  if (reduced) return;

  // Batasi maksimal 10 partikel agar performa tetap ringan di HP & WebView
  const count = 10;
  for (let i = 0; i < count; i++) {
    const glyph = eventInfo.particles[i % eventInfo.particles.length] || "✨";
    const span = document.createElement("span");
    span.className = "ds-particle-item";
    span.textContent = glyph;
    const leftPct = ((i * 10 + 5) % 94) + 2;
    const dxPx = (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 6);
    const durSec = 9 + (i % 5) * 2;
    const delaySec = -(i * 1.4);
    const sizePx = 12 + (i % 3) * 3;

    span.style.setProperty("--px", `${leftPct}%`);
    span.style.setProperty("--dx", `${dxPx}px`);
    span.style.setProperty("--pdur", `${durSec}s`);
    span.style.setProperty("--pdelay", `${delaySec}s`);
    span.style.setProperty("--psize", `${sizePx}px`);

    layer.appendChild(span);
  }
}

document.addEventListener("DOMContentLoaded", renderPartikelEventRingan);
renderPartikelEventRingan();


// Sinkronkan pilihan ikon streak ke kolom #activity-icon di form Tambah Aktivitas Day One
(function syncStreakIconToActivityInput() {
  const iconEmojiByKey = {
    api: "🔥",
    bintang: "⭐",
    bulan: "🌙",
    petir: "⚡",
    kristal: "💎",
    mahkota: "👑"
  };

  const applyIconKey = (key) => {
    const k = iconEmojiByKey[key] ? key : "api";
    const hidden = document.getElementById("dayone-streak-icon");
    if (hidden) hidden.value = k;
    const actIcon = document.getElementById("activity-icon");
    if (actIcon) actIcon.value = iconEmojiByKey[k];
    document.querySelectorAll("#streak-icon-picker .streak-icon-opt").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-icon-key") === k);
    });
  };

  document.addEventListener("click", (e) => {
    const opt = e.target && e.target.closest ? e.target.closest("#streak-icon-picker .streak-icon-opt") : null;
    if (opt) {
      applyIconKey(opt.getAttribute("data-icon-key") || "api");
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    const hiddenVal = document.getElementById("dayone-streak-icon")?.value || "api";
    applyIconKey(hiddenVal);
  });
})();

// Render daftar 12 tema bulanan (mode aktif: Light/Dark) agar mudah dicek & preview
function renderTwelveMonthlyThemesList() {
  const wrap = document.getElementById("twelve-theme-chips");
  const labelEl = document.getElementById("active-twelve-theme-label");
  if (!wrap || typeof MONTHLY_THEMES_LIGHT === "undefined" || typeof MONTHLY_THEMES_DARK === "undefined") return;

  const now = new Date();
  const activeMonth = now.getMonth() + 1;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const dict = isDark ? MONTHLY_THEMES_DARK : MONTHLY_THEMES_LIGHT;

  if (labelEl && dict[activeMonth]) {
    labelEl.textContent = `Bulan ini (${isDark ? "Dark" : "Light"}): ${dict[activeMonth].name}`;
  }

  wrap.innerHTML = "";
  for (let m = 1; m <= 12; m++) {
    const t = dict[m];
    if (!t) continue;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "twelve-theme-chip" + (m === activeMonth ? " is-current-month" : "");
    btn.innerHTML = `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${t.primary};margin-right:6px;vertical-align:middle;"></span>${t.name}`;
    btn.addEventListener("click", () => {
      document.documentElement.setAttribute("data-month-theme", String(m));
      document.documentElement.style.setProperty("--month-primary", t.primary);
      document.documentElement.style.setProperty("--month-secondary", t.secondary);
      document.documentElement.style.setProperty("--month-accent", t.accent);
      document.documentElement.style.setProperty("--month-surface", t.surface);
      if (labelEl) labelEl.textContent = `Preview (${isDark ? "Dark" : "Light"}): ${t.name}`;
    });
    wrap.appendChild(btn);
  }
}

document.addEventListener("DOMContentLoaded", renderTwelveMonthlyThemesList);
setTimeout(renderTwelveMonthlyThemesList, 80);
