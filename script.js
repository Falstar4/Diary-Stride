// Mengimpor layanan Firebase Authentication dan Firestore dari firebase.js
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  setDoc,
  collection,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, googleProvider, db } from "./firebase.js";

// Elemen utama layar Login/Daftar dan aplikasi
const authScreen = document.getElementById("auth-screen");
const appShell = document.getElementById("app-shell");
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const loginSubmitBtn = document.getElementById("login-submit-btn");
const registerSubmitBtn = document.getElementById("register-submit-btn");
const googleAuthBtn = document.getElementById("google-auth-btn");
const loginFeedback = document.getElementById("login-feedback");
const registerFeedback = document.getElementById("register-feedback");

// Elemen profil Akun
const accountName = document.getElementById("account-name");
const accountEmail = document.getElementById("account-email");
const accountUid = document.getElementById("account-uid");
const logoutBtn = document.getElementById("logout-btn");

// Elemen navigasi & toast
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

// Elemen Jurnal (Hari Ini)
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

let currentUser = null;
let journalsMap = {};
const todayDate = new Date();
let viewYear = todayDate.getFullYear();
let viewMonth = todayDate.getMonth();

// Format tanggal perangkat menjadi kunci YYYY-MM-DD
function toDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const todayKey = toDateKey(todayDate);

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

function triggerShake(el) {
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}

function showToast(text) {
  successToastText.textContent = text;
  successToast.classList.remove("hidden");
  setTimeout(() => successToast.classList.add("hidden"), 2200);
}

// Pesan error bahasa manusia yang jelas
function translateAuthError(errorCode) {
  switch (errorCode) {
    case "auth/invalid-email":
      return "Format email belum benar.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Email atau kata sandi tidak cocok.";
    case "auth/email-already-in-use":
      return "Email ini sudah terdaftar. Silakan masuk saja.";
    case "auth/weak-password":
      return "Kata sandi minimal harus 6 karakter.";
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
      return "Tidak dapat memproses masuk. Pastikan metode login dan domain situs sudah aktif di Firebase.";
  }
}

// Membuka tampilan utama segera setelah terdeteksi login
function openAppForUser(user) {
  currentUser = user;
  authScreen.classList.add("hidden");
  appShell.classList.remove("hidden");
  accountName.textContent = user.displayName || "Pengguna Diary Stride";
  accountEmail.textContent = user.email || "-";
  accountUid.textContent = "UID: " + user.uid;
  loadJournals();
}

// Memuat jurnal dari Firestore (tidak menghalangi masuk jika Firestore belum siap)
async function loadJournals() {
  if (!currentUser) return;
  journalsMap = {};
  try {
    const snap = await getDocs(collection(db, "users", currentUser.uid, "journals"));
    snap.forEach((docSnap) => {
      journalsMap[docSnap.id] = docSnap.data();
    });
  } catch (err) {
    // Jika Firestore belum aktif atau rules belum dipublikasikan, tetap tampilkan empty state dengan pesan jelas
    journalFeedback.textContent = "Catatan belum tersinkron ke server. Pastikan Firestore sudah diaktifkan.";
  }

  journalContent.value = journalsMap[todayKey]?.content || "";
  renderCalendar();
  renderJournalList();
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

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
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

// Tangkap hasil redirect login Google (bila memakai mode redirect)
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

// Auth Guard: pantau status login
onAuthStateChanged(auth, (user) => {
  if (user) {
    openAppForUser(user);
  } else {
    currentUser = null;
    appShell.classList.add("hidden");
    authScreen.classList.remove("hidden");
  }
});

// Tab Masuk / Daftar
tabLogin.addEventListener("click", () => {
  tabLogin.classList.add("active");
  tabRegister.classList.remove("active");
  loginForm.classList.add("active");
  registerForm.classList.remove("active");
  loginFeedback.textContent = "";
  registerFeedback.textContent = "";
});

tabRegister.addEventListener("click", () => {
  tabRegister.classList.add("active");
  tabLogin.classList.remove("active");
  registerForm.classList.add("active");
  loginForm.classList.remove("active");
  loginFeedback.textContent = "";
  registerFeedback.textContent = "";
});

// Proses Masuk Email + Kata Sandi
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  if (!email || !password) {
    loginFeedback.textContent = "Silakan isi email dan kata sandi terlebih dahulu.";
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
    loginFeedback.textContent = translateAuthError(err?.code);
    triggerShake(loginForm);
  } finally {
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.textContent = "Masuk";
  }
});

// Proses Daftar Email + Kata Sandi
registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("register-name").value.trim();
  const email = document.getElementById("register-email").value.trim();
  const password = document.getElementById("register-password").value;

  if (!name || !email || !password) {
    registerFeedback.textContent = "Lengkapi nama, email, dan kata sandi untuk mendaftar.";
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
    registerFeedback.textContent = translateAuthError(err?.code);
    triggerShake(registerForm);
  } finally {
    registerSubmitBtn.disabled = false;
    registerSubmitBtn.textContent = "Buat Akun";
  }
});

// Proses Google Login (coba popup dulu, jika diblokir browser/HP otomatis pakai redirect)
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
        loginFeedback.textContent = translateAuthError(redirErr?.code);
        triggerShake(loginForm);
      }
    } else {
      loginFeedback.textContent = translateAuthError(err?.code);
      triggerShake(loginForm);
    }
  } finally {
    googleAuthBtn.disabled = false;
  }
});

// Keluar dari akun
logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
});

// Ganti tema
themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
});

// Navigasi Bottom Navigation Bar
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

// Buka/tutup modal Tambah Aktivitas Day One
openAddActivityBtn.addEventListener("click", () => {
  activityFeedback.textContent = "";
  addActivityModal.classList.remove("hidden");
});

closeAddActivityBtn.addEventListener("click", () => {
  addActivityModal.classList.add("hidden");
});

addActivityForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = document.getElementById("activity-title").value.trim();
  if (!title) {
    activityFeedback.textContent = "Judul tantangan wajib diisi.";
    triggerShake(addActivityForm);
    return;
  }
  activityFeedback.textContent = "Form siap; penyimpanan tantangan Day One ke Firestore akan dihubungkan di tahap berikutnya.";
});
