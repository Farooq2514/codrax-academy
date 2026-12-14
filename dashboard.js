(() => {
  "use strict";

  const API_BASE_URL = String(
    window.CODRAX_DASHBOARD_CONFIG?.apiBaseUrl || "http://localhost:8080"
  ).replace(/\/+$/, "");
  const token = sessionStorage.getItem("codraxAccessToken");
  const tokenType = sessionStorage.getItem("codraxTokenType") || "Bearer";

  function sendToLogin() {
    sessionStorage.removeItem("codraxAccessToken");
    sessionStorage.removeItem("codraxTokenType");
    sessionStorage.removeItem("codraxUserEmail");
    sessionStorage.removeItem("codraxUserRole");
    window.location.replace("login.html");
  }

// Available to admin, instructor and student.
const topbar = document.querySelector(".topbar");

if (topbar) {
  topbar
    .querySelectorAll('a[href="./index.html"], a[href="index.html"]')
    .forEach(link => link.remove());

  let logoutButton = document.querySelector("#logout-button");

  if (!logoutButton) {
    logoutButton = document.createElement("button");
    logoutButton.id = "logout-button";
    logoutButton.type = "button";
    logoutButton.className = "top-chip";
    logoutButton.textContent = "Log out";
    topbar.insertBefore(
      logoutButton,
      document.querySelector("#theme-toggle")
    );
  }

logoutButton.addEventListener("click", sendToLogin);
}

let tokenClaims;

  try {
    const tokenParts = token?.split(".");
    if (!tokenParts || tokenParts.length !== 3) {
      throw new Error("Invalid token");
    }

    let payload = tokenParts[1].replace(/-/g, "+").replace(/_/g, "/");
    payload += "=".repeat((4 - payload.length % 4) % 4);
    tokenClaims = JSON.parse(atob(payload));

    if (!tokenClaims.exp || tokenClaims.exp * 1000 <= Date.now()) {
      throw new Error("Expired token");
    }
  } catch {
    sendToLogin();
    return;
  }

  async function codraxApiRequest(path, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `${tokenType} ${token}`);
    if (typeof options.body === "string" && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers
    });

    if (response.status === 401) {
      sendToLogin();
    }

    return response;
  }

  window.codraxApiRequest = codraxApiRequest;
async function apiJson(path, options = {}) {
  const response = await codraxApiRequest(path, options);
  const text = await response.text();

  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new Error(
      data?.message || data?.error || `Request failed: ${response.status}`
    );
  }

  return data;
}

function askMaskedPassword(title, label, minimum = 1) {
  return new Promise(resolve => {
    const dialog = document.createElement("dialog");
    dialog.className = "account-password-dialog";
    dialog.innerHTML = `<form><h2>${esc(title)}</h2><label class="field">${esc(label)}<input type="password" required minlength="${minimum}" maxlength="72" autocomplete="off"></label><div class="row"><button class="btn" type="submit">Continue</button><button class="btn light" type="button" data-cancel-password>Cancel</button></div></form>`;
    const input = dialog.querySelector("input");
    let result = null;
    dialog.querySelector("form").addEventListener("submit", e => { e.preventDefault(); result=input.value; dialog.close(); });
    dialog.querySelector("[data-cancel-password]").addEventListener("click", ()=>dialog.close());
    dialog.addEventListener("close",()=>{input.value="";dialog.remove();resolve(result);},{once:true});
    document.body.append(dialog);
    dialog.showModal(); input.focus();
  });
}
async function deleteWithAdminConfirmation(path, message) {
  if (!window.confirm(message)) return false;
  const password = await askMaskedPassword("Confirm deletion","Your admin password");
  if (password === null || password === "") return false;
  const proof = await apiJson("/api/admin/confirm-deletion", {
    method: "POST",
    body: JSON.stringify({ password })
  });
  await apiJson(path, {
    method: "DELETE",
    headers: { "X-Delete-Proof": proof.token }
  });
  return true;
}
  const $ = selector => document.querySelector(selector);

  // Escapes dynamic text before inserting it into HTML templates.
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

  function icon(name) {
    const paths = {
      home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
      book: '<path d="M12 5v15M3 4c4-1 6 0 9 1 3-1 5-2 9-1v15c-4-1-6 0-9 1-3-1-5-2-9-1Z"/>',
      play: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4Z"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      chart: '<path d="M4 3v17h17M8 15l4-5 4 2 4-7"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
      help: '<path d="M4 13V11a8 8 0 0 1 16 0v2M4 12H2v6h4v-6Zm16 0h2v6h-4v-6ZM20 18c0 3-4 3-7 3"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
      flame: '<path d="M13 3c1 5-5 6-3 10 2-1 3-2 4-4 5 5 6 12-2 12C3 21 2 12 7 7c-1 4 1 4 2 5-1-5 5-5 4-9Z"/>',
      lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
      down: '<path d="m6 9 6 6 6-6"/>',
      arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
      close: '<path d="m6 6 12 12M6 18 18 6"/>',
      chat: '<path d="M20 11a8 8 0 0 1-8 8H5l-3 3V11a9 9 0 0 1 18 0Z"/><path d="M7 9h8M7 13h5"/>'
    };

    return `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.book}</svg>`;
  }
const themeToggle = $("#theme-toggle");
const themeIcon = $("#theme-icon");
const themeLabel = $("#theme-label");

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;

  const isDark = theme === "dark";
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isDark ? "#08090D" : "#F6F8FC";
  themeIcon.textContent = isDark ? "☀" : "☾";
  themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light theme" : "Switch to dark theme"
  );

  try {
    localStorage.setItem("codrax-dashboard-theme", theme);
  } catch {
    // The dashboard still works when browser storage is unavailable.
  }
}

let savedTheme = "dark";

try {
  savedTheme = localStorage.getItem("codrax-dashboard-theme") || "dark";
} catch {
  // Use the dark theme by default.
}

applyTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const nextTheme =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
});

      function hydrateIcons() {
        document.querySelectorAll("[data-icon]").forEach(element => {
          element.innerHTML = icon(element.dataset.icon);
        });
      }

      function dateKey(date = new Date()) {
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          year: "numeric",
          month: "2-digit",
          day: "2-digit"
        }).formatToParts(date);

        const get = type => parts.find(part => part.type === type).value;
        return `${get("year")}-${get("month")}-${get("day")}`;
      }

      function day(offset = 0) {
        const date = new Date(dateKey() + "T12:00:00+05:30");
        date.setUTCDate(date.getUTCDate() + offset);
        return dateKey(date);
      }

      function pretty(value) {
        return new Intl.DateTimeFormat("en-IN", {
          timeZone: "Asia/Kolkata",
          weekday: "short",
          day: "numeric",
          month: "short"
        }).format(new Date(value + "T12:00:00+05:30"));
      }
function lessonScheduleText(lesson) {
  if (!lesson.scheduledAt || !lesson.timeZone) {
    return "Class date not published";
  }

  const [date, time] = lesson.scheduledAt.split("T");

  if (!date || !time) {
    return "Class date not published";
  }

  return `${pretty(date)} · ${time.slice(0, 5)} ${lesson.timeZone}`;
}
      function safeURL(value) {
        try {
          const url = new URL(String(value).trim());
          return url.protocol === "https:" ? url.href : "";
        } catch {
          return "";
        }
      }

      const users = {
        umar: { name: "Umar", role: "student", batch: "java" },
        sara: { name: "Sara", role: "student", batch: "dsa" },
        instructor: { name: "Instructor", role: "instructor", batch: "java" },
        admin: { name: "Administrator", role: "admin" }
      };

      const batches = {
        java: {
          name: "Java Foundations · Batch A",
          schedule: "Mon / Wed / Fri · 7:00 PM IST"
        },
        dsa: {
          name: "Problem Solving · Batch B",
          schedule: "Tue / Thu / Sat · 6:00 PM IST"
        }
      };

      const KEY = "codrax-classroom-light-v1";

      function seed() {
        return {
          lessons: [
            {
              id: "j1",
              batch: "java",
              module: "Programming foundations",
              title: "Getting started with Java",
              date: day(-6),
              time: "19:00",
              ended: true,
              released: true,
              live: "",
              recording: "",
              notes: "Write a small program, run it, and explain its output in your own words.",
              extra: "Print a simple weekly study timetable.",
              problems: [
                {
                  id: "p1",
                  title: "Your first output",
                  question: "Write a complete Java program that prints your name and one learning goal."
                },
                {
                  id: "p2",
                  title: "Explain your code",
                  question: "Explain what main() and System.out.println() do in your program."
                }
              ]
            },
            {
              id: "j2",
              batch: "java",
              module: "Programming foundations",
              title: "Conditions and decision making",
              date: day(-4),
              time: "19:00",
              ended: true,
              released: true,
              live: "",
              recording: "",
              notes: "Conditions let your program choose an action. Test boundary values as well as ordinary inputs.",
              extra: "Compare three numbers and print the largest.",
              problems: [
                {
                  id: "p3",
                  title: "Even or odd",
                  question: "Write a Java program that checks whether an integer is even or odd."
                },
                {
                  id: "p4",
                  title: "Compare two numbers",
                  question: "Print the larger of two integers. Handle equal values too."
                }
              ]
            },
            {
              id: "j3",
              batch: "java",
              module: "Programming foundations",
              title: "Loops and repeated tasks",
              date: day(),
              time: "19:00",
              ended: false,
              released: false,
              live: "",
              recording: "",
              notes: "Sample revision note: use a loop when a task must repeat. The instructor can replace this content later.",
              extra: "Print numbers from 10 down to 1.",
              problems: [
                {
                  id: "p5",
                  title: "Count with a loop",
                  question: "Print numbers from 1 to 10 using a loop."
                },
                {
                  id: "p6",
                  title: "Calculate a total",
                  question: "Find the sum of integers from 1 to a positive number n."
                }
              ]
            },
            {
              id: "j4",
              batch: "java",
              module: "Working with data",
              title: "Arrays and everyday data",
              date: day(2),
              time: "19:00",
              ended: false,
              released: false,
              live: "",
              recording: "",
              notes: "Notes will be published for this lesson.",
              extra: "Find the smallest value in an array.",
              problems: [
                {
                  id: "p7",
                  title: "Find the maximum",
                  question: "Find the largest element of a non-empty integer array."
                }
              ]
            },
            {
              id: "d1",
              batch: "dsa",
              module: "Problem-solving foundations",
              title: "Arrays: understand the approach",
              date: day(-1),
              time: "18:00",
              ended: true,
              released: true,
              live: "",
              recording: "",
              notes: "Understand the input and output, trace a small example, then explain your approach.",
              extra: "Explain the time complexity of your solution.",
              problems: [
                {
                  id: "p8",
                  title: "Search an array",
                  question: "Find the index of a target value in an array, or return -1."
                }
              ]
            }
          ],

          attendance: {
            "umar:j1": true,
            "umar:j2": true,
            "sara:d1": true
          },

          submissions: {
            "umar:p1": {
              answer: "Sample accepted Java program.",
              status: "accepted",
              feedback: "Your output meets the requirement.",
              submittedOn: day(-1)
            }
          },

          feedback: {}
        };
      }

      let db;

      try {
        db = JSON.parse(localStorage.getItem(KEY));

        if (
          !db ||
          !Array.isArray(db.lessons) ||
          !db.attendance ||
          !db.submissions ||
          !db.feedback
        ) {
          db = seed();
        }
      } catch {
        db = seed();
      }

      function batchDay(weekdays, from, direction) {
        let offset = from;

        while (!weekdays.includes(
          new Date(day(offset) + "T12:00:00+05:30").getUTCDay()
        )) {
          offset += direction;
        }

        return day(offset);
      }

      if (!db.scheduleVersion) {
        const j2 = batchDay([1, 3, 5], -1, -1);

        const j2offset = Math.round(
          (
            new Date(j2 + "T12:00:00+05:30") -
            new Date(day() + "T12:00:00+05:30")
          ) / 86400000
        );

        const j1 = batchDay([1, 3, 5], j2offset - 1, -1);
        const j3 = batchDay([1, 3, 5], 0, 1);

        const j3offset = Math.round(
          (
            new Date(j3 + "T12:00:00+05:30") -
            new Date(day() + "T12:00:00+05:30")
          ) / 86400000
        );

        const dates = {
          j1,
          j2,
          j3,
          j4: batchDay([1, 3, 5], j3offset + 1, 1),
          d1: batchDay([2, 4, 6], -1, -1)
        };

        db.lessons.forEach(lesson => {
          if (dates[lesson.id]) lesson.date = dates[lesson.id];
        });

        db.scheduleVersion = 1;
      }

      function dueDate(lesson) {
        return lesson.dueDate || dateKey(
          new Date(lesson.date + "T12:00:00+05:30").getTime() +
          7 * 86400000
        );
      }

      // Demo deadlines: seven calendar days after class, 11:59 PM IST.
      db.lessons.forEach(lesson => {
        if (!lesson.dueDate) lesson.dueDate = dueDate(lesson);
      });

      try {
        localStorage.setItem(KEY, JSON.stringify(db));
      } catch {}

      const tokenRoles = Array.isArray(tokenClaims.roles) ? tokenClaims.roles : [];
      const isAdmin = tokenRoles.includes("ADMIN");
      const isStudent = tokenRoles.includes("STUDENT");
      const isInstructor = tokenRoles.includes("INSTRUCTOR");

      // Do not let a client-side selector change the role used by the UI.
      // Use the token role claim for UI display; the backend still enforces every API permission.
      if (!isAdmin && !isStudent && !isInstructor) {
        sendToLogin();
        return;
      }

      let profile = isAdmin ? "admin" : isInstructor ? "instructor" : "umar";

let backendProgress = null;
let backendStreaks = null;
let adminStudentEnrollments = {};
let adminEnrollmentDirectoryError = null;
let adminStudentStreaks = {};
let adminReviewHistory = [];
let adminReviewHistoryError = null;
let signedInAccount = null;
const photoCache = new Map();
const photoLoading = new Set();

function accountAvatar(email, label, large = false) {
  const safeEmail = esc(email || "");
  const initials = String(label || email || "?").trim().split(/\s+/).slice(0, 2)
    .map(word => word[0] || "").join("").toUpperCase();
  return `<span class="account-avatar ${large ? "account-avatar-large" : ""}" data-photo-email="${safeEmail}">${esc(initials)}</span>`;
}

async function hydratePhotos() {
  const avatars = [...document.querySelectorAll("[data-photo-email]")];
  for (const avatar of avatars) {
    const email = avatar.dataset.photoEmail.toLowerCase();
    if (!email) continue;
    if (photoCache.has(email)) {
      const url = photoCache.get(email);
      if (url) avatar.style.backgroundImage = `url("${url}")`;
      continue;
    }
    if (photoLoading.has(email)) continue;
    photoLoading.add(email);
    try {
      const response = await codraxApiRequest(`/api/account/photos/${encodeURIComponent(email)}`);
      const url = response.ok && response.headers.get("Content-Type")?.startsWith("image/")
        ? URL.createObjectURL(await response.blob()) : "";
      photoCache.set(email, url);
      document.querySelectorAll("[data-photo-email]").forEach(element => {
        if (element.dataset.photoEmail.toLowerCase() === email && url) {
          element.style.backgroundImage = `url("${url}")`;
        }
      });
    } catch {
      photoCache.set(email, "");
    } finally {
      photoLoading.delete(email);
    }
  }
}

function photoUploadForm() {
  return `<form data-account-photo class="account-photo-form">
    <label class="field">Profile photo (JPEG, PNG or WebP, up to 1 MB)
      <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required>
    </label><button class="btn light" type="submit">Upload photo</button>
  </form>`;
}
let backendAssignments = [];
let backendSubmissions = [];
let backendLessonAccess = [];
let backendLessonFeedback = [];
let instructorCourses = [];
let instructorProfile = null;
let instructorModules = [];
let instructorLessons = [];
let instructorAssignmentRows = [];
let instructorAssignmentStatuses = {};
let instructorEnrollments = [];
let instructorProgressRows = [];
let instructorPendingSubmissions = [];
let instructorClassSessions = [];
let instructorRostersBySession = {};
let instructorSupportSessions = [];
let instructorLoadError = null;
let backendAttendance = [];
let backendSupport = [];
let backendStudentSupportSessions = [];
let backendClassSessions = [];
let studentSelectedSessionId = "";
let studentCurriculumModuleId = "";
let studentSelectedLessonId = "";
let studentLessonTab = "session";
let studentProfile = null;
let studentProfileError = null;
let studentProfileEditingField = "";
let backendEnrollments = [];
let backendCurriculum = null;
let backendCurriculumError = null;
let adminStudents = [];
let adminCourses = [];
let adminModules = [];
let adminReleaseRows = {students: [], batches: []};
let adminReleaseError = "";
let adminStudentsBatchId = "";
let adminStudentFilterSelected = true;
let adminInstructorFilterSelected = false;
let adminOpenGroups = new Set();
let adminGrantableModules = [];
let adminLessons = [];
let adminAssignments = [];
let adminAttendance = [];
let adminAccessByStudent = {};
let adminStudentModuleGrants = {};
let adminInstructorModuleGrants = {};
let adminPendingSubmissions = [];
let adminDashboardSummary = null;
let adminBatches = [];
let adminBatchLoadError = "";
let adminInstructors = [];
let adminStudentsCourseId = "";
let adminCurriculumCourseId = "";
let adminInstructorPreviewId = "";
let adminModuleStudentId = "";
let adminModuleInstructorId = "";
let adminInstructorProfile = null;
let adminInstructorsCourseId = "";
let adminInstructorsBatchId = "";
let adminInstructorCoursesById = {};
let adminInstructorBatchRows = [];
let adminInstructorDirectoryLoaded = false;
let adminInstructorDirectoryLoading = false;
let adminInstructorDirectoryError = null;
let adminClassSessionBatchId = "";
let adminClassSessionInstructors = [];
let adminStudentProgress = [];
let javaGraderConfigured = false;
let dashboardReady = false;
let dashboardLoadError = "";
let adminProgressError = null;
let adminClassSessions = [];
let adminSupportSessions = [];
let adminCourseEnrollments = [];
let adminBatchInstructors = [];
let adminPerformanceCourseId = "";
let adminPerformanceBatchId = "";
let adminEnrollmentCourseId = "";
let adminEnrollmentBatchId = "";
let adminEnrollmentViewCourseId = "";
let adminSessionType = "TA";
let adminSessionView = "TODAY";
let adminClassStatus = "UPCOMING";
let selectedAdminStudentId = "";
let adminLearnerDashboard = null;
let adminLearnerDashboardError = null;

      let page = "home";
      const pageHistory = [];
      let selected = "j3";
      let tab = "notes";
      let timer;

      const user = () => users[profile];
      const staff = () => isAdmin || isInstructor;

      function lessons() {
        return db.lessons
          .filter(lesson =>
            user().role === "admin" || lesson.batch === user().batch
          )
          .sort((a, b) =>
            (a.date + a.time).localeCompare(b.date + b.time)
          );
      }

      function selectedLesson() {
        return lessons().find(lesson => lesson.id === selected) ||
          lessons()[0];
      }

      function toast(text) {
        $("#toast").textContent = text;
        $("#toast").hidden = false;
        clearTimeout(timer);
        timer = setTimeout(() => {
          $("#toast").hidden = true;
        }, 3500);
      }

      function save() {
        try {
          localStorage.setItem(KEY, JSON.stringify(db));
        } catch {
          toast("Storage unavailable. Changes will last only while this page is open.");
        }
      }
      let accessStudent = "umar";
db.access ||= {};

function renderAccessControls() {
  const studentSelect = document.querySelector("#access-student");
  const accessList = document.querySelector("#access-list");

  if (!studentSelect || !accessList) return;

  accessStudent = studentSelect.value;
  const student = users[accessStudent];

  const studentLessons = db.lessons.filter(
    lesson => lesson.batch === student.batch
  );

  accessList.innerHTML = studentLessons.map(lesson => {
    const permission = db.access[accessStudent]?.[lesson.id] || {
      live: true,
      recording: true
    };

    return `
      <article class="access-row">
        <strong>${esc(lesson.title)}</strong>

        <label>
          <input type="checkbox"
                 data-student="${accessStudent}"
                 data-lesson="${esc(lesson.id)}"
                 data-resource="live"
                 ${permission.live ? "checked" : ""}>
          Live class
        </label>

        <label>
          <input type="checkbox"
                 data-student="${accessStudent}"
                 data-lesson="${esc(lesson.id)}"
                 data-resource="recording"
                 ${permission.recording ? "checked" : ""}>
          Recording
        </label>
      </article>
    `;
  }).join("");
}

function canAccessResource(studentId, lessonId, resource) {
  return db.access?.[studentId]?.[lessonId]?.[resource] !== false;
}

      function metrics() {
        const list = lessons();
        const complete = list.filter(lesson =>
          lesson.ended && lesson.date <= day()
        );

        const present = complete.filter(lesson =>
          db.attendance[profile + ":" + lesson.id]
        ).length;

        const problems = list
          .filter(lesson => lesson.released)
          .flatMap(lesson => lesson.problems);

        const accepted = problems.filter(problem =>
          db.submissions[profile + ":" + problem.id]?.status === "accepted"
        );

        let attendanceStreak = 0;

        for (const lesson of [...complete].reverse()) {
          if (!db.attendance[profile + ":" + lesson.id]) break;
          attendanceStreak++;
        }

        const solvedDays = new Set(
          accepted.map(problem =>
            db.submissions[profile + ":" + problem.id].submittedOn
          )
        );

        let problemStreak = 0;
        let offset = solvedDays.has(day()) ? 0 : -1;

        while (solvedDays.has(day(offset))) {
          problemStreak++;
          offset--;
        }

        return {
          present,
          total: complete.length,
          solved: accepted.length,
          problems: problems.length,
          attendance: complete.length
            ? Math.round(present / complete.length * 100)
            : 0,
          completion: problems.length
            ? Math.round(accepted.length / problems.length * 100)
            : 0,
          attendanceStreak,
          problemStreak
        };
      }

      function title(text, description) {
        return `
          <div class="page-title">
            <div>
              <h1>${esc(text)}</h1>
              <p class="muted">${esc(description)}</p>
            </div>
          </div>
        `;
      }

      function link(url, text) {
        const safe = safeURL(url);

        return safe
          ? `<a class="btn" href="${esc(safe)}" target="_blank"
                rel="noopener noreferrer">${esc(text)} ${icon("arrow")}</a>`
          : '<span class="label orange">Instructor has not published the link yet</span>';
      }

      function assignmentRows(list) {
        return list.flatMap(lesson =>
          lesson.problems.map(problem => {
            const attempt = db.submissions[profile + ":" + problem.id];
            const locked = !lesson.released;
            const completed = attempt?.status === "accepted";

            const label = locked
              ? "Locked"
              : completed
                ? "Completed"
                : attempt?.status === "submitted"
                  ? "Under review"
                  : attempt?.status === "needs_changes"
                    ? "Changes requested"
                    : "Pending";

            const statusClass = locked
              ? "locked"
              : completed
                ? "completed"
                : "pending";

            return `
              <details class="assignment-row">
                <summary>
                  <span>
                    <strong>${esc(problem.title)}</strong>
                    <small>${esc(lesson.title)}</small>
                  </span>

                  <span class="deadline">
                    ${locked
                      ? "Deadline after release"
                      : "Due " + esc(pretty(dueDate(lesson))) + " · 11:59 PM IST"}
                  </span>

                  <span class="schedule-status ${statusClass}">
                    ${esc(label)}
                  </span>

                  <span class="chevron">${icon("down")}</span>
                </summary>

                <div class="answer-body">
                  ${locked
                    ? '<p class="empty">Your instructor will release this assignment after class.</p>'
                    : staff()
                      ? `<p>${esc(problem.question)}</p>
                         <p class="info">Open Manage classroom to review student submissions.</p>`
                      : `
                        <p>${esc(problem.question)}</p>

                        <form data-answer="${esc(problem.id)}">
                          <label class="field">
                            Your code, explanation or repository link
                            <textarea name="answer" maxlength="12000" required
                              ${completed ? "disabled" : ""}>${esc(attempt?.answer || "")}</textarea>
                          </label>

                          <button class="btn" ${completed ? "disabled" : ""}>
                            ${completed
                              ? "Accepted"
                              : attempt
                                ? "Update attempt"
                                : "Submit for review"}
                          </button>
                        </form>

                        ${attempt?.feedback
                          ? `<div class="feedback">
                               <strong>Reviewer feedback</strong><br>
                               ${esc(attempt.feedback)}
                             </div>`
                          : ""}
                      `}
                </div>
              </details>
            `;
          })
        ).join("") || '<p class="empty">No assignments published yet.</p>';
      }

      function questionDetails(a) {
        const part = (label,value) => value ? `<section class="question-part"><h4>${label}</h4><pre>${esc(value)}</pre></section>` : "";
        return `<div class="question-meta"><span class="label">${esc(a.questionType || "THEORY")}</span><span class="label">${esc(a.difficulty || "EASY")}</span><span class="label">${esc(a.points ?? 10)} marks</span><span class="label">${a.evaluationMode === "AUTOMATIC" ? "Instant evaluation" : "Instructor evaluation"}</span></div>
          ${part("Problem statement",a.instructions)}${part("Constraints",a.constraintsText)}${part("Input format",a.inputFormat)}${part("Output format",a.outputFormat)}
          ${[1,2].map(i => a["exampleInput"+i] || a["exampleOutput"+i] ? `<section class="question-example"><h4>Example ${i}</h4><div class="question-example-grid">${part("Input",a["exampleInput"+i])}${part("Output",a["exampleOutput"+i])}</div>${part("Explanation",a["exampleExplanation"+i])}</section>` : "").join("")}
          ${a.hint ? `<details class="question-hint"><summary>View hint</summary><p>${esc(a.hint)}</p></details>` : ""}
          ${a.questionType === "MCQ" && staff() ? part("Answer options",a.mcqOptions) + (isAdmin && a.correctOption != null ? part("Correct option",String(a.correctOption)) : "") : ""}`;
      }
      function backendAssignmentRows(list = backendAssignments) {
        return list.map(a => {
          const sub = backendSubmissions.find(x => Number(x.assignmentId) === Number(a.id));
          const status = String(sub?.status || "NOT_SUBMITTED").toUpperCase(), accepted = status === "ACCEPTED";
          const labels = { ACCEPTED:"Accepted", SUBMITTED:"Under review", NEEDS_CHANGES:"Try again", NOT_SUBMITTED:"Not submitted" };
          const locked = !a.released;
          const input = a.questionType === "MCQ" ?
            `<fieldset class="question-options"><legend>Choose one answer</legend>${String(a.mcqOptions||"").split(/\r?\n/).filter(Boolean).map((option,i)=>`<label><input type="radio" name="answer" value="${i+1}" required ${String(sub?.answer)===String(i+1)?"checked":""} ${accepted?"disabled":""}> <span>${esc(option)}</span></label>`).join("")}</fieldset>` :
            `<label class="field">${a.questionType === "CODING" ? "Java solution" : "Your answer"}<textarea class="${a.questionType === "CODING" ? "code-editor" : ""}" name="answer" maxlength="20000" required ${accepted?"disabled":""}>${esc(sub?.answer || a.starterCode || "")}</textarea></label>`;
          return `<details class="assignment-row"><summary><span><strong>${esc(a.title)}</strong><small>${esc(a.lessonTitle)} · ${esc(a.difficulty || "EASY")} · ${esc(a.points??10)} marks</small></span><span class="schedule-status ${locked?"locked":accepted?"completed":"pending"}">${locked?"Locked":esc(labels[status]||status)}</span><span class="chevron">${icon("down")}</span></summary><div class="answer-body question-workspace">
            <div>${questionDetails(a)}</div>
            <div class="solution-panel">${locked ? '<p class="empty">Not released yet.</p>' : `<form data-backend-assignment="${esc(a.id)}">${input}<p class="muted">${a.evaluationMode==="AUTOMATIC"?"Your answer is evaluated on submission.":"Your submitted work will be evaluated by academy staff."}</p><button class="btn" ${accepted?"disabled":""}>${accepted?"Accepted":a.evaluationMode==="AUTOMATIC"?"Check answer":sub?"Resubmit solution":"Submit solution"}</button></form>
            ${sub?.awardedPoints != null ? `<p><strong>Marks: ${esc(sub.awardedPoints)} / ${esc(a.points)}</strong></p>` : ""}
            ${sub?.feedback ? `<div class="feedback"><strong>Feedback</strong><p>${esc(sub.feedback)}</p></div>` : ""}`}</div>
          </div></details>`;
        }).join("") || '<p class="empty">No assignments available yet.</p>';
      }
      function streakCards(data) {
        if (!data) return '<p class="empty">Streak data unavailable.</p>';
        const cards=[["Learning",data.learning,"days"],["Coding",data.coding,"days"],["Attendance",data.attendance,"classes"]];
        return `<section class="streak-grid">${cards.map(([name,v,unit])=>`<article class="panel pad streak-stat"><span class="streak-name">${icon("flame")} ${name} streak</span><strong>${Number(v?.current||0)} <small>${unit}</small></strong><p>Longest: ${Number(v?.longest||0)} ${unit}</p></article>`).join("")}</section>`;
      }
      function activityCalendar(data) {
        if (!data) return "";
        // Dates are represented as calendar days in Asia/Kolkata; UTC math only steps across dates.
        const today = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
        const date = key=>today.find(x=>x.type===key).value;
        const day0=new Date(Date.UTC(+date("year"),+date("month")-1,+date("day")));
        const learning=new Set(data.learningDays||[]), coding=new Set(data.codingDays||[]);
        return `<section class="panel pad"><h2>Last 28 days</h2><div class="streak-calendar">${Array.from({length:28},(_,i)=>{const d=new Date(day0.getTime()-(27-i)*86400000).toISOString().slice(0,10);return `<span class="activity-day ${coding.has(d)?"coding":learning.has(d)?"learned":""}" title="${d} · ${coding.has(d)?"Coding":learning.has(d)?"Learning":"No activity"}" aria-label="${d}">${Number(d.slice(-2))}</span>`;}).join("")}</div><p class="muted">Green: learning · Blue: coding accepted · Grey: no recorded activity</p></section>`;
      }
      function progressCards() {
        const data = backendProgress
          ? {
              attendance: Number(backendProgress.attendancePercent ?? 0),
              present: Number(backendProgress.presentLessons ?? 0),
              total: Number(backendProgress.totalLessons ?? 0),
              completion: Number(backendProgress.assignmentCompletionPercent ?? 0),
              solved: Number(backendProgress.acceptedAssignments ?? 0),
              problems: Number(backendProgress.releasedAssignments ?? 0)
            }
          : metrics();

        const pending = backendProgress
          ? Math.max(
              0,
              Number(backendProgress.releasedAssignments ?? 0) -
                Number(backendProgress.submittedAssignments ?? 0)
            )
          : lessons()
              .filter(lesson => lesson.released)
              .filter(lesson => lesson.problems.some(problem =>
                db.submissions[profile + ":" + problem.id]?.status !== "accepted"
              )).length;

        return `
          <div class="stat-grid">
            <article class="stat-box">
              <div class="stat-top">Attendance ${icon("calendar")}</div>
              <strong>${data.attendance}%</strong>
              <progress max="100" value="${data.attendance}" aria-label="Class attendance"></progress>
              <p>${data.present} of ${data.total} lessons attended</p>
            </article>
            <article class="stat-box">
              <div class="stat-top">Assignment completion ${icon("check")}</div>
              <strong>${data.completion}%</strong>
              <progress max="100" value="${data.completion}" aria-label="Assignment completion"></progress>
              <p>${data.solved} of ${data.problems} released assignments accepted</p>
            </article>
            <article class="stat-box">
              <div class="stat-top">Pending assignments ${icon("book")}</div>
              <strong>${pending}</strong>
              <p>Released assignments not yet submitted.</p>
            </article>
          </div>
        `;
      }

      function studentCurriculumLessons() {
        const courses = Array.isArray(backendCurriculum) ? backendCurriculum : [];
        const accessById = new Map((backendLessonAccess || []).map(item => [
          String(item.lessonId ?? item.id), item
        ]));

        return courses.flatMap(course => course.modules || []).flatMap(module =>
          (module.lessons || []).map(lesson => {
            const id = lesson.lessonId ?? lesson.id;
            const access = accessById.get(String(id)) || {};
            return { ...lesson, ...access, lessonId: id };
          })
        );
      }

      function studentSessionAccess(session) {
        return backendLessonAccess.find(item =>
          Number(item.lessonId) === Number(session?.lessonId)
        ) || {};
      }

      function studentSessionDateParts(session) {
        if (!session?.startsAt) return { day: "—", month: "TBD" };
        const raw = String(session.startsAt);
        const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
        const date = new Date(hasOffset
          ? raw
          : raw + (session.timeZone === "Asia/Kolkata" ? "+05:30" : "Z"));
        if (Number.isNaN(date.getTime())) return { day: "—", month: "TBD" };
        const parts = new Intl.DateTimeFormat("en-IN", {
          day: "2-digit", month: "short", timeZone: session.timeZone || "Asia/Kolkata"
        }).formatToParts(date);
        return {
          day: parts.find(part => part.type === "day")?.value || "—",
          month: (parts.find(part => part.type === "month")?.value || "TBD").toUpperCase()
        };
      }

      function studentPerformanceSnapshot() {
        const attendance = Number(backendProgress?.attendancePercent ?? 0);
        const solving = Number(backendProgress?.assignmentCompletionPercent ?? 0);
        const accepted = Number(backendProgress?.acceptedAssignments ?? 0);
        const released = Number(backendProgress?.releasedAssignments ?? 0);
        const attendanceStreak = Number(backendStreaks?.attendance?.current ?? 0);
        const problemStreak = Number(backendStreaks?.coding?.current ?? 0);
        return `<aside class="student-performance-aside panel" aria-label="Performance summary">
          <div class="student-performance-aside-heading"><span>${icon("chart")}</span><h2>Performance</h2></div>
          <p class="student-performance-aside-intro"><strong>CONSISTENCY BUILDS PROGRESS</strong><span>Your learning, at a glance</span><small>Latest metrics from your academy records.</small></p>
          <section class="student-side-performance-row"><div><strong>Attendance</strong><small>${Number(backendProgress?.presentLessons ?? 0)} of ${Number(backendProgress?.totalLessons ?? 0)} completed classes</small></div><div class="student-side-meter accent-yellow" style="--meter-value:${Math.max(0, Math.min(100, attendance))}%"><span>${attendance}</span></div><span class="student-side-streak accent-yellow">${icon("flame")} ${attendanceStreak}</span></section>
          <section class="student-side-performance-row"><div><strong>Problem solving</strong><small>${accepted} accepted of ${released} released assignments</small></div><div class="student-side-meter accent-orange" style="--meter-value:${Math.max(0, Math.min(100, solving))}%"><span>${solving}</span></div><span class="student-side-streak accent-orange">${icon("flame")} ${problemStreak}</span></section>
          <div class="student-side-progress-line"><span>Assignment progress</span><strong>${solving}%</strong><progress max="100" value="${solving}"></progress></div>
        </aside>`;
      }

      function studentDashboardHome() {
  const sessions = [...backendClassSessions]
    .filter(item => String(item.status || "").toUpperCase() !== "COMPLETED")
    .sort((a, b) => String(a.startsAt || "").localeCompare(String(b.startsAt || "")));

  const reminders = [];
  if (sessions.length) {
    reminders.push({
      icon: "calendar",
      title: "Upcoming class",
      detail: `${sessions[0].lessonTitle || "Your next class"} · ${sessionDateTime(sessions[0])}`,
      page: "classroom"
    });
  }

  const pending = Number(backendProgress?.pendingAssignments || 0);
  if (pending > 0) {
    reminders.push({
      icon: "book",
      title: `${pending} assignment${pending === 1 ? "" : "s"} need submission`,
      detail: "Open your released assignments",
      page: "assignments"
    });
  }

  const awaitingReview = (backendSubmissions || []).filter(
    item => String(item.status || "").toUpperCase() === "SUBMITTED"
  ).length;

  if (awaitingReview > 0) {
    reminders.push({
      icon: "check",
      title: `${awaitingReview} submission${awaitingReview === 1 ? "" : "s"} awaiting review`,
      detail: "Check for instructor feedback",
      page: "assignments"
    });
  }

  return `
    <div class="student-home-heading">
      <div>
        <span class="curriculum-kicker">STUDENT WORKSPACE</span>
        <h1>Welcome back</h1>
        <p>Your classes, reminders and learning progress.</p>
      </div>
      <span class="label green">Course active</span>
    </div>

    ${dashboardOverviewWidgets(backendClassSessions, reminders, "Your schedule")}
    ${studentPerformanceSnapshot()}

    <div class="student-home-shortcuts">
      <button class="btn light" data-page="curriculum">Browse curriculum</button>
      <button class="btn light" data-page="assignments">Open assignments</button>
      <button class="btn light" data-page="support">Ask for support</button>
    </div>`;
}

      function studentPerformancePage() {
        const attendance = Number(backendProgress?.attendancePercent ?? 0);
        const solving = Number(backendProgress?.assignmentCompletionPercent ?? 0);
        const present = Number(backendProgress?.presentLessons ?? 0);
        const lessonsTotal = Number(backendProgress?.totalLessons ?? 0);
        const accepted = Number(backendProgress?.acceptedAssignments ?? 0);
        const released = Number(backendProgress?.releasedAssignments ?? 0);
        const pending = Number(backendProgress?.pendingAssignments ?? 0);
        const attendanceStreak = Number(backendStreaks?.attendance?.current ?? 0);
        const problemStreak = Number(backendStreaks?.coding?.current ?? 0);
        return `<div class="student-performance-page-head"><div><span class="curriculum-kicker">YOUR LEARNING OVERVIEW</span><h1>Performance</h1><p>Progress updates when your attendance and assignment reviews are recorded.</p></div><button class="btn light" data-page="classroom">Open classroom</button></div>
          <section class="student-performance-hero panel"><div class="student-performance-hero-copy"><span class="kicker">CONSISTENCY BUILDS PROGRESS</span><h2>Your learning, at a glance</h2><p>Use these metrics to decide what to focus on next.</p></div><div class="student-performance-rings">
            <div class="student-ring accent-yellow" style="--ring-value:${Math.max(0, Math.min(100, attendance))}%"><span>${attendance}%</span><small>Attendance</small></div>
            <div class="student-ring accent-pink" style="--ring-value:${Math.max(0, Math.min(100, solving))}%"><span>${solving}%</span><small>Assignments</small></div>
          </div></section>
          <div class="student-performance-detail-grid">
            <article class="student-performance-detail accent-blue"><span>Class attendance</span><strong>${present} <small>/ ${lessonsTotal}</small></strong><p>${attendance}% of recorded class attendance</p><progress max="100" value="${attendance}"></progress></article>
            <article class="student-performance-detail accent-pink"><span>Accepted assignments</span><strong>${accepted} <small>/ ${released}</small></strong><p>${pending} released assignment${pending === 1 ? "" : "s"} still need attention</p><progress max="100" value="${solving}"></progress></article>
            
            <article class="student-performance-detail accent-violet"><span>Practice goal</span><strong>${esc(backendProgress?.pointsToday ?? 0)} / ${esc(backendProgress?.dailyPointsGoal ?? 50)} <small>points today</small></strong><p>Accepted marks from work submitted today.</p></article>
          </div>
          ${streakCards(backendStreaks)}${activityCalendar(backendStreaks)}<section class="student-performance-note panel"><h2>How these numbers work</h2><p>Attendance is based on completed classes marked by your instructor. Assignment completion counts accepted work among assignments released to you. Learning days count a completed recording, present attendance, or accepted assignment. Coding days count accepted coding solutions. One credit per day; a missed full day resets daily streaks. Attendance counts consecutive classes marked present. All days use India time.</p></section>`;
      }

      function studentCurriculumPage() {
        const courses = Array.isArray(backendCurriculum) ? backendCurriculum : [];
        const accessById = new Map((backendLessonAccess || []).map(item => [
          String(item.lessonId ?? item.id), item
        ]));
        const modules = courses.flatMap((course, courseIndex) =>
          (course.modules || []).map((module, moduleIndex) => ({
            course, module, courseIndex, moduleIndex,
            key: String(module.id ?? module.moduleId ?? `${courseIndex}:${moduleIndex}`)
          }))
        );
        const activeModule = modules.find(item => item.key === String(studentCurriculumModuleId)) || modules[0];
        if (activeModule) studentCurriculumModuleId = activeModule.key;
        const allLessons = modules.flatMap(item => item.module.lessons || []);
        const lessonCount = allLessons.length;
        const activeLessons = activeModule?.module.lessons || [];
        return `<div class="student-curriculum-heading"><div><span class="curriculum-kicker">CORE SKILLS AND CURRICULUM</span><h1>Learning path</h1><p>Choose a module to see its classes, assignments, and resources.</p></div><span class="curriculum-batch">${courses.length} course${courses.length === 1 ? "" : "s"}</span></div>
          ${backendCurriculumError ? `<p class="empty">Could not load your curriculum: ${esc(backendCurriculumError)}</p>` : ""}
          <div class="student-curriculum-layout"><aside class="student-module-rail" aria-label="Course modules">
            ${modules.map(item => {
              const active = item.key === activeModule?.key;
              const lessons = item.module.lessons || [];
              const released = lessons.some(lesson => {
                const id = lesson.lessonId ?? lesson.id;
                return backendAssignments.some(assignment => Number(assignment.lessonId) === Number(id) && assignment.released);
              });
              return `<article class="student-module-card ${active ? "active" : ""}"><small>MODULE ${String(item.module.moduleOrder || item.moduleIndex + 1).padStart(2, "0")}</small><h2>${esc(item.module.moduleName || item.module.name || "Learning module")}</h2><p>${esc(item.course.courseName || item.course.name || "Course")}</p><button class="student-module-open" type="button" data-student-module="${esc(item.key)}">${icon("play")} <span>Classes</span><span>${active ? "In progress" : "Open"}</span></button><div class="student-module-status ${released ? "available" : "locked"}">${released ? icon("check") : icon("lock")} ${released ? "Assignments released" : "Assignments appear after release"}</div></article>`;
            }).join("") || '<div class="student-module-card"><p class="empty">Your modules will appear after you are enrolled and the curriculum is published.</p></div>'}
          </aside><section class="student-curriculum-lessons"><div class="student-curriculum-list-head"><div><span class="kicker">${esc(activeModule?.course.courseName || "YOUR COURSE")}</span><h2>${esc(activeModule?.module.moduleName || "Select a module")}</h2></div><span>${activeLessons.length} classes · ${lessonCount} total lessons</span></div>
            ${activeModule ? `<details class="course-syllabus"><summary>View course syllabus</summary>${(activeModule.course.modules || []).map(module => `<div><strong>${esc(module.moduleName)}</strong><ol>${(module.lessons || []).map(lesson => `<li>${esc(lesson.title)}</li>`).join("") || '<li>Lessons to be published</li>'}</ol></div>`).join("")}</details>` : ""}
            ${activeLessons.map((lesson, index) => {
              const lessonId = lesson.lessonId ?? lesson.id;
              const access = accessById.get(String(lessonId)) || {};
              const assignments = backendAssignments.filter(item => Number(item.lessonId) === Number(lessonId));
              const session = backendClassSessions.find(item => Number(item.lessonId) === Number(lessonId));
              const dayDate = session ? studentSessionDateParts(session) : null;
              const lecture = access.recordingAllowed && access.recordingLink ? "Recording" : access.liveAllowed && access.liveLink ? "Live class" : "Lesson";
              return `<button type="button" class="student-lesson-row" data-student-open-lesson="${esc(lessonId)}"><span class="student-lesson-day"><small>LESSON</small><strong>${String(lesson.lessonOrder || index + 1).padStart(2, "0")}</strong>${dayDate ? `<em>${esc(dayDate.day)} ${esc(dayDate.month)}</em>` : ""}</span><span class="student-lesson-name"><strong>${esc(lesson.title || lesson.lessonTitle || "Class")}</strong><small>${esc(lessonScheduleText({ ...lesson, ...access }))}</small></span><span class="student-lesson-metric"><small>LECTURE</small><strong>${lecture}</strong></span><span class="student-lesson-metric"><small>ASSIGNMENTS</small><strong>${assignments.length}</strong></span><span class="student-lesson-metric extra"><small>ADDITIONAL</small><strong>—</strong></span><span class="student-lesson-chevron">${icon("arrow")}</span></button>`;
            }).join("") || '<p class="empty">No lessons are available in this module yet.</p>'}
          </section></div>`;
      }

      function studentAssignmentPage() {
        const accepted = backendSubmissions.filter(item => String(item.status).toUpperCase() === "ACCEPTED").length;
        const pending = Math.max(0, backendAssignments.filter(item => item.released).length - accepted);
        return `<div class="student-assignment-head"><div><span class="curriculum-kicker">PRACTICE AND SUBMISSIONS</span><h1>Assignments</h1><p>Open a released assignment, submit your work, and review instructor feedback.</p></div><span class="curriculum-batch">${backendAssignments.length} total</span></div>
          <div class="student-assignment-summary"><div><small>RELEASED</small><strong>${backendAssignments.filter(item => item.released).length}</strong></div><div><small>ACCEPTED</small><strong>${accepted}</strong></div><div><small>NEEDS ATTENTION</small><strong>${pending}</strong></div></div>
          <section class="student-assignment-list"><div class="student-assignment-list-head"><span>ASSIGNMENT</span><span>COURSE / LESSON</span><span>STATUS</span><span>OPEN</span></div>${backendAssignments.length ? backendAssignments.map((assignment, index) => {
            const submission = backendSubmissions.find(item => Number(item.assignmentId) === Number(assignment.id));
            const status = String(submission?.status || "NOT_SUBMITTED").toUpperCase();
            const statusText = !assignment.released ? "LOCKED" : status === "ACCEPTED" ? "ACCEPTED" : status === "SUBMITTED" ? "UNDER REVIEW" : status === "NEEDS_CHANGES" ? "CHANGES REQUESTED" : "NOT SUBMITTED";
            return `<article class="student-assignment-item"><span class="student-assignment-index">${String(index + 1).padStart(2, "0")}</span><div class="student-assignment-item-content"><div class="student-assignment-item-meta"><strong>${esc(assignment.courseName || "Course")}</strong><span class="schedule-status ${status === "ACCEPTED" ? "completed" : !assignment.released ? "locked" : "pending"}">${esc(statusText)}</span></div>${backendAssignmentRows([assignment])}</div></article>`;
          }).join("") : '<div class="student-assignment-empty">No assignments have been added to your enrolled courses yet.</div>'}</section>`;
      }

      function studentClassroomView() {
        const lessonsById = new Map();
        studentCurriculumLessons().forEach(lesson => lessonsById.set(String(lesson.lessonId), lesson));
        backendLessonAccess.forEach(lesson => {
          const id = lesson.lessonId ?? lesson.id;
          lessonsById.set(String(id), { ...(lessonsById.get(String(id)) || {}), ...lesson, lessonId: id });
        });
        backendClassSessions.forEach(session => {
          if (session.lessonId != null) {
            const key = String(session.lessonId);
            lessonsById.set(key, { ...(lessonsById.get(key) || {}), lessonId: session.lessonId, title: session.lessonTitle, courseName: session.courseName });
          }
        });
        const lessons = [...lessonsById.values()];
        const lesson = lessons.find(item => String(item.lessonId) === String(studentSelectedLessonId)) || lessons[0];
        if (lesson) studentSelectedLessonId = String(lesson.lessonId);
        const session = backendClassSessions.find(item => Number(item.lessonId) === Number(lesson?.lessonId));
        const liveUrl = lesson?.liveAllowed ? safeURL(lesson.liveLink) : "";
        const recordingUrl = lesson?.recordingAllowed ? safeURL(lesson.recordingLink) : "";
        const attendance = backendAttendance.find(item => Number(item.lessonId) === Number(lesson?.lessonId));
        const lessonAssignments = backendAssignments.filter(item =>
          Number(item.lessonId) === Number(lesson?.lessonId) ||
          (item.lessonTitle && item.lessonTitle === (lesson?.title || lesson?.lessonTitle))
        );
        const sessionContent = `<div class="student-recording-stage"><div class="student-recording-art"><span class="student-video-icon">${icon("play")}</span><span class="student-recording-art-title">${esc(lesson?.courseName || "CODRAX ACADEMY")}<strong>${esc(lesson?.title || lesson?.lessonTitle || "Session recording")}</strong></span><span class="student-recording-progress"></span></div><div class="student-recording-info"><span class="label ${session?.status === "COMPLETED" ? "green" : "orange"}">${session?.status === "COMPLETED" ? "SESSION RECORDING" : "UPCOMING SESSION"}</span><h2>${esc(lesson?.title || lesson?.lessonTitle || "Class session")}</h2><p>${esc(session ? sessionDateTime(session) : lessonScheduleText(lesson || {}))}</p><div class="actions">${recordingUrl ? `<a class="btn" href="${esc(recordingUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Watch recording" title="Watch recording">${icon("play")}</a>` : ""}${liveUrl ? `<a class="btn light" href="${esc(liveUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Join live class" title="Join live class">${icon("play")}</a>` : ""}${recordingUrl ? `<form data-complete-lesson="${esc(lesson.lessonId)}"><button class="btn light" ${(backendStreaks?.completedLessonIds||[]).map(String).includes(String(lesson.lessonId))?"disabled":""}>${(backendStreaks?.completedLessonIds||[]).map(String).includes(String(lesson.lessonId))?"Completed":"Mark recording completed"}</button></form>` : ""}${!recordingUrl && !liveUrl ? '<span class="label locked">Recording or meeting link is not available yet</span>' : ""}</div></div></div>`;
        let tabContent = sessionContent;
        if (studentLessonTab === "assignment") tabContent = `<div class="student-class-tab-body">${backendAssignmentRows(lessonAssignments)}</div>`;
        if (studentLessonTab === "practice") tabContent = `<div class="student-class-tab-body"><h2>Additional problems</h2><p class="muted">Optional practice will appear here when published for this lesson.</p></div>`;
        if (studentLessonTab === "feedback") tabContent = `<div class="student-class-tab-body"><h2>Rate completed classes</h2>${classReviewEditor(lesson?.lessonId)}<h2>Lesson feedback</h2><form data-lesson-feedback="${esc(lesson?.lessonId || "")}"><label class="field">Tell us what helped and where you need support<textarea name="feedback" maxlength="2000" required>${esc(backendLessonFeedback.find(item => Number(item.lessonId) === Number(lesson?.lessonId))?.feedback || "")}</textarea></label><button class="btn" type="submit">Save feedback</button></form></div>`;
        return `<div class="student-classroom-heading"><div><span class="curriculum-kicker">CLASSROOM</span><h1>${esc(lesson?.title || lesson?.lessonTitle || "Your classes")}</h1><p>${esc(session?.courseName || lesson?.courseName || "Your enrolled course")} · ${esc(session?.batchName || "Batch schedule")}</p></div><div class="student-classroom-summary"><span>${attendance?.status === "PRESENT" ? "✓" : "◷"}</span><small>CLASS ATTENDANCE</small><strong>${attendance?.status || (session?.status === "COMPLETED" ? "Awaiting record" : "Upcoming")}</strong></div></div>
          <div class="student-classroom-layout"><aside class="student-recording-rail"><h2>Sessions</h2>${lessons.map(item => `<button type="button" class="student-recording-nav ${String(item.lessonId) === String(lesson?.lessonId) ? "active" : ""}" data-student-open-lesson="${esc(item.lessonId)}"><span>${icon("play")}</span><span><strong>${esc(item.title || item.lessonTitle || "Class")}</strong><small>${esc(item.courseName || "Course")}</small></span></button>`).join("") || '<p class="empty">No sessions are available yet.</p>'}</aside>
          <section class="student-classroom-main"><div class="student-classroom-tabs" role="tablist" aria-label="Lesson sections">${[["session", "Session"], ["assignment", "Assignment"], ["practice", "Additional problems"], ["feedback", "Feedback"]].map(([id, label]) => `<button type="button" role="tab" data-student-tab="${id}" class="${studentLessonTab === id ? "active" : ""}" aria-selected="${studentLessonTab === id}">${label}${id === "assignment" ? ` <small>${lessonAssignments.length}</small>` : ""}</button>`).join("")}</div>${tabContent}</section></div>`;
      }

      function scheduleInstant(lesson) {
        if (!lesson?.scheduledAt) return null;
        const raw = String(lesson.scheduledAt);
        const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
        const value = hasOffset
          ? raw
          : raw + (lesson.timeZone === "Asia/Kolkata" ? "+05:30" : "Z");
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
      }

      function homeUpdates() {
        const entries = [];
        const lessonsForStudent = studentCurriculumLessons();

        for (const lesson of lessonsForStudent) {
          const titleText = lesson.title || lesson.lessonTitle || "Class lesson";
          const recordingUrl = lesson.recordingAllowed ? safeURL(lesson.recordingLink) : "";
          if (recordingUrl) {
            entries.push({
              icon: "play",
              title: "Recording available",
              description: titleText,
              label: "Open Classroom"
            });
          }
        }

        for (const assignment of backendAssignments || []) {
          if (!assignment.released) continue;
          const submission = backendSubmissions.find(item =>
            Number(item.assignmentId) === Number(assignment.id)
          );
          if (String(submission?.status || "").toUpperCase() === "ACCEPTED") continue;
          entries.push({
            icon: "book",
            title: submission ? "Assignment update needed" : "Assignment unlocked",
            description: `${assignment.title || "Assignment"} · ${assignment.lessonTitle || ""}`,
            label: "Open assignments",
            page: "assignments"
          });
        }

        for (const submission of backendSubmissions || []) {
          const status = String(submission.status || "").toUpperCase();
          if (!["ACCEPTED", "NEEDS_CHANGES"].includes(status)) continue;
          entries.push({
            icon: "check",
            title: status === "ACCEPTED" ? "Assignment accepted" : "Changes requested",
            description: submission.assignmentTitle || submission.lessonTitle || "Your submission was reviewed",
            label: "View feedback",
            page: "assignments"
          });
        }

        return `
          <section class="home-updates panel" aria-labelledby="updates-heading">
            <div class="updates-heading">
              <div>
                <h2 id="updates-heading">Updates</h2>
                <p>Recordings and assignment updates from the academy.</p>
              </div>
              ${icon("calendar")}
            </div>
            ${entries.length
              ? entries.slice(0, 4).map(entry => `
                  <article class="update-row">
                    <span class="update-icon">${icon(entry.icon)}</span>
                    <div>
                      <h3>${esc(entry.title)}</h3>
                      <p>${esc(entry.description)}</p>
                    </div>
                    <button class="btn light" data-page="${esc(entry.page || "classroom")}">
                      ${esc(entry.label)}
                    </button>
                  </article>
                `).join("")
              : `<p class="updates-empty">No new recordings or assignment updates.</p>`}
          </section>
        `;
      }

      function instructorCourseCards() {
        const assignedCourses = instructorCourses.length
          ? instructorCourses.map(course => {
              const students = instructorEnrollments.filter(enrollment => Number(enrollment.courseId) === Number(course.courseId));
              return `<article class="upcoming-lesson"><span class="label green">Assigned course</span><h3>${esc(course.courseName || "Course")}</h3><p>${students.length} enrolled students</p><button class="btn light" data-page="progress">View student progress</button></article>`;
            }).join("")
          : `<p class="empty">No courses are assigned to your instructor account yet. Ask an administrator to assign a course.</p>`;
        const assignedModules = instructorModules.length
          ? `<article class="upcoming-lesson"><span class="label green">Module access</span><h3>${instructorModules.length} assigned modules</h3><p>${instructorModules.map(module => esc(module.name)).join(" · ")}</p><button class="btn light" data-page="curriculum">View assigned syllabus</button></article>`
          : `<p class="empty">No modules are assigned to your account yet. Ask an administrator to grant module access.</p>`;
        return `<section class="upcoming-grid">${assignedCourses}${assignedModules}</section>`;
      }
function dashboardEventDate(event) {
  const raw = event?.startsAt || event?.scheduledAt;
  if (!raw) return null;

  const value = String(raw);
  const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  const date = new Date(
    hasOffset
      ? value
      : value + (event?.timeZone === "Asia/Kolkata" ? "+05:30" : "Z")
  );

  return Number.isNaN(date.getTime()) ? null : date;
}

function dashboardOverviewWidgets(events, reminders, scheduleTitle) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const eventDays = new Set(
    (events || [])
      .map(dashboardEventDate)
      .filter(date =>
        date &&
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth()
      )
      .map(date => date.getDate())
  );

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const monthName = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  }).format(now);

  const calendar = `
    <section class="overview-widget panel">
      <div class="overview-widget-head">
        <div><span class="kicker">ACADEMY CALENDAR</span><h2>${esc(monthName)}</h2></div>
        <span class="calendar-count">${eventDays.size} class days</span>
      </div>
      <div class="overview-calendar-grid">
        ${weekdays.map(day => `<span class="weekday">${day}</span>`).join("")}
        ${Array.from(
          { length: monthStart.getDay() },
          () => '<span class="calendar-blank"></span>'
        ).join("")}
        ${Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;
          const isToday = day === now.getDate();
          const hasEvent = eventDays.has(day);
          return `<span class="calendar-day ${isToday ? "today" : ""} ${hasEvent ? "has-event" : ""}">${day}</span>`;
        }).join("")}
      </div>
    </section>`;

  const upcoming = (events || [])
    .map(event => ({ event, date: dashboardEventDate(event) }))
    .filter(item => item.date && item.date >= now)
    .sort((a, b) => a.date - b.date)
    .slice(0, 4);

  const schedule = `
    <section class="overview-widget panel">
      <div class="overview-widget-head">
        <div><span class="kicker">ON YOUR CALENDAR</span><h2>${esc(scheduleTitle)}</h2></div>
        <button class="btn light" data-page="classroom">View all</button>
      </div>
      ${upcoming.map(({ event, date }) => `
        <article class="overview-agenda-item">
          <time>${esc(date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: event.timeZone || "Asia/Kolkata"
          }))}</time>
          <div>
            <strong>${esc(event.lessonTitle || event.title || "Class session")}</strong>
            <small>${esc(event.courseName || event.batchName || "Academy class")} ·
              ${esc(date.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                timeZone: event.timeZone || "Asia/Kolkata"
              }))}
            </small>
          </div>
          <span class="agenda-dot"></span>
        </article>
      `).join("") || '<p class="empty">No upcoming sessions are scheduled.</p>'}
    </section>`;

  const reminderPanel = `
    <section class="overview-widget panel">
      <div class="overview-widget-head">
        <div><span class="kicker">STAY ON TRACK</span><h2>Smart reminders</h2></div>
        ${icon("calendar")}
      </div>
      ${reminders.length
        ? reminders.slice(0, 4).map(item => `
            <button class="overview-reminder" data-page="${esc(item.page)}">
              <span class="reminder-icon">${icon(item.icon)}</span>
              <span><strong>${esc(item.title)}</strong><small>${esc(item.detail)}</small></span>
              ${icon("arrow")}
            </button>
          `).join("")
        : '<p class="empty">You are up to date. New reminders will appear here.</p>'}
    </section>`;

  return `
    <div class="dashboard-overview-widgets">
      ${calendar}
      <div class="overview-widget-stack">${schedule}${reminderPanel}</div>
    </div>`;
}

function dashboardPerformanceCharts(rows) {
  const records = Array.isArray(rows) ? rows : [];
  const total = records.reduce((sum, row) => sum + Number(row.releasedAssignments || 0), 0);
  const submitted = records.reduce((sum, row) => sum + Number(row.submittedAssignments || 0), 0);
  const accepted = records.reduce((sum, row) => sum + Number(row.acceptedAssignments || 0), 0);
  const pending = Math.max(0, total - submitted);
  const submissionPercent = total ? Math.round(submitted / total * 100) : 0;

  const courses = new Map();
  records.forEach(row => {
    const name = row.courseName || "Course";
    if (!courses.has(name)) courses.set(name, []);
    courses.get(name).push(row);
  });

  const bars = [...courses.entries()].slice(0, 5).map(([name, group]) => {
    const attendance = Math.round(
      group.reduce((sum, row) => sum + Number(row.attendancePercent || 0), 0) / group.length
    );
    const assignments = Math.round(
      group.reduce((sum, row) => sum + Number(row.assignmentCompletionPercent || 0), 0) / group.length
    );

    return `
      <div class="overview-bar-group">
        <div class="overview-bars">
          <span class="bar attendance-bar" style="height:${Math.max(3, attendance)}%" title="Attendance ${attendance}%"></span>
          <span class="bar completion-bar" style="height:${Math.max(3, assignments)}%" title="Assignments ${assignments}%"></span>
        </div>
        <small>${esc(name)}</small>
      </div>`;
  }).join("");

  return `
    <div class="overview-chart-grid">
      <section class="overview-widget panel">
        <div class="overview-widget-head">
          <div><span class="kicker">ASSIGNMENT ACTIVITY</span><h2>Homework submissions</h2></div>
          <button class="btn light" data-page="assignments">Review</button>
        </div>
        <div class="overview-donut-wrap">
          <div class="overview-donut" style="--submitted:${submissionPercent}%">
            <strong>${submissionPercent}%</strong><small>submitted</small>
          </div>
          <div class="overview-legend">
            <p>Total assigned <b>${total}</b></p>
            <p>Accepted <b>${accepted}</b></p>
            <p>Awaiting submission <b>${pending}</b></p>
          </div>
        </div>
      </section>

      <section class="overview-widget panel">
        <div class="overview-widget-head">
          <div><span class="kicker">LEARNING OUTCOMES</span><h2>Student performance</h2></div>
          <button class="btn light" data-page="progress">Details</button>
        </div>
        <div class="overview-chart-legend">
          <span><i class="legend-blue"></i>Attendance</span>
          <span><i class="legend-violet"></i>Assignments</span>
        </div>
        <div class="overview-bar-chart">
          ${bars || '<p class="empty">Charts will appear when learner progress is recorded.</p>'}
        </div>
      </section>
    </div>`;
}

function instructorAttendanceStreak() {
  const recent = [...instructorClassSessions]
    .filter(session => String(session.status || "").toUpperCase() === "COMPLETED")
    .sort((a, b) => String(b.startsAt || "").localeCompare(String(a.startsAt || "")));

  let streak = 0;
  for (const session of recent) {
    const roster = instructorRostersBySession?.[session.id] || [];
    if (!roster.length || roster.some(student => !student.status)) break;
    streak++;
  }

  return streak;
}
function instructorHome() {
  const lessonCount = instructorLessons.length;
  const taughtSessions = instructorClassSessions.filter(
  session => Number(session.taughtMinutes) > 0
);

const classesTaught = taughtSessions.length;

const minutesTaught = taughtSessions.reduce(
  (total, session) => total + Number(session.taughtMinutes),
  0
);

const hoursTaught = (minutesTaught / 60).toFixed(1);
  const courseCount = instructorCourses.length;
  const upcomingCount = instructorLessons.filter(lesson => {
    const instant = scheduleInstant(lesson);
    return instant && instant.getTime() >= Date.now();
  }).length;

  const reminders = [];
  if (instructorPendingSubmissions.length) {
    reminders.push({
      icon: "book",
      title: `${instructorPendingSubmissions.length} homework submissions to review`,
      detail: "Open the instructor review queue",
      page: "assignments"
    });
  }
  if (upcomingCount) {
    reminders.push({
      icon: "calendar",
      title: `${upcomingCount} upcoming lessons`,
      detail: "Check your teaching schedule",
      page: "classroom"
    });
  }

  return `
    <div class="workspace-title">
      <div><h1>Instructor workspace</h1><p>Your classes, learner progress and review tasks.</p></div>
      <span class="curriculum-batch">Instructor</span>
    </div>

    <section class="stat-grid">
    <article class="stat-box">
  <button class="stat-box-link" type="button" data-page="curriculum">
    <span class="stat-top">Assigned courses</span>
    <strong>${courseCount}</strong>
    <span>View your assigned courses →</span>
  </button>
</article>
    <article class="stat-box"><div class="stat-top">Lessons</div><strong>${lessonCount}</strong><p>Lessons across your courses</p></article>
      <article class="stat-box"><div class="stat-top">Upcoming lessons</div><strong>${upcomingCount}</strong><p>Scheduled future lessons</p></article>
      <article class="stat-box">
  <div class="stat-top">Classes taught</div>
  <strong>${classesTaught}</strong>
  <p>Classes with recorded teaching time</p>
</article>
<article class="stat-box">
  <div class="stat-top">Hours taught</div>
  <strong>${hoursTaught}</strong>
  <p>Time recorded across those classes</p>
</article>
    </section>

    ${dashboardPerformanceCharts(instructorProgressRows)}
    ${dashboardOverviewWidgets(instructorClassSessions, reminders, "Your classes")}

    <p class="info">
      Your assigned courses include ${instructorEnrollments.length} student enrollments.
    </p>
    <div class="section-head"><h2>Your assigned courses</h2>
      <button class="btn light" data-page="curriculum">View curriculum</button>
    </div>
    ${instructorCourseCards()}
    ${instructorLoadError
      ? `<section class="panel pad"><p class="empty">${esc(instructorLoadError)}</p></section>`
      : ""}`;
}

      function sessionDateTime(session) {
        if (!session || !session.startsAt) return "Time not published";
        const raw = String(session.startsAt);
        const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
        const value = hasOffset
          ? raw
          : raw + (session.timeZone === "Asia/Kolkata" ? "+05:30" : "Z");
        const instant = new Date(value);
        if (Number.isNaN(instant.getTime())) return raw;
        return new Intl.DateTimeFormat("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: session.timeZone || "Asia/Kolkata"
        }).format(instant);
      }

function instructorClassroom() {
  const sessions = [...instructorClassSessions];

  const live = sessions.filter(
    session => String(session.status).toUpperCase() === "LIVE"
  );

  const upcoming = sessions
    .filter(session => String(session.status).toUpperCase() === "UPCOMING")
    .sort((a, b) =>
      String(a.startsAt || "").localeCompare(String(b.startsAt || ""))
    );

  const completed = sessions
    .filter(session => String(session.status).toUpperCase() === "COMPLETED")
    .sort((a, b) =>
      String(b.startsAt || "").localeCompare(String(a.startsAt || ""))
    );

  function sessionCard(session) {
    const status = String(session.status || "").toUpperCase();
    const roster = instructorRostersBySession[session.id] || [];

    const lesson = instructorLessons.find(
      item => Number(item.id) === Number(session.lessonId)
    );

    const liveUrl = safeURL(lesson?.liveLink);

    const recordingUrl = safeURL(lesson?.recordingLink);
    const meetingControl = `<div class="actions">
      ${liveUrl
        ? `<a class="btn video-action" href="${esc(liveUrl)}" target="_blank" rel="noopener noreferrer"
             aria-label="Join live class for ${esc(session.lessonTitle || "lesson")}" title="Join live class">${icon("play")}</a>`
        : '<span class="label locked">Live class unavailable</span>'}
      ${recordingUrl
        ? `<a class="btn light video-action" href="${esc(recordingUrl)}" target="_blank" rel="noopener noreferrer"
             aria-label="Watch recording for ${esc(session.lessonTitle || "lesson")}" title="Watch recording">${icon("play")}</a>`
        : ""}
    </div>`;

    const rescheduleControl =
      status === "UPCOMING" || status === "LIVE"
        ? `<form data-reschedule-session="${esc(session.id)}"
                 class="admin-subsection">
             <h3>Change class date or time</h3>
             <p class="muted">
               Time zone: ${esc(session.timeZone || "Asia/Kolkata")}
             </p>

             <label class="field">
               New start
               <input name="startsAt" type="datetime-local" required
                      value="${esc(
                        String(session.startsAt || "").slice(0, 16)
                      )}">
             </label>

             <label class="field">
               New end
               <input name="endsAt" type="datetime-local" required
                      value="${esc(
                        String(session.endsAt || "").slice(0, 16)
                      )}">
             </label>

             <button class="btn light" type="submit">
               Save new schedule
             </button>
           </form>`
        : "";

    const attendanceControl =
      status === "LIVE" || status === "COMPLETED"
        ? `<div class="admin-subsection">
             <h3>Attendance · ${roster.length} learners</h3>

             ${roster.map(student => `
               <form class="access-row"
                     data-instructor-attendance="true"
                     data-session-id="${esc(session.id)}"
                     data-student-id="${esc(student.studentId)}">
                 <strong>
                   ${esc(student.studentName)}
                   <small>${esc(student.studentEmail)}</small>
                 </strong>

                 <label class="field">
                   Status
                   <select name="status" required>
                     <option value="" ${student.status ? "" : "selected"}
                             disabled>
                       Not marked
                     </option>
                     <option value="PRESENT"
                       ${student.status === "PRESENT" ? "selected" : ""}>
                       Present
                     </option>
                     <option value="ABSENT"
                       ${student.status === "ABSENT" ? "selected" : ""}>
                       Absent
                     </option>
                   </select>
                 </label>

                 <button class="btn light" type="submit">
                   Save attendance
                 </button>
               </form>
             `).join("") || `
               <p class="empty">
                 No students are assigned to this batch yet.
               </p>
             `}
           </div>`
        : `<p class="muted">
             Attendance can be recorded when the class starts.
           </p>`;

    const teachingTimeControl =
      status === "COMPLETED"
        ? `<form data-teaching-time="${esc(session.id)}"
                 class="access-row admin-subsection">
             <label class="field">
               Minutes taught
               <input name="taughtMinutes" type="number"
                      min="1" max="480" required
                      value="${esc(session.taughtMinutes ?? "")}">
             </label>

             <button class="btn light" type="submit">
               ${session.taughtMinutes
                 ? "Update teaching time"
                 : "Record teaching time"}
             </button>
           </form>`
        : "";

    return `
      <article class="panel pad admin-subsection">
        <div class="row">
          <div>
            <span class="label ${status === "LIVE" ? "green" : ""}">
              ${esc(status)}
            </span>

            <h3>${esc(session.lessonTitle || "Class session")}</h3>

            <p class="muted">
              ${esc(session.courseName || "Course")} ·
              ${esc(session.batchName || "Batch")}
            </p>

            <p>
              <strong>Scheduled:</strong>
              ${esc(sessionDateTime(session))}
              · ${esc(session.timeZone || "Asia/Kolkata")}
            </p>
          </div>

          ${meetingControl}
        </div>

        ${rescheduleControl}
        ${attendanceControl}
        ${teachingTimeControl}
      </article>
    `;
  }

  function section(heading, items) {
    return `
      <section class="admin-subsection">
        <div class="section-head">
          <h2>${esc(heading)}</h2>
          <span class="label">${items.length}</span>
        </div>

        ${items.length
          ? items.map(sessionCard).join("")
          : `<div class="panel pad">
               <p class="empty">No ${esc(heading.toLowerCase())}.</p>
             </div>`}
      </section>
    `;
  }

  return title(
    "Instructor classroom",
    "Your live classes, upcoming schedule, attendance and teaching records."
  ) +
    (instructorLoadError
      ? `<section class="panel pad">
           <p class="empty">
             Some classroom data could not be loaded:
             ${esc(instructorLoadError)}
           </p>
         </section>`
      : "") +
    section("Live classes", live) +
    section("Upcoming classes", upcoming) +
    section("Completed classes", completed) +
    `<div class="section-head">
       <h2>Assigned course content</h2>
       <button class="btn light" data-page="curriculum">
         Open curriculum
       </button>
     </div>` +
    instructorCourseCards();
}

function instructorAssignments() {
  const reviews = instructorPendingSubmissions.map(submission => `
    <article class="problem">
      ${accountAvatar(submission.studentEmail, submission.studentName)}
      <h3>${esc(submission.studentName)} · ${esc(submission.assignmentTitle)}</h3>
      <pre>${esc(submission.answer)}</pre>
      <form data-admin-review="${esc(submission.id)}"><label class="field">Marks awarded (out of ${esc(submission.maxPoints ?? 10)})<input name="awardedPoints" type="number" min="0" max="${esc(submission.maxPoints ?? 10)}" placeholder="Full marks if accepted, otherwise 0"></label>
        <label class="field">
          Reviewer feedback
          <textarea name="feedback" required maxlength="2000"></textarea>
        </label>
        <div class="actions">
          <button class="btn" name="decision" value="ACCEPTED">Accept</button>
          <button class="btn gray" name="decision" value="NEEDS_CHANGES">
            Request changes
          </button>
        </div>
      </form>
    </article>
  `).join("");

  const assignmentCards = instructorAssignmentRows.map(item => `
    <article class="panel pad">
      <div class="row">
        <h2>${esc(item.title || "Assignment")}</h2>
        <span class="label ${item.released ? "green" : "locked"}">
          ${item.released || (instructorAssignmentStatuses[item.id] || []).length ? "Released" : "Not released"}
        </span>
      </div>

      <p>${esc(item.lessonTitle || "Lesson")}</p>
      <p>${esc(item.instructions || "")}</p>

      ${instructorReleaseEditor(item)}
          ${(item.released || (instructorAssignmentStatuses[item.id] || []).length) ? `
  <h3>Student submissions</h3>
  ${(instructorAssignmentStatuses[item.id] || []).length
    ? `<div class="assignment-student-list">
        ${(instructorAssignmentStatuses[item.id] || []).map(student => {
          const label = {
            NOT_SUBMITTED: "Not submitted",
            SUBMITTED: "Submitted · awaiting review",
            ACCEPTED: "Solved · accepted",
            NEEDS_CHANGES: "Needs changes"
          }[student.status] || student.status;

          return `
            <div class="access-row">
              <div>
                ${accountAvatar(student.studentEmail, student.studentName)}
                <strong>${esc(student.studentName)}</strong>
                <small>${esc(student.studentEmail)}</small>
              </div>
              <span class="label ${student.status === "ACCEPTED"
                ? "green"
                : student.status === "NOT_SUBMITTED"
                  ? "locked"
                  : ""}">
                ${esc(label)}
              </span>
            </div>
          `;
        }).join("")}
      </div>`
    : `<p class="empty">No students are enrolled in this course yet.</p>`}
` : ""}
    </article>
  `).join("");

  return title(
    "Assignments",
    "Release assignments prepared by an admin for your assigned courses."
  ) +
    (assignmentCards || `
      <section class="panel pad">
        <p class="empty">
          ${instructorLoadError
            ? `Could not load assignments: ${esc(instructorLoadError)}`
            : "No assignments are available for your assigned courses."}
        </p>
      </section>
    `) +
    `<h2 class="section-heading">Submissions waiting for your review</h2>` +
    (reviews || `
      <p class="empty">
        No submissions are waiting for review in your assigned courses.
      </p>
    `);
}

      function overview() {
        if (isAdmin) return adminHome();
        if (isInstructor) return instructorHome();
        return studentDashboardHome();

        const now = Date.now();
        const next = studentCurriculumLessons()
          .map(lesson => ({ lesson, instant: scheduleInstant(lesson) }))
          .filter(item => item.instant && item.instant.getTime() >= now)
          .sort((a, b) => a.instant - b.instant)[0];

        const nextSession = [...backendClassSessions]
          .filter(session => String(session.status || "").toUpperCase() !== "COMPLETED")
          .map(session => {
            const raw = String(session.startsAt || "");
            const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
            const instant = new Date(hasOffset
              ? raw
              : raw + (session.timeZone === "Asia/Kolkata" ? "+05:30" : "Z"));
            return { session, instant };
          })
          .filter(item => !Number.isNaN(item.instant.getTime()) && item.instant.getTime() >= now)
          .sort((a, b) => a.instant - b.instant)[0];

        const summary = nextSession
          ? (() => {
              const session = nextSession.session;
              const access = backendLessonAccess.find(item =>
                Number(item.lessonId) === Number(session.lessonId)
              ) || {};
              const liveUrl = access.liveAllowed ? safeURL(access.liveLink) : "";
              return `
                <section class="next-class">
                  <div>
                    <span class="kicker">NEXT BATCH CLASS</span>
                    <h2>${esc(session.lessonTitle || "Upcoming class")}</h2>
                    <p>${esc(session.courseName || "Course")} · ${esc(session.batchName || "Batch")} · ${esc(sessionDateTime(session))}</p>
                  </div>
                  <div class="actions">
                    ${liveUrl
                      ? `<a class="btn video-action" href="${esc(liveUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Join live class" title="Join live class">${icon("play")}</a>`
                      : '<span class="label locked">Meeting link not published</span>'}
                    <button class="btn light" data-page="classroom">Classroom</button>
                  </div>
                </section>
              `;
            })()
          : next
          ? (() => {
              const lesson = next.lesson;
              const lessonTitle = lesson.title || lesson.lessonTitle || "Upcoming class";
              const liveUrl = lesson.liveAllowed ? safeURL(lesson.liveLink) : "";
              const localDateTime = String(lesson.scheduledAt).split("T");
              const timeLabel = localDateTime[1]?.slice(0, 5) || "Time pending";
              return `
                <section class="next-class">
                  <div>
                    <span class="kicker">NEXT LIVE CLASS</span>
                    <h2>${esc(lessonTitle)}</h2>
                    <p>${esc(pretty(localDateTime[0]))} · ${esc(timeLabel)} ${esc(lesson.timeZone || "")}</p>
                  </div>
                  <div class="actions">
                    ${liveUrl
                      ? `<a class="btn video-action" href="${esc(liveUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Join live class" title="Join live class">${icon("play")}</a>`
                      : '<span class="label locked">Meeting link not published</span>'}
                    <button class="btn light" data-page="classroom">Classroom</button>
                  </div>
                </section>
              `;
            })()
          : `
            <section class="next-class">
              <div>
                <span class="kicker">YOUR CLASSROOM</span>
                <h2>No upcoming class published</h2>
                <p>Your next class will appear here after the academy publishes its schedule.</p>
              </div>
              <button class="btn" data-page="curriculum">View schedule</button>
            </section>
          `;

        const pendingAssignments = (backendAssignments || []).filter(assignment => {
          if (!assignment.released) return false;
          const submission = backendSubmissions.find(item =>
            Number(item.assignmentId) === Number(assignment.id)
          );
          return String(submission?.status || "").toUpperCase() !== "ACCEPTED";
        });

        return `
          <div class="workspace-title">
            <div>
              <h1>Home</h1>
              <p>Your enrolled courses and academy schedule</p>
            </div>
            <span class="muted">${esc(pretty(day()))}</span>
          </div>
          ${summary}
          <section class="welcome-small">
            <div>
              <strong>Welcome back, ${esc(tokenClaims.name || tokenClaims.sub || "Student")}.</strong>
              <p>Continue your practice and get help when you need it.</p>
            </div>
            <button class="btn light" data-page="curriculum">Courses &amp; curriculum</button>
          </section>
          ${progressCards()}
          ${homeUpdates()}
          <div class="overview-bottom">
            <section>
              <div class="section-head">
                <h2>Assignments to finish</h2>
                <button class="btn light" data-page="assignments">View all</button>
              </div>
              ${pendingAssignments.length
                ? backendAssignmentRows(pendingAssignments)
                : '<p class="empty">You are up to date with your released assignments.</p>'}
            </section>
            <aside class="panel quick-support">
              <h2>Learning support</h2>
              <h3>Teaching assistant support</h3>
              <p>Share your lesson and attempted solution when asking for help.</p>
              <h3>Mentor guidance</h3>
              <p>Contact the academy to confirm the mentor sessions included with your enrollment.</p>
              <button class="btn light" data-page="support">Get support</button>
            </aside>
          </div>
        `;
      }

      function calendar() {
        return `
          <aside class="panel">
            <div class="panel-heading">
              <span>Lessons</span>${icon("calendar")}
            </div>

            <div class="calendar-list">
              ${lessons().map(lesson => {
                const month = new Date(
                  lesson.date + "T12:00:00+05:30"
                ).toLocaleString("en-IN", {
                  month: "short",
                  timeZone: "Asia/Kolkata"
                });

                const active = selectedLesson()?.id === lesson.id;

                return `
                  <button class="calendar-item ${active ? "selected" : ""}"
                          data-lesson="${esc(lesson.id)}"
                          aria-pressed="${active}">
                    <span class="calendar-date">
                      <strong>${esc(lesson.date.slice(8, 10))}</strong>
                      ${esc(month)}
                    </span>
                    <span class="calendar-name">${esc(lesson.title)}</span>
                    <span class="calendar-status ${lesson.ended ? "completed" : ""}">
                      ${icon(lesson.ended ? "check" : "calendar")}
                    </span>
                  </button>
                `;
              }).join("")}
            </div>

            <div class="pad">
              <small>Times shown in IST. Select a class to view its lesson and assignments.</small>
            </div>
          </aside>
        `;
      }

      function classroom() {
        const lesson = selectedLesson();

        if (!lesson) {
          return '<div class="empty">No lessons published for this batch.</div>';
        }

        const accepted = lesson.problems.filter(problem =>
          db.submissions[profile + ":" + problem.id]?.status === "accepted"
        ).length;

        let content;

        if (tab === "assignment") {
          content = `<div class="pad">${assignmentRows([lesson])}</div>`;
        } else if (tab === "practice") {
          content = `
            <div class="pad">
              <h2>Additional practice</h2>
              ${lesson.released
                ? `<p>${esc(lesson.extra)}</p>
                   <div class="info">
                     Optional practice does not change mandatory problem completion.
                   </div>`
                : '<div class="empty">Available after assignment release.</div>'}
            </div>
          `;
        } else if (tab === "feedback") {
          content = `
            <div class="pad">
              <h2>How was this class?</h2>
              <form id="feedback-form">
                <label class="field">
                  Tell us what helped and where you need support
                  <textarea name="feedback" maxlength="2000" required>${esc(
                    db.feedback[profile + ":" + lesson.id] || ""
                  )}</textarea>
                </label>
                <button class="btn" type="submit">Save feedback</button>
              </form>
            </div>
          `;
        } else {
          content = `
            <div class="pad">
              <h2>Revision notes</h2>
              <p>${esc(lesson.notes)}</p>
            </div>
          `;
        }

        return `
          <section class="panel">
            <div class="lesson-content">
              <div class="row">
                <span class="label ${lesson.ended ? "green" : ""}">
                  ${lesson.ended ? "Live ended" : "Scheduled class"}
                </span>
                <small>Mandatory session</small>
              </div>

              <h2>${esc(lesson.title)}</h2>
              <p class="muted">
                ${esc(pretty(lesson.date))} · ${esc(lesson.time)} IST
              </p>

              <div class="recording-placeholder">
                ${icon("play")}
                <p>${lesson.ended ? "Session recording" : "Your live classroom"}</p>
               ${(() => {
  const resource = lesson.ended ? "recording" : "live";
  const label = lesson.ended ? "Recording" : "Live class";

  if (!canAccessResource(profile, lesson.id, resource)) {
    return `<span class="label locked">${icon("lock")} ${label} access not granted</span>`;
  }

  return link(
    lesson.ended ? lesson.recording : lesson.live,
    lesson.ended ? "Watch recording" : "Join live class"
  );
})()}
              </div>

              <p class="muted" style="font-size:11px;margin:15px 0 0">
                ${lesson.ended
                  ? "Recordings open through the published link. Revisit the explanation, then practise the assignment."
                  : "The recording link will be added after processing."}
              </p>
            </div>

            <div class="class-tabs" role="group" aria-label="Lesson sections">
              ${[
                ["notes", "Notes"],
                ["assignment", "Assignments"],
                ["practice", "Additional practice"],
                ["feedback", "Feedback"]
              ].map(([id, name]) => `
                <button data-tab="${id}"
                        class="${tab === id ? "active" : ""}"
                        aria-pressed="${tab === id}">
                  ${name}
                </button>
              `).join("")}
            </div>

            ${content}

            <div class="lesson-summary">
              <div>
                <small>Class attendance</small>
                <strong>
                  ${lesson.ended
                    ? db.attendance[profile + ":" + lesson.id] ? "Present" : "Not marked"
                    : "Upcoming"}
                </strong>
              </div>
              <div>
                <small>Assignment</small>
                <strong class="${lesson.released ? "" : "locked-text"}">
                  ${lesson.released ? accepted + " / " + lesson.problems.length : "Locked"}
                </strong>
              </div>
              <div>
                <small>Additional practice</small>
                <strong class="${lesson.released ? "" : "locked-text"}">
                  ${lesson.released ? "Available" : "Locked"}
                </strong>
              </div>
            </div>
          </section>
        `;
      }

function studentClassSessionCards() {
  const sessions = [...backendClassSessions].sort((a, b) =>
    String(a.startsAt || "").localeCompare(String(b.startsAt || ""))
  );
  if (!sessions.length) {
    return '<section class="panel pad"><h2>Class schedule</h2>' +
      '<p class="empty">No sessions are scheduled for your enrolled batches yet.</p></section>';
  }

  return '<section class="panel pad home-updates"><div class="row"><h2>Class schedule</h2>' +
    '<span class="label">' + sessions.length + ' sessions</span></div>' +
    '<div class="admin-session-grid">' +
    sessions.map(session => {
      const access = backendLessonAccess.find(item =>
        Number(item.lessonId) === Number(session.lessonId)
      ) || {};
      const liveUrl = access.liveAllowed ? safeURL(access.liveLink) : "";
      const recordingUrl = access.recordingAllowed ? safeURL(access.recordingLink) : "";
      return '<article class="admin-session-card"><div class="row"><span class="label ' +
        (session.status === "LIVE" ? "green" : session.status === "UPCOMING" ? "orange" : "") +
        '">' + esc(session.status || "SCHEDULED") + '</span><span class="label">' +
        esc(session.courseName || "Course") + '</span></div><h3>' +
        esc(session.lessonTitle || "Class session") + '</h3><p>' +
        esc(session.batchName || "Batch") + ' · ' + esc(sessionDateTime(session)) +
        ' · ' + esc(session.timeZone || "Asia/Kolkata") + '</p><p>Instructor: ' +
        esc(session.instructorEmail || "Not assigned") + '</p><div class="actions">' +
        (liveUrl
          ? '<a class="btn light" href="' + esc(liveUrl) + '" target="_blank" rel="noopener noreferrer">Join live class</a>'
          : '<span class="label locked">Live link unavailable</span>') +
        (recordingUrl
          ? '<a class="btn light" href="' + esc(recordingUrl) + '" target="_blank" rel="noopener noreferrer">Watch recording</a>'
          : "") +
        '</div></article>';
    }).join("") +
    '</div></section>';
}

function classroomPage() {
  if (isAdmin) return adminClassroom();
  if (isInstructor) return instructorClassroom();
  return studentClassroomView();

  const cards = backendLessonAccess.map(lesson => {
    const liveUrl = lesson.liveAllowed ? safeURL(lesson.liveLink) : "";
    const recordingUrl = lesson.recordingAllowed
      ? safeURL(lesson.recordingLink)
      : "";

    const liveControl = !lesson.liveAllowed
      ? `<span class="label locked">${icon("lock")} Live access locked</span>`
      : liveUrl
        ? `<a class="btn light" href="${esc(liveUrl)}"
             target="_blank" rel="noopener noreferrer">Join live class</a>`
        : '<span class="label">Live access allowed · link not published</span>';

    const recordingControl = !lesson.recordingAllowed
      ? `<span class="label locked">${icon("lock")} Recording access locked</span>`
      : recordingUrl
        ? `<a class="btn light" href="${esc(recordingUrl)}"
             target="_blank" rel="noopener noreferrer">Watch recording</a>`
        : '<span class="label">Recording access allowed · link not published</span>';

    return `
      <article class="panel pad">
        <div class="row">
          <h2>${esc(lesson.lessonTitle || lesson.title || "Lesson")}</h2>
          <span class="label">${esc(lessonScheduleText(lesson))}</span>
        </div>
        <div class="actions">
          ${liveControl}
          ${recordingControl}
        </div>
        <form class="lesson-feedback-form" data-lesson-feedback="${esc(lesson.lessonId)}">
          <label class="field">
            Class feedback
            <textarea name="feedback" maxlength="2000" required
              placeholder="Tell us what helped and where you need support">${esc(
                backendLessonFeedback.find(item => Number(item.lessonId) === Number(lesson.lessonId))?.feedback || ""
              )}</textarea>
          </label>
          <button class="btn light" type="submit">Save class feedback</button>
        </form>
      </article>
    `;
  }).join("");

  return title(
    "Classroom",
    "Your batch sessions and lesson links appear here."
  ) + studentClassSessionCards() +
    '<h2 class="section-heading">Lesson resources</h2>' +
    (cards || '<section class="panel pad"><p class="empty">No lesson access has been assigned yet.</p></section>');
}

      function lessonStatus(lesson) {
        if (lesson.ended) {
          return '<span class="schedule-status completed">Completed</span>';
        }
        if (lesson.date === day()) {
          return '<span class="schedule-status today">Today</span>';
        }
        if (lesson.date < day()) {
          return '<span class="schedule-status pending">Awaiting update</span>';
        }
        return '<span class="schedule-status upcoming">Upcoming</span>';
      }

      function dateTile(lesson) {
        const month = new Intl.DateTimeFormat("en-IN", {
          month: "short",
          timeZone: "Asia/Kolkata"
        }).format(new Date(lesson.date + "T12:00:00+05:30"));

        return `
          <div class="schedule-date">
            <span>${esc(month)}</span>
            <strong>${esc(lesson.date.slice(8, 10))}</strong>
          </div>
        `;
      }

      function curriculum() {
        if (!staff()) return studentCurriculumPage();
        if (isAdmin) return adminCurriculumWorkspace();
        const courses = isAdmin
          ? (adminCourses || []).map(course => ({
              id: course.id,
              courseName: course.name,
              courseCode: course.code,
              modules: (adminModules || [])
                .filter(module => Number(module.courseId) === Number(course.id))
                .sort((a, b) => Number(a.moduleOrder || 0) - Number(b.moduleOrder || 0))
                .map(module => ({
                  moduleName: module.name,
                  moduleOrder: module.moduleOrder,
                  lessons: (adminLessons || [])
                    .filter(lesson => Number(lesson.courseModuleId) === Number(module.id))
                    .sort((a, b) => Number(a.lessonOrder || 0) - Number(b.lessonOrder || 0))
                }))
            }))
          : isInstructor
            ? (instructorModules || []).length
              ? [{
                  courseName: "Your assigned modules",
                  courseCode: "",
                  modules: (instructorModules || []).map(module => ({
                    moduleName: module.name,
                    moduleOrder: module.moduleOrder,
                    lessons: (instructorLessons || [])
                      .filter(lesson => Number(lesson.courseModuleId) === Number(module.id))
                      .sort((a, b) => Number(a.lessonOrder || 0) - Number(b.lessonOrder || 0))
                  }))
                }]
              : []
          : (Array.isArray(backendCurriculum) ? backendCurriculum : []);

        const visibleCourses = isAdmin && adminCurriculumCourseId
          ? courses.filter(course => String(course.id) === String(adminCurriculumCourseId))
          : courses;
        const modules = visibleCourses.flatMap(course => course.modules || []);
        const lessonCount = modules.reduce((total, module) =>
          total + (module.lessons || []).length, 0);
        const permittedResources = modules.flatMap(module => module.lessons || [])
          .reduce((total, lesson) => total + Number(lesson.liveAllowed === true) + Number(lesson.recordingAllowed === true), 0);
        const headingLabel = isAdmin ? "ACADEMY CURRICULUM" : isInstructor ? "ASSIGNED CURRICULUM" : "YOUR LEARNING PLAN";
        const helperText = isAdmin
          ? "Courses, modules and lessons currently stored in the academy."
          : isInstructor
            ? "Only modules granted to your instructor account are shown here."
          : "Your enrolled course structure and permitted lesson resources.";

        return `
          <div class="curriculum-heading">
            <div>
              <span class="curriculum-kicker">${headingLabel}</span>
              <h1>Courses &amp; curriculum</h1>
              <p>${helperText}</p>
            </div>
            <span class="curriculum-batch">${isAdmin ? "Administrator" : isInstructor ? "Instructor" : "Enrolled courses"}</span>
          </div>

          ${instructorLoadError ? `<section class="panel pad"><p class="empty">Could not load assigned courses: ${esc(instructorLoadError)}</p></section>` : ""}
          ${backendCurriculumError && !staff() ? `
            <section class="panel pad"><p class="empty">Could not load your curriculum: ${esc(backendCurriculumError)}</p></section>
          ` : ""}

          ${isAdmin ? `<label class="field admin-course-filter">Show course
            <select id="admin-curriculum-course"><option value="">All courses</option>
              ${adminOptions(activeCurriculumCourses(), "id", course => course.name, adminCurriculumCourseId)}
            </select></label>` : ""}
          <section class="curriculum-summary" aria-label="Curriculum summary">
            <div><strong>${visibleCourses.length}</strong><span>Courses</span></div>
            <div><strong>${modules.length}</strong><span>Learning modules</span></div>
            <div><strong>${lessonCount}</strong><span>Lessons</span></div>
              <div><strong>${isAdmin || isInstructor ? "—" : permittedResources}</strong><span>${isAdmin ? "Managed by academy" : isInstructor ? "Assigned by academy" : "Permitted resources"}</span></div>
          </section>

          <section>
            <div class="curriculum-section-title">
              <h2>Complete learning sequence</h2>
              <span>${isAdmin ? "Current academy structure" : isInstructor ? "Your assigned modules" : "Your enrolled courses"}</span>
            </div>

            ${visibleCourses.map((course, courseIndex) => {
              const courseModules = course.modules || [];
              const courseLessons = courseModules.reduce((total, module) => total + (module.lessons || []).length, 0);
              return `
                <section class="panel pad" style="margin-bottom:16px">
                  <div class="curriculum-section-title">
                    <h2>${esc(course.courseName || course.name || "Course")}</h2>
                    <span>${esc(course.courseCode || "")} · ${courseModules.length} modules · ${courseLessons} lessons</span>
                  </div>
                  ${courseModules.map((module, moduleIndex) => {
                    const moduleLessons = module.lessons || [];
                    return `
                      <details class="curriculum-module" open>
                        <summary>
                          <span class="module-number">${String(module.moduleOrder || moduleIndex + 1).padStart(2, "0")}</span>
                          <span class="module-description">
                            <strong>${esc(module.moduleName || module.name || "Module")}</strong>
                            <small>${moduleLessons.length} lessons</small>
                          </span>
                          <span class="module-chevron">${icon("down")}</span>
                        </summary>
                        ${moduleLessons.map((lesson, lessonIndex) => {
                          const liveAllowed = isAdmin || isInstructor || lesson.liveAllowed === true;
                          const recordingAllowed = isAdmin || isInstructor
                            ? Boolean(lesson.recordingLink)
                            : lesson.recordingAllowed === true;
                          const liveLink = liveAllowed ? safeURL(lesson.liveLink) : "";
                          const recordingLink = recordingAllowed ? safeURL(lesson.recordingLink) : "";
                          const scheduleText = lessonScheduleText(lesson);
                          return `
                            <article class="curriculum-lesson">
                              <div class="module-number">${String(lesson.lessonOrder || lessonIndex + 1).padStart(2, "0")}</div>
                              <div class="curriculum-lesson-info">
                                <strong>${esc(lesson.title || lesson.lessonTitle || "Lesson")}</strong>
                                <div class="lesson-resource-labels">
                                  <span>${liveAllowed ? liveLink ? "Live class available" : "Live link not published" : "Live class locked"}</span>
                                  <span>${recordingAllowed ? recordingLink ? "Recording available" : "Recording not published" : "Recording locked"}</span>
                                  <span>${esc(scheduleText)}</span>
                                </div>
                              </div>
                              <div class="curriculum-lesson-actions">
                                ${liveLink ? `<a class="btn light video-action" href="${esc(liveLink)}" target="_blank" rel="noopener noreferrer" aria-label="Join live class for ${esc(lesson.title || 'lesson')}" title="Join live class">${icon("play")}</a>` : ""}
                                ${recordingLink ? `<a class="btn light video-action" href="${esc(recordingLink)}" target="_blank" rel="noopener noreferrer" aria-label="Watch recording for ${esc(lesson.title || 'lesson')}" title="Watch recording">${icon("play")}</a>` : ""}
                              </div>
                            </article>
                          `;
                        }).join("") || '<p class="empty">No lessons have been added to this module.</p>'}
                      </details>
                    `;
                  }).join("") || '<p class="empty">No modules have been added to this course.</p>'}
                </section>
              `;
            }).join("") || `
              <p class="empty">${isInstructor
                ? "No courses are assigned to your instructor account yet. Ask an administrator to assign a course."
                : staff()
                ? "No courses are available yet. Create a course, then add its modules and lessons."
                : "Your curriculum will appear here when you are enrolled in a course and its modules and lessons are available."}</p>
            `}
          </section>
        `;
      }

      function assignments() {
        if (isAdmin) return adminAssignmentsPage();
        if (isInstructor) return instructorAssignments();
        return studentAssignmentPage();
        const heading = title(
          "Assignments",
          "View released assignments, submit your work and check feedback."
        );
        if (staff() || !backendProgress) {
          return heading + assignmentRows(lessons());
        }
        return heading + backendAssignmentRows();
      }

      function progress() {
        if (isAdmin) return adminPerformance();
        if (isInstructor) {
          return title("Instructor performance", "Student progress is limited to your assigned courses.") +
            `<div class="admin-session-grid">${instructorProgressRows.map(row => `
              <article class="admin-session-card">
                <div class="row"><span class="label">${esc(row.courseName)}</span><span class="label">${esc(row.batchName || "No batch")}</span></div>
                <h3>${esc(row.studentName)}</h3><p>${esc(row.studentEmail)}</p>
                <p><strong>Attendance:</strong> ${esc(row.presentLessons)} / ${esc(row.totalLessons)} (${esc(row.attendancePercent)}%)</p>
                <p><strong>Assignments:</strong> ${esc(row.acceptedAssignments)} accepted · ${esc(row.pendingAssignments)} pending (${esc(row.assignmentCompletionPercent)}%)</p>
                <p><strong>Streaks:</strong> ${esc(row.attendanceStreak)} attendance · ${esc(row.problemStreak)} coding days</p>
              </article>
            `).join("") || `<p class="empty">${instructorLoadError ? `Could not load student progress: ${esc(instructorLoadError)}` : "No student progress is available for your assigned courses yet."}</p>`}</div>`;
        }

        return studentPerformancePage();
        return title(
          "Your learning performance",
          "Consistency matters. Use these numbers to plan your next step."
        ) + progressCards() + `
          <section class="panel pad">
            <h2>How your progress is calculated</h2>
            <p>
              <strong>Attendance:</strong>
              classes marked present divided by completed classes in this sample batch.
              Opening a meeting link does not mark you present.
            </p>
            <p>
              <strong>Assignment completion:</strong>
              accepted mandatory problems divided by released mandatory problems.
            </p>
            <p>
              <strong>Pending assignments:</strong>
              released class assignments with at least one problem not yet accepted.
              Attempts under review are included.
            </p>
            <p>
              <strong>Attendance streak:</strong>
              consecutive completed classes attended. Non-class days do not break it.
            </p>
            <p>
              <strong>Problem streak:</strong>
              consecutive IST submission dates for accepted attempts.
              Accepted attempts are credited to their submission day.
            </p>
            <small>
              Production calculations will also account for enrolment dates,
              cancelled sessions and attendance verification.
            </small>
          </section>
        `;
      }
function supportSessionCards(items, instructorView = false) {
  if (!items.length) {
    return '<p class="empty">' + (instructorView
      ? "No TA or mentor sessions are assigned to you."
      : "You have not booked a TA or mentor session yet.") + '</p>';
  }

  return items.map(item =>
    '<article class="panel pad admin-subsection">' +
      '<div class="row"><span class="label">' + esc(item.sessionType) +
      '</span><span class="schedule-status ' +
      (item.completionStatus === "COMPLETED" ? "completed" : "pending") + '">' +
      esc(item.completionStatus || "NOT_YET_COMPLETED") + '</span></div>' +
      (instructorView ? '<p><strong>Student:</strong> ' + esc(item.studentName) +
        ' · ' + esc(item.studentEmail) + '</p>' : "") +
      '<p><strong>Course / batch:</strong> ' + esc(item.courseName) + ' · ' +
        esc(item.batchName || "Batch not assigned") + '</p>' +
      '<p><strong>Scheduled:</strong> ' + esc(item.scheduledAt) + ' · ' +
        esc(item.timeZone || "Asia/Kolkata") + ' · ' +
        esc(item.durationMinutes) + ' minutes</p>' +
      '<p><strong>Assignment:</strong> ' +
        esc(item.assignmentStatus || "PENDING") + '</p>' +
      (item.assignedInstructorEmail
        ? '<p><strong>Assigned instructor:</strong> ' +
          esc(item.assignedInstructorEmail) + '</p>'
        : '<p class="muted">Instructor not assigned yet.</p>') +
      (item.notes ? '<p>' + esc(item.notes) + '</p>' : "") +
    '</article>'
  ).join("");
}

function support() {
  if (isAdmin) return adminSupportSessionsPage();

  if (isInstructor) {
    return title(
      "Assigned TA and mentor sessions",
      "View support sessions assigned to you."
    ) + supportSessionCards(instructorSupportSessions, true);
  }

  if (staff()) {
    const supportCards = backendSupport.map(request =>
      '<article class="panel pad"><div class="row"><h2>' +
      esc(request.subject) + '</h2><span class="label">' +
      esc(request.status) + '</span></div><p><strong>' +
      esc(request.studentName) + '</strong></p><p>' +
      esc(request.message) + '</p>' +
      (request.response
        ? '<div class="feedback"><strong>Previous reply</strong><br>' +
          esc(request.response) + '</div>'
        : "") +
      '<form data-support-reply="' + esc(request.id) +
      '"><label class="field">Reply<textarea name="response" required maxlength="10000">' +
      esc(request.response || "") + '</textarea></label>' +
      '<button class="btn" type="submit">Save reply</button></form></article>'
    ).join("");

    return title("Support inbox", "Read and reply to student requests.") +
      (supportCards || '<p class="empty">No support requests yet.</p>');
  }

  const enrollments = Array.isArray(backendEnrollments) ? backendEnrollments : [];
  const courseOptions = enrollments.map(enrollment =>
    '<option value="' + esc(enrollment.courseId) + '">' +
    esc(enrollment.courseName || "Enrolled course") + '</option>'
  ).join("");

  const bookingForm = enrollments.length
    ? '<form id="student-support-session-form">' +
      '<label class="field">Course<select name="courseId" required>' +
      courseOptions + '</select></label>' +
      '<label class="field">Session type<select name="sessionType" required>' +
      '<option value="TA">Teaching assistant</option>' +
      '<option value="MENTOR">Mentor</option></select></label>' +
      '<div class="form-grid">' +
      '<label class="field">Date and time<input name="scheduledAt" type="datetime-local" required></label>' +
      '<label class="field">Time zone<input name="timeZone" value="Asia/Kolkata" maxlength="80" required></label>' +
      '<label class="field">Duration in minutes<input name="durationMinutes" type="number" min="15" max="240" value="30" required></label>' +
      '<label class="field">Notes<input name="notes" maxlength="2000" placeholder="What would you like help with?"></label>' +
      '</div><button class="btn" type="submit">Book session</button></form>'
    : '<p class="empty">You need an active course enrollment before booking a session.</p>';

  const requestCards = backendSupport.map(request =>
    '<article class="panel pad"><div class="row"><h3>' +
      esc(request.subject) + '</h3><span class="label">' +
      esc(request.status) + '</span></div><p>' + esc(request.message) + '</p>' +
      (request.response
        ? '<div class="feedback"><strong>Reply</strong><br>' +
          esc(request.response) + '</div>'
        : '<p class="muted">Waiting for a reply.</p>') +
    '</article>'
  ).join("");

  return title(
    "Guidance and support",
    "Book a TA or mentor session for an enrolled course, or send a support request."
  ) +
    '<section class="panel pad"><h2>Book a TA or mentor session</h2>' +
    bookingForm + '</section>' +
    '<h2 class="section-heading">Your TA and mentor bookings</h2>' +
    supportSessionCards(backendStudentSupportSessions) +
    '<section class="panel pad" style="margin-top:20px"><h2>Send a support request</h2>' +
    '<form id="backend-support-form">' +
    '<label class="field">Subject<input name="subject" required maxlength="150"></label>' +
    '<label class="field">Message<textarea name="message" required maxlength="10000"></textarea></label>' +
    '<button class="btn" type="submit">Send request</button></form></section>' +
    '<h2 class="section-heading">Your requests</h2>' +
    (requestCards || '<p class="empty">You have not sent a support request.</p>');
}

function studentProfileField(key, label, type = "text", hint = "") {
  const value = key === "email"
    ? (studentProfile?.email || tokenClaims.sub || "")
    : key === "fullName"
      ? (studentProfile?.fullName || tokenClaims.name || "")
      : (studentProfile?.[key] ?? "");
  const editing = studentProfileEditingField === key;
  const inputMode = type === "number"
    ? `step="${key === "experienceYears" ? "0.1" : "0.01"}" min="0"`
    : "";
  const displayValue = value === ""
    ? '<span class="profile-empty-value">Add your ' + esc(label.toLowerCase()) + '</span>'
    : type === "number" && (key === "currentCtc" || key === "expectedCtc")
      ? '<strong>₹' + esc(value) + ' LPA</strong>'
      : type === "number" && key === "experienceYears"
        ? '<strong>' + esc(value) + ' years</strong>'
        : '<strong>' + esc(value) + '</strong>';

  return `<article class="student-profile-card ${editing ? "editing" : ""}">
    ${editing
      ? `<form data-student-profile-field="${esc(key)}"><label class="field">${esc(label)}<input name="${esc(key)}" type="${esc(type)}" value="${esc(value)}" maxlength="${type === "url" ? "500" : "150"}" ${inputMode} ${key === "fullName" ? "required" : ""} placeholder="${esc(hint || "Enter " + label.toLowerCase())}"></label><div class="student-profile-card-actions"><button class="btn" type="submit">Save</button><button class="btn gray" type="button" data-profile-cancel>Cancel</button></div></form>`
      : `<div><small>${esc(label)}</small><div class="student-profile-value">${displayValue}</div></div>${key === "email" ? '<span class="profile-readonly">Sign-in email</span>' : `<button class="student-profile-edit" type="button" data-profile-edit="${esc(key)}" aria-label="Edit ${esc(label)}">Edit</button>`}`}
  </article>`;
}

function studentAddressCard() {
  const editing = studentProfileEditingField === "address";
  const addressFields = [
    ["addressLine1", "Street address"],
    ["addressLine2", "Apartment, area or landmark"],
    ["city", "City"],
    ["state", "State"],
    ["postalCode", "Postal code"],
    ["country", "Country"]
  ];
  const hasAddress = addressFields.some(([key]) => studentProfile?.[key]);
  return `<article class="student-profile-card student-profile-address ${editing ? "editing" : ""}">
    ${editing
      ? `<form data-student-profile-field="address"><div class="student-profile-address-fields">${addressFields.map(([key, label]) => `<label class="field">${label}<input name="${key}" value="${esc(studentProfile?.[key] || "")}" maxlength="${key.startsWith("addressLine") ? "255" : key === "postalCode" ? "20" : "100"}"></label>`).join("")}</div><div class="student-profile-card-actions"><button class="btn" type="submit">Save address</button><button class="btn gray" type="button" data-profile-cancel>Cancel</button></div></form>`
      : `<div><small>Address</small><div class="student-profile-address-value">${hasAddress ? addressFields.map(([key]) => studentProfile?.[key]).filter(Boolean).map(esc).join(", ") : '<span class="profile-empty-value">Add your street, area, city, state and postal code</span>'}</div></div><button class="student-profile-edit" type="button" data-profile-edit="address" aria-label="Edit address">Edit</button>`}
  </article>`;
}

function studentProfilePage() {
  const fullName = studentProfile?.fullName || tokenClaims.name || "Student";
  const initials = fullName.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  return `<div class="student-profile-heading"><div><span class="curriculum-kicker">YOUR ACCOUNT</span><h1>Personal details</h1><p>Keep your learner profile current. Select Edit on a card to update that detail.</p></div>${accountAvatar(studentProfile?.email || tokenClaims.sub, fullName, true)}</div>
    ${photoUploadForm()}
    ${studentProfileError ? `<p class="empty">Could not load your saved profile: ${esc(studentProfileError)}</p>` : ""}
    <section class="student-profile-section"><div class="student-profile-section-heading"><h2>Personal and education</h2><p>Identity and academic background</p></div><div class="student-profile-grid">
      ${studentProfileField("fullName", "Name", "text")}
      ${studentProfileField("designation", "Designation", "text")}
      ${studentProfileField("experienceYears", "Experience (years)", "number", "e.g. 2.5")}
      ${studentProfileField("education", "Education", "text", "Degree, college or qualification")}
      ${studentProfileField("fatherName", "Father’s name", "text")}
    </div></section>
    <section class="student-profile-section"><div class="student-profile-section-heading"><h2>Work and compensation</h2><p>Current employment and career preferences · CTC values are in LPA</p></div><div class="student-profile-grid">
      ${studentProfileField("currentWorkingCompany", "Current working company", "text")}
      ${studentProfileField("expectedCtc", "Expected CTC (LPA)", "number", "e.g. 8.5")}
      ${studentProfileField("currentCtc", "Current CTC (LPA)", "number", "e.g. 5.0")}
    </div></section>
    <section class="student-profile-section"><div class="student-profile-section-heading"><h2>Contact and online profiles</h2><p>Ways to reach you and view your work</p></div><div class="student-profile-grid">
      ${studentProfileField("linkedInProfile", "LinkedIn profile", "url", "https://www.linkedin.com/in/your-profile")}
      ${studentProfileField("githubProfile", "GitHub profile", "url", "https://github.com/your-username")}
      ${studentProfileField("phoneNumber", "Phone number", "tel")}
      ${studentProfileField("email", "Email", "email")}
      ${studentProfileField("alternateNumber", "Alternate number", "tel")}
    </div></section>
    <section class="student-profile-section"><div class="student-profile-section-heading"><h2>Address</h2><p>Street, area and location details</p></div>${studentAddressCard()}</section>
    <p class="student-profile-security-note">Your email is the sign-in address and cannot be changed here. Your profile is visible only to your signed-in account through the student profile API.</p>`;
}

function account() {
if (isInstructor) {
  const profile = instructorProfile || {};

  return title("My profile", "Your instructor details and assigned courses.") + `
    <section class="panel pad">
      ${accountAvatar(profile.email || tokenClaims.sub, profile.fullName || "Instructor", true)}
      ${photoUploadForm()}
      <h2>Instructor details</h2>

      <form data-instructor-profile>
        <label class="field">
          Full name
          <input name="fullName" maxlength="120"
                 value="${esc(profile.fullName || "")}">
        </label>

        <label class="field">
          Email — sign-in address
          <input value="${esc(profile.email || tokenClaims.sub)}" disabled>
        </label>

        <label class="field">
          Phone number
          <input name="phoneNumber" type="tel" maxlength="30"
                 value="${esc(profile.phoneNumber || "")}">
        </label>

        <label class="field">
          Qualification
          <input name="qualification" maxlength="160"
                 value="${esc(profile.qualification || "")}">
        </label>

        <label class="field">
          Specialization
          <input name="specialization" maxlength="160"
                 value="${esc(profile.specialization || "")}">
        </label>

        <label class="field">
          Years of experience
          <input name="experienceYears" type="number" min="0" max="80"
                 value="${esc(profile.experienceYears ?? "")}">
        </label>

        <label class="field">
          About me
          <textarea name="bio" maxlength="1000">${esc(profile.bio || "")}</textarea>
        </label>

        <button class="btn" type="submit">Save profile</button>
      </form>
    </section>

    <section class="panel pad">
      <h2>Assigned courses</h2>
      ${instructorCourses.length
        ? `<ul>${instructorCourses.map(course =>
            `<li>${esc(course.courseName || "Course")}</li>`
          ).join("")}</ul>`
        : `<p>No courses assigned yet.</p>`}
    </section>
  `;
}
  if (!staff()) return studentProfilePage();
  const summary = adminDashboardSummary || {};
  return title("Administrator profile", "Your account and academy operations.") + `
    <section class="panel pad admin-profile-card">
      ${accountAvatar(tokenClaims.sub, signedInAccount?.fullName || "Administrator", true)}
      <div><span class="label green">Administrator</span>
        <h2>${esc(signedInAccount?.fullName || "Codrax Academy administrator")}</h2>
        <p><strong>Sign-in email:</strong> ${esc(tokenClaims.sub)}</p>
        <p><strong>Phone:</strong> ${esc(signedInAccount?.phoneNumber || "Not set")}</p>
        <p><strong>Qualification:</strong> ${esc(signedInAccount?.qualification || "Not set")}</p>
        <p><strong>Specialization:</strong> ${esc(signedInAccount?.specialization || "Not set")}</p>
        <p><strong>Experience:</strong> ${esc(signedInAccount?.experienceYears ?? "Not set")}</p>
        <p>${esc(signedInAccount?.bio || "")}</p>
      </div>
    </section>
    <section class="panel pad">${photoUploadForm()}
      <h2>Edit administrator details</h2>
      <form data-admin-profile>
        <label class="field">Full name<input name="fullName" maxlength="120" value="${esc(signedInAccount?.fullName || "")}"></label>
        <label class="field">Phone<input name="phoneNumber" type="tel" maxlength="30" value="${esc(signedInAccount?.phoneNumber || "")}"></label>
        <label class="field">Qualification<input name="qualification" maxlength="160" value="${esc(signedInAccount?.qualification || "")}"></label>
        <label class="field">Specialization<input name="specialization" maxlength="160" value="${esc(signedInAccount?.specialization || "")}"></label>
        <label class="field">Years of experience<input name="experienceYears" type="number" min="0" max="80" value="${esc(signedInAccount?.experienceYears ?? "")}"></label>
        <label class="field">About<textarea name="bio" maxlength="1000">${esc(signedInAccount?.bio || "")}</textarea></label>
        <button class="btn" type="submit">Save details</button>
      </form>
    </section>
    <section class="admin-metric-grid">
      <article class="admin-metric"><span>Students</span><strong>${adminMetric(summary.totalStudents)}</strong></article>
      <article class="admin-metric"><span>Courses</span><strong>${adminMetric(summary.totalCourses)}</strong></article>
      <article class="admin-metric"><span>Enrollments</span><strong>${adminMetric(summary.totalEnrollments)}</strong></article>
      <article class="admin-metric"><span>Modules</span><strong>${adminModules.length}</strong></article>
    </section>
    <section class="panel pad"><h2>Manage the academy</h2>
      <div class="actions">
        <button class="btn" data-page="adminStudents">Students</button>
        <button class="btn light" data-page="adminInstructors">Instructors</button>
        <button class="btn light" data-page="adminBatches">Batches</button>
        <button class="btn light" data-page="curriculum">Curriculum</button>
      </div>
    </section>
  `;

}

function adminMetric(value) {
  if (value === null || value === undefined || value === "") return "—";
  return Number.isFinite(Number(value)) ? Number(value).toLocaleString("en-IN") : "—";
}

function adminHome() {
  const summary = adminDashboardSummary || {};
  const reminders = [];

  if (adminPendingSubmissions.length) {
    reminders.push({
      icon: "book",
      title: `${adminPendingSubmissions.length} homework submissions to review`,
      detail: "Open the review queue",
      page: "assignments"
    });
  }

  if (adminClassSessions.some(item => item.status === "LIVE")) {
    reminders.push({
      icon: "play",
      title: "A class is live now",
      detail: "Open the classroom schedule",
      page: "classroom"
    });
  }

  if (backendSupport?.length) {
    reminders.push({
      icon: "help",
      title: `${backendSupport.length} support requests`,
      detail: "Follow up with learners",
      page: "support"
    });
  }

  return `
    <div class="workspace-title">
      <div><h1>Admin dashboard</h1><p>Academy overview, schedules and learner outcomes.</p></div>
      <button class="btn light" type="button" data-admin-refresh>Refresh data</button>
    </div>

    <section class="admin-metric-grid" aria-label="Academy totals">
      <article class="admin-metric"><span>Total learners</span><strong>${adminMetric(summary.totalStudents)}</strong></article>
      <article class="admin-metric"><span>Enrolled learners</span><strong>${adminMetric(summary.activeLearners)}</strong></article>
      <article class="admin-metric"><span>Courses</span><strong>${adminMetric(summary.totalCourses)}</strong></article>
      <article class="admin-metric"><span>Enrollments</span><strong>${adminMetric(summary.totalEnrollments)}</strong></article>
      <article class="admin-metric"><span>Batches</span><strong>${adminMetric(summary.totalBatches)}</strong></article>
      <article class="admin-metric"><span>Live classes</span><strong>${adminMetric(adminClassSessions.filter(item => item.status === "LIVE").length)}</strong></article>
      <article class="admin-metric"><span>Upcoming classes</span><strong>${adminMetric(adminClassSessions.filter(item => item.status === "UPCOMING").length)}</strong></article>
      <article class="admin-metric"><span>Pending reviews</span><strong>${adminMetric(adminPendingSubmissions.length)}</strong></article>
    </section>

    ${dashboardPerformanceCharts(adminStudentProgress)}
    ${dashboardOverviewWidgets(adminClassSessions, reminders, "Academy schedule")}

    <div class="quick-grid">
      <section class="panel pad">
        <h2>Student performance</h2>
        <p>Review attendance, assignment completion and streaks by course and batch.</p>
        <button class="btn" data-page="progress">Open performance</button>
      </section>
      <section class="panel pad">
        <h2>Classroom schedule</h2>
        <p>View live, upcoming and completed sessions.</p>
        <button class="btn" data-page="classroom">Open classroom</button>
      </section>
      <section class="panel pad">
        <h2>TA and mentor sessions</h2>
        <p>Review bookings and completion status.</p>
        <button class="btn" data-page="support">Open sessions</button>
      </section>
    </div>`;
}

function adminPerformance() {
  const filtered = adminStudentProgress.filter(item =>
    (!adminPerformanceCourseId || String(item.courseId) === String(adminPerformanceCourseId)) &&
    (!adminPerformanceBatchId || String(item.batchId) === String(adminPerformanceBatchId))
  );
  const batches = activeCurriculumBatches().filter(batch =>
    !adminPerformanceCourseId || String(batch.courseId) === String(adminPerformanceCourseId)
  );

  return `
    <div class="workspace-title">
      <div><h1>Student performance</h1><p>Compare learner progress by course and batch. Select a learner to see their course details.</p></div>
      <div class="actions"><button class="btn light" type="button" data-admin-refresh>Refresh</button><button class="btn" type="button" data-performance-export ${adminProgressError||!filtered.length?"disabled":""}>Export CSV</button></div>
    </div>
    <div class="admin-filters">
      <label class="field">Course<select id="admin-performance-course"><option value="">All courses</option>${adminOptions(activeCurriculumCourses(), "id", course => course.name, adminPerformanceCourseId)}</select></label>
      <label class="field">Batch<select id="admin-performance-batch"><option value="">All batches</option>${adminOptions(batches, "id", batch => batch.name, adminPerformanceBatchId)}</select></label>
      <span class="label">${filtered.length} learner records</span>
    </div>
    ${adminProgressError ? `
      <p class="empty">Could not load student progress: ${esc(adminProgressError)}. Check the admin progress API and your Admin role.</p>
    ` : `
    <section class="student-performance-grid">
      ${filtered.map(item => `
        <article class="student-performance-card">
          <h3>${esc(item.studentName)}</h3>
          <div class="student-meta">${esc(item.studentEmail)}<br>${esc(item.courseName)} · ${esc(item.batchName || "Batch not assigned")}</div>
          <div class="student-performance-stats">
            <div><small>Attendance</small><strong>${esc(item.attendancePercent ?? 0)}%</strong></div>
            <div><small>Assignment completion</small><strong>${esc(item.assignmentCompletionPercent ?? 0)}%</strong></div>
            <div><small>Attendance streak</small><strong>${esc(item.attendanceStreak ?? 0)}</strong></div>
            <div><small>Coding streak</small><strong>${esc(item.problemStreak ?? 0)} days</strong></div>
          </div>
          <p class="muted" style="font-size:11px">${esc(item.acceptedAssignments ?? 0)} accepted of ${esc(item.releasedAssignments ?? 0)} released · ${esc(item.presentLessons ?? 0)} present of ${esc(item.totalLessons ?? 0)} lessons</p>
          <button class="btn light" data-admin-student="${esc(item.studentId)}">View learner details</button>
        </article>
      `).join("") || '<p class="empty">No progress records match these filters. Check that students are enrolled and assigned to batches.</p>'}
    </section>
    `}
  `;
}

function adminStudentDetail() {
  if (adminLearnerDashboardError) {
    return `
      <div class="workspace-title">
        <div><h1>Learner details</h1><p>Could not load the selected learner’s dashboard data.</p></div>
        <button class="btn light" data-page="progress">Back to performance</button>
      </div>
      <p class="empty">${esc(adminLearnerDashboardError)}</p>
    `;
  }

  if (!adminLearnerDashboard) {
    return `
      <div class="workspace-title">
        <div><h1>Learner details</h1><p>Loading learner dashboard data…</p></div>
        <button class="btn light" data-page="progress">Back to performance</button>
      </div>
      <div class="panel pad" role="status">Loading learner details…</div>
    `;
  }

  const learner = adminLearnerDashboard;
  const courses = Array.isArray(learner.enrollments) ? learner.enrollments : [];
  const courseProgress = Array.isArray(learner.courseProgress) ? learner.courseProgress : [];
  const attendance = Array.isArray(learner.attendance) ? learner.attendance : [];
  const assignments = Array.isArray(learner.assignments) ? learner.assignments : [];
  const supportRequests = Array.isArray(learner.supportRequests) ? learner.supportRequests : [];

  return `
    <div class="workspace-title">
      <div>
        <span class="curriculum-kicker">ADMIN LEARNER VIEW</span>
        ${accountAvatar(learner.studentEmail, learner.studentName, true)}
        <h1>${esc(learner.studentName)}</h1>
        <p>${esc(learner.studentEmail)} · Student ID ${esc(learner.studentId)}</p>
      </div>
      <button class="btn light" data-page="progress">Back to performance</button>
    </div>

    <section class="panel pad">
      <h2>Edit learner profile</h2>
      <form data-admin-student-profile="${esc(learner.studentId)}" class="form-grid">
        <label class="field">Name<input name="name" required maxlength="100" value="${esc(learner.profile?.name || learner.studentName)}"></label>
        <label class="field">Email<input name="email" type="email" required maxlength="150" value="${esc(learner.profile?.email || learner.studentEmail)}"></label>
        <label class="field">Phone<input name="phoneNumber" maxlength="30" value="${esc(learner.profile?.phoneNumber || "")}"></label>
        <label class="field">Education<input name="education" maxlength="160" value="${esc(learner.profile?.education || "")}"></label>
        <button class="btn" type="submit">Save learner details</button>
      </form>
    </section>
    <section class="panel pad"><h2>Permitted modules</h2>${moduleAccessEditor("student",learner.studentId)}</section><section class="panel pad"><h2>Lesson resources</h2>${mainCurriculumModules().filter(m=>(adminStudentModuleGrants[learner.studentId]||[]).includes(Number(m.id))).map(m=>fold("student-resource-"+learner.studentId+"-"+m.id,`<strong>${esc(m.name)}</strong>`,moduleLessons(m).map(l=>{const access=(adminAccessByStudent[learner.studentId]||[]).find(a=>Number(a.lessonId)===Number(l.id));return `<form class="access-row" data-admin-access="true" data-student-id="${esc(learner.studentId)}" data-lesson-id="${esc(l.id)}"><strong>${esc(l.title)}</strong><label><input type="checkbox" name="liveAllowed" ${access?.liveAllowed?"checked":""}>Live class</label><label><input type="checkbox" name="recordingAllowed" ${access?.recordingAllowed?"checked":""}>Recording</label><button class="btn light">Save</button></form>`;}).join(""))).join("")||'<p class="empty">No accessible modules yet.</p>'}</section>
    <section class="panel pad">
      <h2>Enrolled courses</h2>
      ${courses.map(course => `
        <div class="admin-subsection">
          <div class="row">
            <strong>${esc(course.courseName)}</strong>
            <span class="label">${esc(course.batchName || "Batch not assigned")}</span>
          </div>
          <small>${esc(course.courseCode || "")}</small>
          <form data-detail-batch="${esc(course.enrollmentId)}" class="form-grid"><label class="field">Batch<select name="batchId" required><option value="">Select batch</option>${adminOptions(adminBatches.filter(b=>Number(b.courseId)===Number(course.courseId)),"id",b=>b.name,course.batchId)}</select></label><button class="btn light">Assign batch</button></form>
          <button class="btn gray" type="button" data-remove-enrollment="${esc(learner.studentId)}" data-course-id="${esc(course.courseId)}">Remove enrollment</button>
        </div>
      `).join("") || '<p class="empty">No course enrollments found.</p>'}
    </section>
    <section class="panel pad admin-subsection">
      <h2>Remove this learner</h2>
      <p class="muted">Review courses, submissions, and support history above and below before deleting this account and its records.</p>
      ${studentAccountActions(learner.studentId)}
    </section>

    <h2 class="section-heading">Learning streaks</h2>${streakCards(adminStudentStreaks[learner.studentId])}${activityCalendar(adminStudentStreaks[learner.studentId])}<h2 class="section-heading">Course performance</h2>
    ${courseProgress.map(item => `
      <section class="panel pad" style="margin-bottom:14px">
        <div class="row">
          <h2>${esc(item.courseName)}</h2>
          <span class="label">${esc(item.batchName || "Batch not assigned")}</span>
        </div>
        <div class="admin-metric-grid">
          <div class="admin-metric"><span>Attendance</span><strong>${esc(item.attendancePercent)}%</strong><small>${esc(item.presentLessons)} / ${esc(item.totalLessons)} present</small></div>
          <div class="admin-metric"><span>Assignment completion</span><strong>${esc(item.assignmentCompletionPercent)}%</strong><small>${esc(item.acceptedAssignments)} / ${esc(item.releasedAssignments)} accepted</small></div>
          <div class="admin-metric"><span>Pending assignments</span><strong>${esc(item.pendingAssignments)}</strong></div>
          <div class="admin-metric"><span>Streaks</span><strong>${esc(item.attendanceStreak)} / ${esc(item.problemStreak)}</strong><small>Classes / coding days</small></div>
        </div>
      </section>
    `).join("") || '<p class="empty">No course progress records found.</p>'}

    <section class="panel pad" style="margin-top:18px">
      <h2>Attendance history</h2>
      ${attendance.map(item => `
        <article class="update-row">
          <div>
            <h3>${esc(item.lessonTitle)}</h3>
            <p>${esc(item.courseName)} · ${esc(item.status)} · ${esc(item.markedAt || "Date not available")}</p>
          </div>
        </article>
      `).join("") || '<p class="empty">No attendance records found.</p>'}
    </section>

    <section class="panel pad" style="margin-top:18px">
      <h2>Released assignments and submissions</h2>
      ${assignments.map(item => `
        <details class="assignment-row">
          <summary>
            <span><strong>${esc(item.title)}</strong><small>${esc(item.courseName)} · ${esc(item.lessonTitle)}</small></span>
            <span class="schedule-status ${String(item.status).toUpperCase() === "ACCEPTED" ? "completed" : "pending"}">${esc(item.status)}</span>
            <span class="chevron">⌄</span>
          </summary>
          <div class="answer-body">
            <p>${esc(item.instructions)}</p>
            ${item.answer ? `<h3>Submitted answer</h3><pre>${esc(item.answer)}</pre>` : '<p class="muted">No submission yet.</p>'}
            ${item.feedback ? `<div class="feedback"><strong>Reviewer feedback</strong><br>${esc(item.feedback)}</div>` : ""}
            <small>Submitted: ${esc(item.submittedAt || "Not submitted")}${item.reviewedAt ? ` · Reviewed: ${esc(item.reviewedAt)}` : ""}</small>
          </div>
        </details>
      `).join("") || '<p class="empty">No released assignments found for this learner.</p>'}
    </section>

    <section class="panel pad" style="margin-top:18px">
      <h2>Support requests</h2>
      ${supportRequests.map(item => `
        <article class="admin-subsection">
          <div class="row"><h3>${esc(item.subject)}</h3><span class="label">${esc(item.status)}</span></div>
          <p>${esc(item.message)}</p>
          ${item.response ? `<div class="feedback"><strong>Academy reply</strong><br>${esc(item.response)}</div>` : '<p class="muted">No reply recorded.</p>'}
          <small>${esc(item.createdAt || "")}</small>
        </article>
      `).join("") || '<p class="empty">No support requests found.</p>'}
    </section>
  `;
}

function renderBulkAssignmentFields(count) {
  const container = document.querySelector("#bulk-assignment-fields");
  if (!container) return;

  const safeCount = Math.min(50, Math.max(1, Number(count) || 1));
  container.innerHTML = Array.from({ length: safeCount }, (_, index) => `
    <fieldset class="bulk-assignment-item">
      <legend>Assignment ${index + 1}</legend>
      <label class="field">Title<input name="assignmentTitle${index}" required maxlength="150"></label>
      <label class="field">Instructions<textarea name="assignmentInstructions${index}" required maxlength="10000"></textarea></label>
      <label class="field">Points (difficulty)<input name="assignmentPoints${index}" type="number" min="1" max="100" value="10" required></label>
    </fieldset>
  `).join("");
}

function adminClassroom() {
  const courses = activeCurriculumCourses();
  const batches = activeCurriculumBatches().filter(batch =>
    !adminEnrollmentCourseId || String(batch.courseId) === String(adminEnrollmentCourseId)
  );
  const sessions = adminClassSessions.filter(item =>
    item.status === adminClassStatus &&
    (!adminEnrollmentCourseId || String(item.courseId) === String(adminEnrollmentCourseId)) &&
    (!adminEnrollmentBatchId || String(item.batchId) === String(adminEnrollmentBatchId))
  );
  const statusCount = status => adminClassSessions.filter(item =>
    item.status === status &&
    (!adminEnrollmentCourseId || String(item.courseId) === String(adminEnrollmentCourseId)) &&
    (!adminEnrollmentBatchId || String(item.batchId) === String(adminEnrollmentBatchId))
  ).length;

  return `
    <div class="workspace-title"><div><h1>Classroom schedule</h1><p>View classes by status, course, and batch. Instructor assignments are shown on each session.</p></div><button class="btn light" data-admin-refresh>Refresh</button></div>
    <div class="admin-filters">
      <label class="field">Course<select id="admin-class-course"><option value="">All courses</option>${adminOptions(courses, "id", course => course.name, adminEnrollmentCourseId)}</select></label>
      <label class="field">Batch<select id="admin-class-batch"><option value="">All batches</option>${adminOptions(batches, "id", batch => batch.name, adminEnrollmentBatchId)}</select></label>
    </div>
    <div class="admin-segmented" role="group" aria-label="Class session status">
      ${[["LIVE", "Live"], ["UPCOMING", "Upcoming"], ["COMPLETED", "Completed"]].map(([status, label]) => `<button type="button" data-admin-class-status="${status}" class="${adminClassStatus === status ? "active" : ""}">${label} (${statusCount(status)})</button>`).join("")}
    </div>
    <section class="admin-session-grid">
      ${sessions.map(item => `
        <article class="admin-session-card">
          <div class="row"><span class="label ${item.status === "LIVE" ? "green" : item.status === "UPCOMING" ? "orange" : ""}">${esc(item.status)}</span><span class="label">${esc(item.courseName)}</span></div>
          <h3>${esc(item.lessonTitle)}</h3>
          <p><strong>Batch:</strong> ${esc(item.batchName)}</p>
          <p><strong>Instructor:</strong> ${esc(item.instructorEmail)}</p>
          <p><strong>Time:</strong> ${esc(item.startsAt)} · ${esc(item.timeZone)}</p>
          ${item.status==="COMPLETED"?adminReviewPanel(item):""}
          ${item.status === "UPCOMING" ? `<button class="btn gray" type="button" data-delete-class-session="${esc(item.id)}">Delete upcoming class</button>` : ""}
        </article>
      `).join("") || '<p class="empty">No classes match this status and filter.</p>'}
    </section>
    <section class="panel pad admin-subsection">
      <h2>Schedule a batch class</h2>
      <p class="muted">The instructor must already be assigned to the selected batch.</p>
      <form data-admin-action="class-session" class="form-grid">
        <label class="field">Batch<select name="batchId" id="admin-class-session-batch" required><option value="">Choose a batch</option>${adminOptions(activeCurriculumBatches(), "id", batch => `${batch.name} · ${batch.courseName || "Course"}`, adminClassSessionBatchId)}</select></label>
        <label class="field">Lesson<select name="lessonId" required>${adminOptions(adminLessons, "id", lesson => `${lesson.moduleName || "Module"} · ${lesson.title}`)}</select></label>
        <label class="field">Assigned instructor<select name="instructorId" required><option value="">${adminClassSessionInstructors.length ? "Choose an assigned instructor" : "Choose a batch first"}</option>${adminOptions(adminClassSessionInstructors, "instructorId", instructor => instructor.instructorEmail)}</select></label>
        <label class="field">Starts at<input name="startsAt" type="datetime-local" required></label>
        <label class="field">Ends at<input name="endsAt" type="datetime-local" required></label>
        <label class="field">Time zone<input name="timeZone" value="Asia/Kolkata" maxlength="80" required></label>
        <button class="btn" type="submit">Schedule class</button>
      </form>
    </section>
  `;
}

const instructorReleaseTargets = {};
const adminClassReviewRows = {};
let myClassReviews = [];
function directoryEditForm(kind, person) {
  return `<details class="admin-subsection"><summary>Edit name / email</summary><form data-directory-edit="${kind}" data-id="${esc(person.id)}"><label class="field">Full name<input name="fullName" required maxlength="${kind==="students"?100:120}" value="${esc(person.fullName||person.name||"")}"></label><label class="field">Login email<input type="email" name="email" required maxlength="150" value="${esc(person.email)}"></label><p class="muted">Changing email signs the account out; send a new setup email if needed.</p><button class="btn">Save details</button></form></details>`;
}
function studentBatchEditor(student) {
  const rows=(adminStudentEnrollments[student.id]||[]).filter(e=>String(e.courseId)===String(mainCurriculumCourse()?.id));
  return `<details class="admin-subsection"><summary>Assign / change batch</summary>${rows.map(e=>`<form data-directory-student-batch="${esc(e.id)}"><p>Current: ${esc(e.batchName||"Not assigned")}</p><label class="field">Batch<select name="batchId" required><option value="">Choose a batch</option>${adminOptions(activeCurriculumBatches(),"id",b=>b.name,e.batchId)}</select></label><button class="btn">Save batch</button></form>`).join("")||'<p class="muted">Grant curriculum modules to enrol this student first.</p>'}${!activeCurriculumBatches().length?'<p class="muted">Create a batch in Batches first.</p>':""}</details>`;
}
function instructorBatchEditor(instructor, assigned) {
 return `<details class="admin-subsection"><summary>Assign / change batch</summary><form data-directory-instructor-batch="${esc(instructor.id)}"><label class="field">Current batch to replace (optional)<select name="oldBatchId"><option value="">Keep existing batches</option>${adminOptions(assigned,"batchId",b=>b.batchName)}</select></label><label class="field">New batch<select name="batchId" required><option value="">Choose a batch</option>${adminOptions(activeCurriculumBatches(),"id",b=>b.name)}</select></label><button class="btn">Save batch</button><p class="muted">Historical classes are protected. Add a new batch if the prior one contains classes.</p></form></details>`;
}
function instructorReleaseEditor(item) {
 const rows=instructorReleaseTargets[item.id];
 return `<details class="admin-subsection" ${rows?"open":""}><summary>Release to assigned batches / students</summary><button type="button" class="btn light" data-instructor-release-load="${esc(item.id)}">Load / refresh recipients</button>${rows?["batch","student"].map(kind=>{const options=rows[kind==="batch"?"batches":"students"]||[];return `<form data-instructor-target-release="${kind}" data-id="${esc(item.id)}"><label class="field">${kind==="batch"?"Batch":"Individual student"}<select name="targetId" required><option value="">Choose recipient</option>${adminOptions(options,"id",r=>r.name+(r.email?" · "+r.email:"")+(Number(r.released)?" · Released":""))}</select></label><div class="actions"><button class="btn" name="release" value="true">Release</button><button class="btn light" name="release" value="false">Remove target release</button></div></form>`;}).join(""):""}</details>`;
}
function classReviewEditor(lessonId) {
 const sessions=backendClassSessions.filter(s=>String(s.lessonId)===String(lessonId)&&s.status==="COMPLETED");
 return sessions.map(s=>{const review=myClassReviews.find(r=>String(r.sessionId)===String(s.id));return `<form class="admin-subsection" data-class-review="${esc(s.id)}"><strong>${esc(s.batchName)} · ${esc(sessionDateTime(s))}</strong><label class="field">Rate this class<select name="rating" required><option value="">Choose rating</option>${[5,4,3,2,1].map(n=>`<option value="${n}" ${Number(review?.rating)===n?"selected":""}>${n} / 5</option>`).join("")}</select></label><label class="field">Review (optional)<textarea name="comment" maxlength="2000">${esc(review?.comment||"")}</textarea></label><button class="btn">Save class review</button></form>`;}).join("")||'<p class="muted">Class ratings open after a scheduled class ends.</p>';
}
function adminReviewPanel(session) {
 const rows=adminClassReviewRows[session.id];
 return `<details class="admin-subsection" ${rows?"open":""}><summary>Class ratings and reviews</summary><button type="button" class="btn light" data-admin-class-reviews="${esc(session.id)}">Load / refresh reviews</button>${rows?`<p><strong>${rows.length?(rows.reduce((a,r)=>a+Number(r.rating),0)/rows.length).toFixed(1)+" / 5":"No ratings yet"}</strong> · ${rows.length} reviews</p>${rows.map(r=>`<p><strong>${esc(r.studentName)} · ${esc(r.rating)}/5</strong><br>${esc(r.comment)}</p>`).join("")}`:""}</details>`;
}
function mainCurriculumCourse() { return adminCourses.find(c => String(c.code).toUpperCase() === "CODRAX_CURRICULUM"); }
function activeCurriculumCourses(){ const course=mainCurriculumCourse(); return course?[course]:[]; }
function activeCurriculumBatches(){ const id=mainCurriculumCourse()?.id; return adminBatches.filter(b=>id!=null&&String(b.courseId)===String(id)); }
function mainCurriculumModules() {
  const course = mainCurriculumCourse();
  return adminModules.filter(m => course && Number(m.courseId) === Number(course.id)).sort((a,b) => a.moduleOrder-b.moduleOrder);
}
function moduleLessons(module) {
  return adminLessons.filter(l => Number(l.courseModuleId) === Number(module.id)).sort((a,b) => a.lessonOrder-b.lessonOrder);
}
function fold(key, heading, body) {
  return `<details class="curriculum-module admin-fold" data-fold-key="${esc(key)}" ${adminOpenGroups.has(key) ? "open" : ""}><summary><span class="module-description">${heading}</span><span class="module-chevron">${icon("down")}</span></summary><div class="pad">${body}</div></details>`;
}
function moduleAccessEditor(kind, id, selectable = false) {
  const people = kind === "student" ? adminStudents : adminInstructors;
  const grants = kind === "student" ? adminStudentModuleGrants : adminInstructorModuleGrants;
  const selected = people.some(p=>String(p.id)===String(id)) ? id : people[0]?.id;
  if (!selected) return '<p class="empty">Create an account first.</p>';
  const grantUnavailable = !Array.isArray(grants[selected]);
  const ids = grants[selected] || [];
  return `<form data-module-access="${kind}" data-person-id="${esc(selected)}">
    ${selectable ? `<label class="field">Account<select id="admin-module-${kind}">${adminOptions(people,"id",p=>p.fullName ? p.fullName+" · "+p.email : p.email,selected)}</select></label>` : ""}
    <label class="access-row"><strong>All modules</strong><input type="checkbox" name="allModules" data-module-all ${adminGrantableModules.length && adminGrantableModules.every(m=>ids.includes(Number(m.id)))?"checked":""}></label>
    <div class="module-grant-list">${adminGrantableModules.map(m=>`<label class="access-row"><span>${esc(m.moduleOrder)}. ${esc(m.name)}</span><input type="checkbox" name="moduleIds" value="${esc(m.id)}" data-module-choice ${ids.includes(Number(m.id))?"checked":""}></label>`).join("")}</div>
    <p class="muted">Saving replaces this account’s existing module selection.</p><button class="btn" type="submit" ${adminGrantableModules.length&&!grantUnavailable?"":"disabled"}>Save module access</button>${grantUnavailable?'<p class="empty">Could not load existing module grants. Refresh before editing.</p>':""}</form>`;
}
function adminCurriculumWorkspace() {
  const course = mainCurriculumCourse();
  const modules = mainCurriculumModules();
  if (!course) return title("Curriculum","The main curriculum course is missing.");
  return title("Courses & curriculum","Manage the academy syllabus, lesson resources and access in one place.") + `
    <div class="admin-access-grid">
      ${fold("grant-student","<strong>Grant student access</strong>",moduleAccessEditor("student",adminModuleStudentId,true))}
      ${fold("grant-instructor","<strong>Grant instructor access</strong>",moduleAccessEditor("instructor",adminModuleInstructorId,true))}
    </div>
    <section class="panel pad admin-subsection"><h3>Add module</h3><form data-admin-action="module" class="form-grid">
      <input type="hidden" name="courseId" value="${esc(course.id)}"><label class="field">Module name<input name="name" required maxlength="150"></label><label class="field">Order<input type="number" name="moduleOrder" min="1" value="${Math.max(0,...modules.map(m=>Number(m.moduleOrder)))+1}" required></label><button class="btn">Add module</button></form></section>
    <h2 class="section-heading">Complete learning sequence</h2>
    ${modules.map(m=>fold("curriculum-"+m.id,`<strong>${esc(m.moduleOrder)}. ${esc(m.name)}</strong><small>${moduleLessons(m).length} lessons</small>`,`
      <form data-curriculum-edit="module" data-id="${esc(m.id)}" class="form-grid"><label class="field">Module name<input name="name" required value="${esc(m.name)}"></label><label class="field">Order<input type="number" name="moduleOrder" required min="1" value="${esc(m.moduleOrder)}"></label><button class="btn light">Save module</button><button type="button" class="btn gray" data-delete-module="${esc(m.id)}">Delete module</button></form>
      ${moduleLessons(m).map(l=>fold("lesson-"+l.id,`<strong>${esc(l.lessonOrder)}. ${esc(l.title)}</strong>`,`<form class="form-grid" data-curriculum-edit="lesson" data-id="${esc(l.id)}"><label class="field">Title<input name="title" required maxlength="150" value="${esc(l.title)}"></label><label class="field">Order<input type="number" name="lessonOrder" min="1" required value="${esc(l.lessonOrder)}"></label><label class="field">Live URL<input name="liveLink" value="${esc(l.liveLink||"")}"></label><label class="field">Recording URL<input name="recordingLink" value="${esc(l.recordingLink||"")}"></label><button class="btn light">Save lesson</button><button type="button" class="btn gray" data-delete-lesson="${esc(l.id)}">Delete lesson</button></form>`)).join("")}
      <details class="admin-subsection"><summary>Add lesson</summary><form data-admin-action="lesson" class="form-grid"><input type="hidden" name="courseModuleId" value="${esc(m.id)}"><label class="field">Topic<input name="title" maxlength="150" required></label><label class="field">Order<input name="lessonOrder" type="number" min="1" value="${Math.max(0,...moduleLessons(m).map(l=>Number(l.lessonOrder)))+1}" required></label><label class="field">Schedule<input name="scheduledAt" type="datetime-local"></label><label class="field">Time zone<input name="timeZone" value="Asia/Kolkata"></label><label class="field">Live link<input name="liveLink" type="url"></label><label class="field">Recording link<input name="recordingLink" type="url"></label><button class="btn">Add lesson</button></form></details>`
    )).join("")}`;
}
function questionEditor(lessonId) {
  const field=(name,label,placeholder="")=>`<label class="field">${label}<textarea name="${name}" maxlength="12000" placeholder="${esc(placeholder)}"></textarea></label>`;
  return `<form data-admin-action="assignment" class="question-editor"><input type="hidden" name="lessonId" value="${esc(lessonId)}">
  <label class="field">Question title<input name="title" maxlength="150" required></label>
  <div class="question-form-grid"><label class="field">Question type<select name="questionType"><option>CODING</option><option>MCQ</option><option>THEORY</option><option>PROJECT</option></select></label>
  <label class="field">Difficulty<select name="difficulty"><option>EASY</option><option>MEDIUM</option><option>HARD</option></select></label>
  <label class="field">Marks<input name="points" type="number" min="1" max="100" value="10" required></label>
  <label class="field">Evaluation<select name="evaluationMode"><option value="MANUAL">Manual review</option><option value="AUTOMATIC" ${javaGraderConfigured?"":"disabled"}>Automatic (MCQ / configured Java judge)</option></select></label></div>
  <label class="field">Problem statement<textarea name="instructions" required maxlength="10000"></textarea></label>
  <div class="question-coding-fields">${field("constraintsText","Constraints","1 ≤ N ≤ 100000")}<div class="question-form-grid">${field("inputFormat","Input format")}${field("outputFormat","Output format")}</div>
  ${[1,2].map(i=>`<fieldset class="question-example"><legend>Example ${i}</legend><div class="question-form-grid">${field("exampleInput"+i,"Sample input")}${field("exampleOutput"+i,"Expected output")}</div>${field("exampleExplanation"+i,"Explanation")}</fieldset>`).join("")}
  ${field("starterCode","Starter code (optional)")}
  <fieldset class="question-example" data-java-tests hidden><legend>Private Java test cases</legend><p class="muted">Students cannot see these cases. Submit a complete Java class Main. Add up to 3 cases; check each case to include it.</p>
  ${[1,2,3].map(i=>`<div><label><input type="checkbox" name="useTest" value="${i}" ${i===1?"checked":""}> Test ${i}</label><div class="question-form-grid">${field("testInput"+i,"Private input")}${field("testOutput"+i,"Private expected output")}</div></div>`).join("")}</fieldset></div>
  <div class="question-mcq-fields" hidden>${field("mcqOptions","Answer options (one per line)") }<label class="field">Correct option number (for automatic grading)<input type="number" min="1" max="6" name="correctOption" placeholder="1"></label></div>
  ${field("hint","Hint (optional)")}<button class="btn">Save question</button></form>`;
}
function studentOnboardingForm() {
  const course=mainCurriculumCourse();
  const batches=adminBatches.filter(b=>String(b.courseId)===String(course?.id) && b.active!==false);
  return `<details class="panel pad admin-subsection"><summary><strong>Add student</strong></summary><form data-admin-action="student" class="question-editor">
    <div class="question-form-grid"><label class="field">Full name<input name="fullName" required maxlength="100"></label><label class="field">Email<input name="email" type="email" required maxlength="150"></label><label class="field">Mobile number<input name="phoneNumber" type="tel" maxlength="30"></label><label class="field">Course<input value="${esc(course?.name || "Codrax curriculum")}" readonly></label><label class="field">Batch<select name="batchId"><option value="">Assign later</option>${adminOptions(batches,"id",b=>b.name)}</select></label></div>
    <fieldset class="module-choice"><legend>Module access</legend><label><input type="checkbox" name="allModules" data-onboarding-all> Give access to all modules</label><div class="module-choice-grid">${adminGrantableModules.map(m=>`<label><input type="checkbox" name="moduleIds" value="${esc(m.id)}"> ${esc(m.moduleOrder)}. ${esc(m.name)}</label>`).join("")}</div></fieldset>
    <p class="muted">If email delivery fails, the account and module access are still saved. Resend from the student card.</p><label><input name="sendSetup" type="checkbox" checked> Send setup email after creation</label><button class="btn" ${!course||!adminGrantableModules.length?"disabled":""}>Create student and grant access</button></form></details>`;
}
document.addEventListener("change", event => {
  const el=event.target, form=el.closest("form");
  if (!form) return;
  if (el.matches("[data-onboarding-all]")) form.querySelectorAll('[name="moduleIds"]').forEach(x=>{x.checked=el.checked;x.disabled=el.checked;});
  if ((el.name==="questionType" || el.name==="evaluationMode") && form.matches(".question-editor") && form.elements.questionType) {
    const type=form.elements.questionType.value, mcq=type==="MCQ", coding=type==="CODING";
    form.querySelector(".question-mcq-fields").hidden=!mcq;
    form.querySelector(".question-coding-fields").hidden=!coding;
    const mode=form.elements.evaluationMode;
    const allowed=mcq || (coding && javaGraderConfigured);
    mode.querySelector('[value="AUTOMATIC"]').disabled=!allowed;
    if(!allowed) mode.value="MANUAL";
    form.querySelector("[data-java-tests]").hidden=!(coding && mode.value==="AUTOMATIC");
  }
});
function adminAssignmentsPage() {
  const modules = mainCurriculumModules();
  const releaseForm = (item, kind) => {
    const lesson=adminLessons.find(l=>Number(l.id)===Number(item.lessonId));
    const module=adminModules.find(m=>Number(m.id)===Number(lesson?.courseModuleId ?? lesson?.moduleId)) || mainCurriculumModules().find(m=>moduleLessons(m).some(l=>Number(l.id)===Number(item.lessonId)));
    const recipients = kind === "student" ? adminStudents.filter(s=>(adminStudentModuleGrants[s.id]||[]).includes(Number(module?.id))) : adminBatches.filter(b=>String(b.courseId)===String(mainCurriculumCourse()?.id));
    const rows = (kind === "student" ? adminReleaseRows.students : adminReleaseRows.batches) || [];
    const released = rows.filter(r=>Number(r.assignmentId)===Number(item.id)).map(r=>Number(r.targetId));
    return `<form data-target-release="${kind}" data-assignment-id="${esc(item.id)}" class="form-grid">
      <label class="field">${kind === "student"?"Individual student":"Batch"}<select name="targetId" required><option value="">Choose recipient</option>${adminOptions(recipients,"id",r=> (r.fullName||r.name||r.email)+" · "+(released.includes(Number(r.id))?"Released":"Not released"))}</select></label>
      <button class="btn" name="release" value="true" ${adminReleaseError?"disabled":""}>Release</button><button class="btn light" name="release" value="false" ${adminReleaseError?"disabled":""}>Revoke</button>
      <p class="muted">Released to: ${esc(recipients.filter(r=>released.includes(Number(r.id))).map(r=>r.fullName||r.name||r.email).join(", ")||"None")}</p></form>`;
  };
  return title("Assignments","Expand a module, then a lesson. Saved assignments remain available for future batches.") + (adminReleaseError ? `<p class="empty">Release status unavailable: ${esc(adminReleaseError)}</p>` : "") +
    modules.map(m=>fold("assign-module-"+m.id,`<strong>${esc(m.moduleOrder)}. ${esc(m.name)}</strong>`, moduleLessons(m).map(l=>{
      const items=adminAssignments.filter(a=>Number(a.lessonId)===Number(l.id));
      return fold("assign-lesson-"+l.id,`<strong>${esc(l.lessonOrder)}. ${esc(l.title)}</strong><small>${items.length} assignments</small>`,
        items.map(a=>`<section class="panel pad admin-subsection"><h3>${esc(a.title)}</h3>${questionDetails(a)}<p class="muted">${a.released?"Legacy global release active · revoke it below before restricting recipients":"Recipient-specific release"}</p>${a.released?`<form data-admin-action="release"><input type="hidden" name="assignmentId" value="${esc(a.id)}"><button class="btn light">Disable global release</button></form>`:""}${releaseForm(a,"batch")}${releaseForm(a,"student")}<button class="btn gray" data-delete-assignment="${esc(a.id)}">Delete assignment</button></section>`).join("")+
         `<details class="admin-subsection"><summary>Add assignment</summary>${questionEditor(l.id)}</details>`);
    }).join("")||'<p class="empty">No lessons yet.</p>')).join("") +
    `<section class="panel pad admin-subsection"><h2>Submission review</h2>${adminPendingSubmissions.map(submission=>`<details class="admin-subsection"><summary>${esc(submission.studentName)} · ${esc(submission.assignmentTitle)}</summary><pre>${esc(submission.answer)}</pre><form data-admin-review="${esc(submission.id)}"><label class="field">Marks awarded (out of ${esc(submission.maxPoints ?? 10)})<input name="awardedPoints" type="number" min="0" max="${esc(submission.maxPoints ?? 10)}" placeholder="Full marks if accepted, otherwise 0"></label><label class="field">Feedback<textarea name="feedback" required maxlength="2000"></textarea></label><button class="btn" name="decision" value="ACCEPTED">Accept</button><button class="btn light" name="decision" value="NEEDS_CHANGES">Request changes</button></form></details>`).join("")||'<p class="empty">No pending submissions.</p>'}</section><section class="panel pad admin-subsection"><h2>Recent evaluations</h2>${adminReviewHistoryError ? `<p class="empty">${esc(adminReviewHistoryError)}</p>` : (adminReviewHistory||[]).map(sub=>`<details class="admin-subsection"><summary>${esc(sub.studentName)} · ${esc(sub.assignmentTitle)} · ${esc(sub.status)} · ${esc(sub.awardedPoints ?? "—")} / ${esc(sub.maxPoints)}</summary><pre>${esc(sub.answer)}</pre><p>${esc(sub.feedback || "")}</p></details>`).join("") || '<p class="empty">No evaluated submissions yet.</p>'}</section>`;
}
document.addEventListener("toggle", event => {
  const key = event.target.dataset?.foldKey;
  if (key) { if (event.target.open) adminOpenGroups.add(key); else adminOpenGroups.delete(key); }
}, true);

function adminSupportSessionsPage() {
  const sessions = adminSupportSessions.filter(item =>
    item.sessionType === adminSessionType && item.view === adminSessionView
  );
  const countFor = view => adminSupportSessions.filter(item =>
    item.sessionType === adminSessionType && item.view === view
  ).length;
  const supportCards = backendSupport.map(request => `
    <article class="panel pad">
      <div class="row"><h3>${esc(request.subject)}</h3><span class="label">${esc(request.status)}</span></div>
      <p><strong>${esc(request.studentName)}</strong></p><p>${esc(request.message)}</p>
      ${request.response ? `<div class="feedback"><strong>Previous reply</strong><br>${esc(request.response)}</div>` : ""}
      <form data-support-reply="${esc(request.id)}"><label class="field">Reply<textarea name="response" required maxlength="10000">${esc(request.response || "")}</textarea></label><button class="btn" type="submit">Save reply</button></form>
    </article>
  `).join("");

  return `
    <div class="workspace-title"><div><h1>TA and mentor sessions</h1><p>Review bookings, assignment status, and completion status.</p></div><button class="btn light" data-admin-refresh>Refresh</button></div>
    <div class="admin-segmented" role="group" aria-label="Support session type">
      ${[["TA", "TA sessions"], ["MENTOR", "Mentor sessions"]].map(([type, label]) => `<button type="button" data-admin-session-type="${type}" class="${adminSessionType === type ? "active" : ""}">${label}</button>`).join("")}
    </div>
    <div class="admin-segmented" role="group" aria-label="Support session time period">
      ${[["TODAY", "Today"], ["UPCOMING", "Upcoming"], ["COMPLETED", "Completed"]].map(([view, label]) => `<button type="button" data-admin-session-view="${view}" class="${adminSessionView === view ? "active" : ""}">${label} (${countFor(view)})</button>`).join("")}
    </div>
    <section class="admin-session-grid">
      ${sessions.map(item => `
        <article class="admin-session-card">
          <div class="row"><span class="label">${esc(item.sessionType)}</span><span class="label ${item.completionStatus === "COMPLETED" ? "green" : "orange"}">${esc(item.completionStatus)}</span></div>
          <h3>${esc(item.studentName)}</h3>
          <p>${esc(item.courseName)} · ${esc(item.batchName || "Batch not assigned")}</p>
          <p><strong>Booked:</strong> ${esc(item.scheduledAt)} · ${esc(item.timeZone)}</p>
          <p><strong>Assigned instructor:</strong> ${esc(item.assignedInstructorEmail || "Not assigned")}</p>
          <p><strong>Assignment:</strong> ${esc(item.assignmentStatus)}</p>
          <form data-admin-session-instructor="${esc(item.id)}">
            <label class="field">Assign instructor<select name="instructorId" required>
              <option value="">Choose instructor</option>
              ${adminOptions(adminInstructors, "id", instructor => instructor.email, item.instructorId || "")}
            </select></label>
            <button class="btn light" type="submit">Save instructor</button>
          </form>
          <form data-admin-session-status="${esc(item.id)}">
            <label class="field">Assignment status<select name="assignmentStatus"><option ${item.assignmentStatus === "PENDING" ? "selected" : ""}>PENDING</option><option ${item.assignmentStatus === "SUCCESS" ? "selected" : ""}>SUCCESS</option><option ${item.assignmentStatus === "FAILURE" ? "selected" : ""}>FAILURE</option></select></label>
            <label class="field">Completion status<select name="completionStatus"><option value="NOT_YET_COMPLETED" ${item.completionStatus === "NOT_YET_COMPLETED" ? "selected" : ""}>Not yet completed</option><option value="COMPLETED" ${item.completionStatus === "COMPLETED" ? "selected" : ""}>Completed</option></select></label>
            <button class="btn light" type="submit">Update status</button>
          </form>
        </article>
      `).join("") || '<p class="empty">No sessions in this view.</p>'}
    </section>
    <section class="panel pad admin-subsection">
      <h2>Create a booking</h2>
      <form data-admin-action="support-session" class="form-grid">
        <label class="field">Course enrollment ID<input name="enrollmentId" type="number" min="1" required></label>
        <label class="field">Session type<select name="sessionType"><option value="TA">TA</option><option value="MENTOR">Mentor</option></select></label>
        <label class="field">Scheduled at<input name="scheduledAt" type="datetime-local" required></label>
        <label class="field">Time zone<input name="timeZone" value="Asia/Kolkata" required maxlength="80"></label>
        <label class="field">Duration in minutes<input name="durationMinutes" type="number" min="15" max="240" value="30" required></label>
        <label class="field">Notes<input name="notes" maxlength="2000"></label>
        <button class="btn" type="submit">Create booking</button>
      </form>
    </section>
    <h2 class="section-heading">Student support requests</h2>
    ${supportCards || '<p class="empty">No support requests yet.</p>'}
  `;
}

      async function loadAdminData() {
        javaGraderConfigured = (await apiJson("/api/admin/grader").catch(()=>({configured:false}))).configured === true;
        const [students, courses, instructors, supportRequests, pendingSubmissions] =
          await Promise.all([
            apiJson("/api/students"),
            apiJson("/api/courses"),
            apiJson("/api/instructors").catch(() => []),
            apiJson("/api/support"),
            apiJson("/api/assignments/pending-submissions")
          ]);

        adminStudents = students;
        adminStudentEnrollments = {};
        try {
          const enrollments=await apiJson("/api/admin/student-onboarding/enrollments");
          for (const row of enrollments) (adminStudentEnrollments[row.studentId] ||= []).push(row);
          adminEnrollmentDirectoryError=null;
        } catch(e) { adminEnrollmentDirectoryError=e.message; }
        adminInstructors = instructors;
        adminCourses = courses;
        backendSupport = supportRequests;
        adminPendingSubmissions = pendingSubmissions;
        try { adminReviewHistory=await apiJson("/api/admin/assignment-reviews"); adminReviewHistoryError=null; } catch(e){adminReviewHistory=[];adminReviewHistoryError=e.message;}

        const grantableResult = await apiJson("/api/admin/modules").catch(() => []);
        adminGrantableModules = (Array.isArray(grantableResult) ? grantableResult : [])
          .map(module => ({
            id: module.moduleId ?? module.id,
            name: module.moduleName ?? module.name,
            moduleOrder: module.moduleOrder
          }))
          .sort((a, b) => Number(a.moduleOrder || 0) - Number(b.moduleOrder || 0));

        const [studentGrantGroups, instructorGrantGroups] = await Promise.all([
          Promise.all(students.map(async student => {
            try {
              return [student.id, await apiJson(`/api/admin/students/${student.id}/modules`)];
            } catch {
              return [student.id, null];
            }
          })),
          Promise.all(instructors.map(async instructor => {
            try {
              return [instructor.id, await apiJson(`/api/admin/instructors/${instructor.id}/modules`)];
            } catch {
              return [instructor.id, null];
            }
          }))
        ]);
        adminStudentModuleGrants = Object.fromEntries(studentGrantGroups.map(([id, modules]) => [
          id,
          Array.isArray(modules) ? modules.map(module => Number(module.moduleId ?? module.id)) : null
        ]));
        adminInstructorModuleGrants = Object.fromEntries(instructorGrantGroups.map(([id, modules]) => [
          id,
          Array.isArray(modules) ? modules.map(module => Number(module.moduleId ?? module.id)) : null
        ]));

        const [summary, progressResult, classSessions, supportSessions] =
          await Promise.all([
            apiJson("/api/admin/dashboard/summary").catch(() => null),
            apiJson("/api/admin/students/progress")
              .then(data => ({ data, error: null }))
              .catch(error => ({ data: [], error: error.message })),
            apiJson("/api/admin/class-sessions").catch(() => []),
            apiJson("/api/admin/support-sessions").catch(() => [])
          ]);
        adminDashboardSummary = summary;
        adminStudentProgress = Array.isArray(progressResult.data) ? progressResult.data : [];
        adminProgressError = progressResult.error;
        adminClassSessions = Array.isArray(classSessions) ? classSessions : [];
        adminSupportSessions = Array.isArray(supportSessions) ? supportSessions : [];

        adminBatchLoadError="";
        const batchGroups = await Promise.all(activeCurriculumCourses().map(async course => {
          try {
            const rows = await apiJson(`/api/batches/course/${course.id}`);
            return (Array.isArray(rows) ? rows : []).map(batch => ({
              ...batch,
              courseId: batch.courseId ?? course.id,
              courseName: batch.courseName ?? course.name
            }));
          } catch(error) {
            adminBatchLoadError=error.message;
            return [];
          }
        }));
        adminBatches = batchGroups.flat();
        adminInstructorDirectoryLoaded = false;
adminInstructorCoursesById = {};
adminInstructorBatchRows = [];
adminInstructorDirectoryError = null;
        const moduleGroups = await Promise.all(activeCurriculumCourses().map(async course => {
          try {
            return await apiJson(`/api/modules/course/${course.id}`);
          } catch {
            return [];
          }
        }));
        adminModules = moduleGroups.flat();

        const lessonGroups = await Promise.all(adminModules.map(async module => {
          try {
            return await apiJson(`/api/lessons/module/${module.id}`);
          } catch {
            return [];
          }
        }));
        adminLessons = lessonGroups.flat();

        const [assignmentGroups, attendanceGroups, accessGroups] = await Promise.all([
          Promise.all(adminLessons.map(async lesson => {
            try {
              const assignment = await apiJson(`/api/assignments/lessons/${lesson.id}`);
              return Array.isArray(assignment) ? assignment : assignment ? [assignment] : [];
            } catch {
              return [];
            }
          })),
          Promise.all(adminLessons.map(async lesson => {
            try {
              return await apiJson(`/api/attendance/lessons/${lesson.id}`);
            } catch {
              return [];
            }
          })),
          Promise.all(students.map(async student => {
            try {
              return [student.id, await apiJson(`/api/lesson-access/students/${student.id}`)];
            } catch {
              return [student.id, []];
            }
          }))
        ]);

        adminAssignments = assignmentGroups.flat();
        try { adminReleaseRows = await apiJson("/api/admin/assignment-releases"); adminReleaseError = ""; }
        catch (error) { adminReleaseRows = {students: [], batches: []}; adminReleaseError = error.message; }
        adminAttendance = attendanceGroups.flat();
        adminAccessByStudent = Object.fromEntries(accessGroups);
      }

      async function loadInstructorData() {
        instructorLoadError = null;
try {
  instructorProfile = await apiJson("/api/instructors/me/profile");
} catch (error) {
  instructorProfile = null;
  instructorLoadError ||= error.message;
}
        const assignments = await apiJson("/api/instructors/me/courses");
        instructorCourses = Array.isArray(assignments) ? assignments : [];

        const moduleGrants = await apiJson("/api/instructors/me/modules");
        instructorModules = (Array.isArray(moduleGrants) ? moduleGrants : []).map(module => ({
          id: module.moduleId ?? module.id,
          name: module.moduleName ?? module.name,
          moduleOrder: module.moduleOrder
        })).sort((a, b) => Number(a.moduleOrder || 0) - Number(b.moduleOrder || 0));

        const lessonResults = await Promise.all(instructorModules.map(async module => {
          try {
            const rows = await apiJson("/api/lessons/module/" + module.id);
            return Array.isArray(rows) ? rows : [];
          } catch (error) {
            instructorLoadError ||= error.message;
            return [];
          }
        }));
        instructorLessons = lessonResults.flat();

        const assignmentResults = await Promise.all(instructorLessons.map(async lesson => {
          try {
            const result = await apiJson("/api/assignments/lessons/" + lesson.id);
            return Array.isArray(result) ? result : result ? [result] : [];
          } catch (error) {
            instructorLoadError ||= error.message;
            return [];
          }
        }));
        instructorAssignmentRows = assignmentResults.flat();
const statusEntries = await Promise.all(
  instructorAssignmentRows
    .map(async item => {
      try {
        const students = await apiJson(
          `/api/instructors/me/assignments/${Number(item.id)}/students`
        );

        return [item.id, Array.isArray(students) ? students : []];
      } catch (error) {
        instructorLoadError ||= error.message;
        return [item.id, []];
      }
    })
);

instructorAssignmentStatuses = Object.fromEntries(statusEntries);

        const [
          enrollmentResults,
          progressResult,
          pendingResult,
          classSessionResult,
          supportSessionResult
        ] = await Promise.all([
          Promise.all(instructorCourses.map(async course => {
            try {
              return await apiJson("/api/enrollments/course/" + course.courseId);
            } catch (error) {
              instructorLoadError ||= error.message;
              return [];
            }
          })),
          apiJson("/api/instructors/me/progress").catch(error => {
            instructorLoadError ||= error.message;
            return [];
          }),
          apiJson("/api/instructors/me/assignment-submissions/pending").catch(error => {
            instructorLoadError ||= error.message;
            return [];
          }),
          apiJson("/api/instructors/me/class-sessions").catch(error => {
            instructorLoadError ||= error.message;
            return [];
          }),
          apiJson("/api/instructors/me/support-sessions").catch(error => {
            instructorLoadError ||= error.message;
            return [];
          })
        ]);

        instructorEnrollments = enrollmentResults.flat();
        instructorProgressRows = Array.isArray(progressResult) ? progressResult : [];
        instructorPendingSubmissions = Array.isArray(pendingResult) ? pendingResult : [];
        instructorClassSessions = Array.isArray(classSessionResult) ? classSessionResult : [];
        instructorSupportSessions = Array.isArray(supportSessionResult) ? supportSessionResult : [];

        const rosterResults = await Promise.all(instructorClassSessions.map(async session => {
          try {
            const rows = await apiJson(
              "/api/instructors/me/class-sessions/" + session.id + "/roster"
            );
            return [session.id, Array.isArray(rows) ? rows : []];
          } catch (error) {
            instructorLoadError ||= error.message;
            return [session.id, []];
          }
        }));
        instructorRostersBySession = Object.fromEntries(rosterResults);
      }

      function adminOptions(items, valueKey, labelFn, selectedValue = "") {
        return items.map(item => `
          <option value="${esc(item[valueKey])}"
            ${String(item[valueKey]) === String(selectedValue) ? "selected" : ""}>
            ${esc(labelFn(item))}
          </option>
        `).join("");
      }
function studentAccountActions(studentId) {
  return `<div class="student-account-actions">
    <button type="button" class="btn light" data-student-setup-email="${esc(studentId)}">Send / resend setup email</button>
    <button type="button" class="btn light" data-student-set-password="${esc(studentId)}">Set password (test / recovery)</button>
    <button type="button" class="btn danger" data-delete-student="${esc(studentId)}">Delete student</button>
  </div>`;
}
function adminStudentsPage() {
  if (!isAdmin) return overview();

  const filtered = adminStudentFilterSelected ? adminStudents.filter(student => (!adminStudentsCourseId && !adminStudentsBatchId) || (adminStudentEnrollments[student.id] || []).some(row => (!adminStudentsCourseId || String(row.courseId) === String(adminStudentsCourseId)) &&
    (!adminStudentsBatchId || String(row.batchId) === String(adminStudentsBatchId)))) : [];

  return `
    <div class="workspace-title">
      <div>
        <h1>Students</h1>
        <p>Enrolled courses and learning progress.</p>${studentOnboardingForm()}
      </div>
    </div>

    <div class="admin-filters">
      <label class="field">Course
        <select id="admin-students-course"
                >
          <option value="choose" ${adminStudentFilterSelected?"":"selected"} disabled>Choose course / all students</option><option value="" ${adminStudentFilterSelected&&!adminStudentsCourseId?"selected":""}>All students</option>
          ${adminOptions(
            activeCurriculumCourses(),
            "id",
            course => course.name,
            adminStudentsCourseId
          )}
        </select>
      </label>
      <label class="field">Batch<select id="admin-students-batch"><option value="">All batches</option>${adminOptions(activeCurriculumBatches().filter(b=>!adminStudentsCourseId||String(b.courseId)===String(adminStudentsCourseId)),"id",b=>b.name,adminStudentsBatchId)}</select></label>
      <span class="label">${filtered.length} students</span>
    </div>

    ${adminEnrollmentDirectoryError && (adminStudentsCourseId || adminStudentsBatchId) ? `<p class="empty">Enrollment filter unavailable: ${esc(adminEnrollmentDirectoryError)}</p>` : ""}
    ${adminProgressError
      ? `<p class="empty">Progress unavailable: ${esc(adminProgressError)}</p>`
      : ""}

    <section class="student-performance-grid">
      ${filtered.map(student => {
        const progress = adminStudentProgress.filter(row =>
          String(row.studentId) === String(student.id) &&
          (!adminStudentsCourseId ||
            String(row.courseId) === String(adminStudentsCourseId))
        );

        return `
          <article class="student-performance-card">
            ${accountAvatar(student.email, student.fullName)}
            <h3>${esc(student.fullName)}</h3>
            <p class="student-meta">${esc(student.email)}</p>${directoryEditForm("students",student)}${studentBatchEditor(student)}

            ${adminProgressError
              ? `<p class="muted">Progress unavailable. ${(adminStudentEnrollments[student.id]||[]).map(e=>esc(e.courseName)+" · "+esc(e.batchName||"Batch not assigned")).join(" / ")||"No enrollment found"}.</p>`
              : progress.length
                ? progress.map(row => `
                    <div class="admin-subsection">
                      <strong>${esc(row.courseName)}</strong>
                      <p class="student-meta">
                        ${esc(row.batchName || "Batch not assigned")}
                      </p>

                      <div class="student-performance-stats">
                        <div>
                          <small>Problem solving</small>
                          <strong>
                            ${esc(row.acceptedAssignments ?? 0)}
                            / ${esc(row.releasedAssignments ?? 0)}
                          </strong>
                        </div>
                        <div>
                          <small>Completion</small>
                          <strong>
                            ${esc(row.assignmentCompletionPercent ?? 0)}%
                          </strong>
                        </div>
                        <div>
                          <small>Coding streak</small>
                          <strong>${esc(row.problemStreak ?? 0)} days</strong>
                        </div>
                        <div>
                          <small>Class streak</small>
                          <strong>
                            ${esc(row.attendanceStreak ?? 0)} classes
                          </strong>
                        </div>
                      </div>

                      <p class="muted">
                        Attendance: ${esc(row.attendancePercent ?? 0)}%
                      </p>

                      <button class="btn gray" type="button"
                              data-remove-enrollment="${esc(student.id)}"
                              data-course-id="${esc(row.courseId)}">
                        Remove enrollment
                      </button>
                    </div>
                  `).join("")
                : `<p class="muted">No course enrollment.</p>`}

            <p><strong>Permitted modules:</strong> ${esc(adminGrantableModules.filter(m=>(adminStudentModuleGrants[student.id]||[]).includes(Number(m.id))).map(m=>m.name).join(", ")||"None")}</p>
            <button class="btn light" type="button" data-admin-student="${esc(student.id)}">
              View student dashboard
            </button>
            <button class="btn gray" type="button"
                    data-remove-all-enrollments="${esc(student.id)}">
              Remove all enrollments
            </button>
            ${studentAccountActions(student.id)}

          </article>
        `;
      }).join("") ||
        `<p class="empty">${adminStudentFilterSelected?"No students match this selection.":"Choose a course or All students to display the directory."}</p>`}
    </section>
  `;
}

async function loadAdminInstructorDirectory() {
  adminInstructorDirectoryLoading = true;
  adminInstructorDirectoryError = null;

  try {
    const [coursePairs, batchGroups] = await Promise.all([
      Promise.all(adminInstructors.map(async instructor => {
        const rows = await apiJson(
          `/api/instructors/${Number(instructor.id)}/courses`
        );
        return [
          String(instructor.id),
          Array.isArray(rows) ? rows : []
        ];
      })),

      Promise.all(adminBatches.map(async batch => {
        const rows = await apiJson(
          `/api/batches/${Number(batch.id)}/instructors`
        );
        return (Array.isArray(rows) ? rows : []).map(row => ({
          ...row,
          courseId: batch.courseId,
          courseName: batch.courseName
        }));
      }))
    ]);

    adminInstructorCoursesById = Object.fromEntries(coursePairs);
    adminInstructorBatchRows = batchGroups.flat();
  } catch (error) {
    adminInstructorDirectoryError = error.message;
  } finally {
    adminInstructorDirectoryLoading = false;
    adminInstructorDirectoryLoaded = true;
    render();
  }
}

function adminInstructorsPage() {
  if (!isAdmin) return overview();

  const batches = activeCurriculumBatches().filter(batch =>
    !adminInstructorsCourseId ||
    String(batch.courseId) === String(adminInstructorsCourseId)
  );

  const filtered = adminInstructorFilterSelected ? adminInstructors.filter(instructor => {
    const courses =
      adminInstructorCoursesById[String(instructor.id)] || [];

    const assignedBatches = adminInstructorBatchRows.filter(row =>
      String(row.instructorId) === String(instructor.id)
    );

    return (
      (!adminInstructorsCourseId || courses.some(row =>
        String(row.courseId) === String(adminInstructorsCourseId)
      ) || assignedBatches.some(row=>String(row.courseId)===String(adminInstructorsCourseId)) ||
      (String(mainCurriculumCourse()?.id)===String(adminInstructorsCourseId) && (adminInstructorModuleGrants[instructor.id]||[]).length>0)) &&
      (!adminInstructorsBatchId || assignedBatches.some(row =>
        String(row.batchId) === String(adminInstructorsBatchId)
      ))
    );
  }) : [];

  return `
    <div class="workspace-title">
      <div>
        <h1>Instructors</h1>
        <p>Course and batch assignments.</p><details><summary>Add instructor</summary><form data-admin-action="instructor"><label class="field">Full name<input name="fullName" required maxlength="120"></label><label class="field">Email<input name="email" type="email" required maxlength="150"></label><label><input type="checkbox" name="sendSetup" checked> Send setup email after creation</label><button class="btn">Create instructor</button></form></details>
      </div>
    </div>

    <div class="admin-filters">
      <label class="field">Course
        <select id="admin-instructors-course">
          <option value="choose" ${adminInstructorFilterSelected?"":"selected"} disabled>Choose course / all instructors</option><option value="" ${adminInstructorFilterSelected&&!adminInstructorsCourseId?"selected":""}>All instructors</option>
          ${adminOptions(
            activeCurriculumCourses(),
            "id",
            course => course.name,
            adminInstructorsCourseId
          )}
        </select>
      </label>

      <label class="field">Batch
        <select id="admin-instructors-batch">
          <option value="">All batches</option>
          ${adminOptions(
            batches,
            "id",
            batch => batch.name,
            adminInstructorsBatchId
          )}
        </select>
      </label>

      <span class="label">${filtered.length} instructors</span>
    </div>

    ${adminInstructorDirectoryLoading
      ? `<p class="empty">Loading instructor assignments…</p>`
      : adminInstructorDirectoryError
        ? `<p class="empty">
             Could not load instructor assignments:
             ${esc(adminInstructorDirectoryError)}
           </p>`
        : `
          <section class="student-performance-grid">
            ${filtered.map(instructor => {
              const courses =
                adminInstructorCoursesById[String(instructor.id)] || [];

              const assignedBatches = adminInstructorBatchRows.filter(row =>
                String(row.instructorId) === String(instructor.id)
              );

              return `
                <article class="student-performance-card">
                  ${accountAvatar(instructor.email, instructor.fullName || instructor.name)}
                  <h3>${esc(
                    instructor.fullName ||
                    instructor.name ||
                    instructor.email
                  )}</h3>

                  <p class="student-meta">
                    ${esc(instructor.email)}
                  </p>

                  ${directoryEditForm("instructors",instructor)}${instructorBatchEditor(instructor,assignedBatches)}
                  <p><strong>Courses:</strong></p>

                  ${courses.length
                    ? courses.map(row => `
                        <div class="access-row">
                          <span>${esc(row.courseName)}</span>

                          <button class="btn gray"
                                  type="button"
                                  data-unassign-course="${esc(row.courseId)}"
                                  data-instructor-id="${esc(instructor.id)}">
                            Remove course
                          </button>
                        </div>
                      `).join("")
                    : `<p class="muted">None assigned</p>`}

                  <p><strong>Teaching modules:</strong> ${esc(adminGrantableModules.filter(m=>(adminInstructorModuleGrants[instructor.id]||[]).includes(Number(m.id))).map(m=>m.name).join(", ")||"None")}</p><p><strong>Batches:</strong></p>

                  ${assignedBatches.length
                    ? assignedBatches.map(row => `
                        <div class="access-row">
                          <span>${esc(row.batchName)}</span>

                          <button class="btn gray"
                                  type="button"
                                  data-unassign-batch="${esc(row.batchId)}"
                                  data-instructor-id="${esc(instructor.id)}">
                            Remove batch
                          </button>
                        </div>
                      `).join("")
                    : `<p class="muted">None assigned</p>`}

                  <button class="btn light" type="button" data-instructor-preview="${esc(instructor.id)}">
                    View instructor workspace
                  </button>
                  <div class="actions"><button class="btn light" type="button" data-instructor-setup-email="${esc(instructor.id)}">Send / resend setup email</button>
                  <button class="btn light" type="button" data-instructor-set-password="${esc(instructor.id)}">Set password (test / recovery)</button></div>
                  <button class="btn gray"
                          type="button"
                          data-delete-instructor="${esc(instructor.id)}">
                    Delete instructor
                  </button>
                </article>
              `;
            }).join("") ||
              `<p class="empty">${adminInstructorFilterSelected?"No instructors match these filters.":"Choose a course or All instructors to display the directory."}</p>`}
          </section>
        `}
  `;
}
      function adminInstructorPreview() {
        if (!isAdmin) return overview();
        const instructor = adminInstructors.find(item => String(item.id) === String(adminInstructorPreviewId));
        if (!instructor) return title("Instructor", "This account is no longer available.");
        const courses = adminInstructorCoursesById[String(instructor.id)] || [];
        const batches = adminInstructorBatchRows.filter(item => String(item.instructorId) === String(instructor.id));
        const sessions = adminClassSessions.filter(item => String(item.instructorId) === String(instructor.id));
        return `<div class="workspace-title"><div><span class="curriculum-kicker">ADMIN VIEW · INSTRUCTOR</span>
          ${accountAvatar(instructor.email, instructor.fullName || instructor.name, true)}
          <h1>${esc(instructor.fullName || instructor.name || instructor.email)}</h1>
          <p>${esc(instructor.email)}</p></div></div>
          <section class="panel pad"><h2>Edit instructor profile</h2>
            <form data-admin-instructor-profile="${esc(instructor.id)}" class="form-grid">
              <label class="field">Full name<input name="fullName" maxlength="120" value="${esc(adminInstructorProfile?.fullName || instructor.fullName || "")}"></label>
              <label class="field">Phone<input name="phoneNumber" maxlength="30" value="${esc(adminInstructorProfile?.phoneNumber || "")}"></label>
              <label class="field">Qualification<input name="qualification" maxlength="160" value="${esc(adminInstructorProfile?.qualification || "")}"></label>
              <label class="field">Specialization<input name="specialization" maxlength="160" value="${esc(adminInstructorProfile?.specialization || "")}"></label>
              <label class="field">Years of experience<input name="experienceYears" type="number" min="0" max="80" value="${esc(adminInstructorProfile?.experienceYears ?? "")}"></label>
              <label class="field">About<textarea name="bio" maxlength="1000">${esc(adminInstructorProfile?.bio || "")}</textarea></label>
              <button class="btn" type="submit">Save instructor details</button>
            </form>
          </section>
          <section class="admin-metric-grid">
            <article class="admin-metric"><span>Courses assigned</span><strong>${courses.length}</strong></article>
            <article class="admin-metric"><span>Batches assigned</span><strong>${batches.length}</strong></article>
            <article class="admin-metric"><span>Scheduled classes</span><strong>${sessions.length}</strong></article>
          </section>
          <section class="panel pad"><h2>Teaching modules</h2>${moduleAccessEditor("instructor",instructor.id)}</section>
          <section class="panel pad"><h2>Assign instructor</h2><form data-detail-instructor-batch="${esc(instructor.id)}" class="form-grid"><label class="field">Batch<select name="batchId" required><option value="">Select batch</option>${adminOptions(activeCurriculumBatches(),"id",b=>b.name+" · "+b.courseName)}</select></label><button class="btn">Assign batch</button></form><form data-detail-instructor-course="${esc(instructor.id)}" class="form-grid"><label class="field">Course<select name="courseId" required><option value="">Select course</option>${adminOptions(activeCurriculumCourses(),"id",c=>c.name)}</select></label><button class="btn light">Assign course</button></form></section>
          <section class="panel pad"><h2>Scheduled classes</h2>${sessions.map(x=>`<p>${esc(x.lessonTitle||x.title||"Class")} · ${esc(x.batchName||"")} · ${esc(x.startsAt||"")} · ${esc(x.status||"")}</p>`).join("")||'<p class="empty">No classes scheduled.</p>'}</section>
          <section class="panel pad"><h2>Assigned courses</h2>
            ${courses.map(item => `<p>${esc(item.courseName)}</p>`).join("") || '<p class="empty">None assigned.</p>'}
            <h2>Batches</h2>${batches.map(item => `<p>${esc(item.batchName)}</p>`).join("") || '<p class="empty">None assigned.</p>'}
            <div class="actions"><button class="btn light" data-page="adminInstructors">Manage assignments</button>
              <button class="btn light" data-page="adminBatches">Manage batches</button></div>
          </section>`;
      }

function adminBatchesPage() {
  if (!isAdmin) return overview();
  const courses = activeCurriculumCourses();
  const batches = activeCurriculumBatches();
  return title("Batches","Create batches, assign instructors and manage student enrolments.") + `<h2 class="section-heading" id="admin-batches">Batch and instructor assignments</h2>
            <div class="quick-grid">
              <section class="panel pad">
                <h3>Create a course batch</h3>
                <form data-admin-action="batch">
                  <label class="field">Course<select name="courseId" required>${adminOptions(courses, "id", course => course.name)}</select></label>
                  <label class="field">Batch name<input name="name" required maxlength="100" placeholder="Morning Batch"></label>
                  <label class="field">Batch code<input name="code" required maxlength="40" placeholder="MORNING-01"></label>
                  <button class="btn" type="submit">Create batch</button>
                </form>
              </section>
              <section class="panel pad">
                <h3>Assign instructor to batch</h3>
                <form data-admin-action="batch-instructor">
                  <label class="field">Batch<select name="batchId" id="admin-instructor-batch" required><option value="">${batches.length?"Choose batch":"Create a batch first"}</option>${adminOptions(batches, "id", batch => `${batch.name} · ${batch.courseName || "Course"}`)}</select></label>
                  <label class="field">Instructor<select name="instructorId" required><option value="">Choose an instructor</option>${adminOptions(adminInstructors, "id", instructor => instructor.email)}</select></label>
                  <button class="btn" type="submit" ${batches.length?"":"disabled"}>Assign instructor</button>
                </form>
                <button class="btn light" type="button" data-load-batch-instructors>View assigned instructors</button>
                <div id="admin-batch-instructor-list" class="admin-subsection">
                  ${adminBatchInstructors.map(item => `<p>${esc(item.instructorEmail)} · ${esc(item.batchName)}</p>`).join("") || '<small class="muted">Select a batch, then load its instructors.</small>'}
                </div>
              </section>
              <section class="panel pad">
                <h3>Existing batches</h3>
                ${adminBatchLoadError?`<p class="empty">Could not load batches: ${esc(adminBatchLoadError)}</p>`:""}
                ${batches.map(batch => `<div class="admin-subsection"><div class="access-row"><div><strong>${esc(batch.name)}</strong><small>${esc(batch.code)} · ${esc(batch.courseName||"Course")}</small></div><button class="btn gray" type="button" data-delete-batch="${esc(batch.id)}">Delete batch</button></div><details><summary>Edit batch</summary><form data-directory-edit-batch="${esc(batch.id)}"><label class="field">Name<input name="name" maxlength="100" required value="${esc(batch.name)}"></label><label class="field">Code<input name="code" maxlength="40" required value="${esc(batch.code)}"></label><button class="btn">Save batch details</button></form></details></div>`).join("") || '<p class="empty">No batches yet.</p>'}
              </section>
              
            </div>

            <section class="panel pad admin-subsection">
              <div class="row"><div><h3>View enrollments by course</h3><p class="muted">Choose a course to view only its enrolled learners.</p></div></div>
              <div class="admin-filters">
                <label class="field">Course<select id="admin-enrollment-view-course"><option value="">Choose a course</option>${adminOptions(courses, "id", course => course.name, adminEnrollmentViewCourseId)}</select></label>
                <button class="btn light" type="button" data-admin-load-enrollments>View course enrollments →</button>
              </div>
              <div class="admin-table-wrap">
                <table class="admin-table"><thead><tr><th>Student</th><th>Email</th><th>Course</th><th>Enrollment ID</th><th>Assign batch</th></tr></thead>
                  <tbody>${adminCourseEnrollments.map(enrollment => {
                    const courseBatches = batches.filter(batch => String(batch.courseId) === String(enrollment.courseId));
                    return `<tr><td>${esc(enrollment.studentName)}</td><td>${esc(enrollment.studentEmail || "")}</td><td>${esc(enrollment.courseName)}</td><td>${esc(enrollment.id)}</td><td><form data-admin-enrollment-batch="${esc(enrollment.id)}" class="row"><select name="batchId" required><option value="">Select batch</option>${adminOptions(courseBatches, "id", batch => batch.name, enrollment.batchId)}</select><button class="btn light" type="submit">Save</button></form></td></tr>`;
                  }).join("") || '<tr><td colspan="5">Choose a course and view its enrollments.</td></tr>'}</tbody>
                </table>
              </div>
            </section>
`;
}
function adminAttendancePage() {
  if (!isAdmin) return overview();
  return title("Attendance","Record student attendance by lesson.") + `<section class="panel pad"><form data-admin-action="attendance" class="form-grid"><label class="field">Lesson<select name="lessonId" required>${adminOptions(mainCurriculumModules().flatMap(moduleLessons),"id",l=>l.moduleName+" · "+l.title)}</select></label><label class="field">Student<select name="studentId" required>${adminOptions(adminStudents,"id",s=>s.fullName)}</select></label><label class="field">Status<select name="status"><option>PRESENT</option><option>ABSENT</option></select></label><button class="btn">Save attendance</button></form></section>`;
}
      function manage() {
        if (!staff()) return overview();
        if (isInstructor) {
          return title("Instructor workspace", "Your access is limited to courses assigned to your instructor account.") +
            instructorCourseCards() +
            `<div class="actions"><button class="btn" data-page="classroom">Upcoming lessons</button><button class="btn light" data-page="curriculum">Courses &amp; curriculum</button><button class="btn light" data-page="assignments">Assignments</button></div>`;
        }

        return adminBatchesPage();
      }

      const desktopSidebar = document.createElement("aside");
      desktopSidebar.className = "academy-sidebar";
      desktopSidebar.setAttribute("aria-label", "Academy navigation");

      desktopSidebar.innerHTML = `
       <div class="brand sidebar-brand">
    <span class="logo">&lt;/&gt;</span>
    <div>
        <b>CODRAX</b>
        <small>ACADEMY</small>
    </div>
</div>
        <div class="sidebar-caption">WORKSPACE</div>

        <button data-page="home">${icon("home")} Home</button>
        <button data-page="classroom">${icon("play")} Classroom</button>
        <button data-page="curriculum">${icon("book")} Courses &amp; curriculum</button>
        <button data-page="assignments">${icon("check")} Assignments</button>
        <button data-page="activity">${icon("calendar")} Activity & reminders</button>
        ${isAdmin ? `
  <div class="sidebar-caption">ACADEMY DIRECTORY</div>
  <button data-page="adminStudents">${icon("user")} Students</button>
  <button data-page="adminInstructors">${icon("book")} Instructors</button>
  <button data-page="adminBatches">${icon("calendar")} Batches</button>
  <button data-page="adminAttendance">${icon("check")} Attendance</button>

` : ""}
        <button data-page="progress" data-student-hide-progress>${icon("chart")} My performance</button>

        <div class="sidebar-caption">PERSONAL GUIDANCE</div>

        <button data-page="support">${icon("help")} TA &amp; mentor support</button>
        <button data-page="account">${icon("user")} My profile</button>
        <button data-page="manage" data-staff hidden>
          ${icon("book")} Manage classroom
        </button>

        <div class="sidebar-bottom">
          <div class="sidebar-support-icon">${icon("help")}</div>
          <strong>A little help goes a long way.</strong>
          <p>Your next question could unlock your next step.</p>
          <button class="btn" data-page="support">Talk to Codrax ${icon("arrow")}</button>
        </div>
      `;

      document.body.prepend(desktopSidebar);

      function activityPage() {
        const sessions=(isAdmin?adminClassSessions:isInstructor?instructorClassSessions:backendClassSessions).filter(s=>s.status==="UPCOMING"||s.status==="LIVE");
        const cards=[];
        if(isStudent){
          backendAssignments.filter(a=>!backendSubmissions.some(s=>String(s.assignmentId)===String(a.id))).forEach(a=>cards.push({title:a.title,detail:"Assignment ready for submission",page:"assignments"}));
          backendSubmissions.filter(r=>r.status!=="SUBMITTED").forEach(r=>cards.push({title:r.assignmentTitle,detail:r.status==="ACCEPTED"?"Accepted"+(r.awardedPoints!=null?` · ${r.awardedPoints}/${r.maxPoints} marks`:""):"Needs changes",page:"assignments"}));
        } else {
          const pending=isAdmin?adminPendingSubmissions:instructorPendingSubmissions;
          if(pending.length)cards.push({title:`${pending.length} submissions awaiting evaluation`,detail:"Review work and provide feedback",page:"assignments"});
        }
        sessions.forEach(x=>cards.push({title:x.lessonTitle,detail:`${x.status==="LIVE"?"Live now":"Upcoming"} · ${sessionDateTime(x)}`,page:"classroom"}));
        return `<div class="workspace-title"><div><h1>Activity & reminders</h1><p>Current assignments, reviews and scheduled classes from your academy records.</p></div><button class="btn light" data-refresh-activity>Refresh</button></div><div class="student-performance-grid">${cards.slice(0,100).map(c=>`<article class="student-performance-card"><h3>${esc(c.title)}</h3><p>${esc(c.detail)}</p><button class="btn light" data-page="${esc(c.page)}">Open</button></article>`).join("")||'<p class="empty">No current reminders.</p>'}</div>`;
      }
      function render() {
        if (
  isAdmin &&
  (page === "adminInstructors" || page === "instructorPreview") &&
  !adminInstructorDirectoryLoaded &&
  !adminInstructorDirectoryLoading
) {
  void loadAdminInstructorDirectory();
}

document.querySelectorAll("[data-admin-only]").forEach(element => {
  element.hidden = !isAdmin;
});
        document.querySelectorAll("[data-staff]").forEach(button => {
          button.hidden = !staff() || (isAdmin && button.dataset.page === "manage");
        });
        document.querySelectorAll("[data-student-hide-progress]").forEach(button => {
          button.hidden = !isStudent && !isAdmin;
        });

        const attendanceStreak = backendStreaks?.attendance?.current;
        const problemStreak = backendStreaks?.coding?.current;
        const learningChip = $("#header-learning-streak"); if(learningChip) learningChip.textContent=backendStreaks?.learning?.current ?? "—";
        $("#header-attendance-streak").textContent = Number.isFinite(Number(attendanceStreak))
          ? Number(attendanceStreak) : "—";
        $("#header-problem-streak").textContent = Number.isFinite(Number(problemStreak))
          ? Number(problemStreak) : "—";
       $(".header-streaks").hidden = !isStudent;

        const batchNames = [...new Set((isStudent ? backendEnrollments : isInstructor ? instructorEnrollments : adminBatches).map(b=>b.batchName || (isAdmin?b.name:"")).filter(Boolean))];
        $("#header-batch").textContent = isAdmin ? "Admin workspace" : batchNames.join(" · ") || "No batch assigned";
        if (!dashboardReady) {
          $("#screen").innerHTML = `<section class="panel pad"><h1>${dashboardLoadError?"Dashboard unavailable":"Loading your dashboard…"}</h1>${dashboardLoadError?`<p>${esc(dashboardLoadError)}</p><button class="btn" data-retry-dashboard>Retry</button>`:"<p>Retrieving your account and academy records.</p>"}</section>`;
          return;
        }

        const screens = {
          activity: activityPage,
          home: overview,
          classroom: classroomPage,
          curriculum,
          assignments,
          progress,
          support,
          account,
          manage: isAdmin ? adminBatchesPage : manage,
          studentDetail: adminStudentDetail,
          adminStudents: adminStudentsPage,
          adminBatches: adminBatchesPage,
          adminAttendance: adminAttendancePage,
          adminInstructors: adminInstructorsPage,
          instructorPreview: adminInstructorPreview,
        };

        $("#screen").innerHTML = (screens[page] || overview)();
        if (page !== "home") {
          const back = document.createElement("button");
          back.type = "button";
          back.className = "btn light workspace-back";
          back.setAttribute("data-go-back", "");
          back.textContent = "← Back";
          $("#screen").prepend(back);
        }
        renderBulkAssignmentFields($("#bulk-assignment-count")?.value || 1);
        void hydratePhotos();

        document.querySelectorAll(
          ".academy-sidebar [data-page], .subnav [data-page], .drawer [data-page]"
        ).forEach(button => {
          const active = button.dataset.page === page;
          button.classList.toggle("active", active);
          if (active) button.setAttribute("aria-current", "page");
          else button.removeAttribute("aria-current");
        });
      }

      function drawer(open) {
        $("#drawer").hidden = !open;
        $("#overlay").hidden = !open;
        $("#menu-open").setAttribute("aria-expanded", String(open));
        document.body.style.overflow = open ? "hidden" : "";

        if (open) $("#menu-close").focus();
        else if ($("#menu-open").getClientRects().length) $("#menu-open").focus();
      }

      function navigate(next) {
        if (next !== page) pageHistory.push(page);
        page = next;
        drawer(false);
        render();
        $("#main").focus();
      }

      $("#menu-open").onclick = () => drawer(true);
      $("#menu-close").onclick = () => drawer(false);
      $("#overlay").onclick = () => drawer(false);

      $("#drawer").addEventListener("keydown", event => {
        if (event.key === "Escape") {
          drawer(false);
          return;
        }

        if (event.key !== "Tab") return;

        const buttons = [...$("#drawer").querySelectorAll("button")]
          .filter(button => !button.hidden && button.getClientRects().length);

        const first = buttons[0];
        const last = buttons[buttons.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });

      window.matchMedia("(min-width:1101px)").addEventListener("change", event => {
        if (event.matches && !$("#drawer").hidden) {
          drawer(false);
          $("#main").focus();
        }
      });

document.addEventListener("change", event => {
  if (event.target.id === "bulk-assignment-count") {
    renderBulkAssignmentFields(event.target.value);
    return;
  }
  if (isAdmin && event.target.id === "admin-curriculum-course") {
    adminCurriculumCourseId = event.target.value;
    render();
    return;
  }
  if (isAdmin && event.target.id === "admin-students-course") {
  adminStudentFilterSelected = true;
  adminStudentsCourseId = event.target.value;
  adminStudentsBatchId = "";
  render();
  return;
}

if (isAdmin && event.target.id === "admin-students-batch") { adminStudentFilterSelected=true; adminStudentsBatchId=event.target.value; render(); return; }
if (isAdmin && event.target.id === "admin-instructors-course") {
  adminInstructorFilterSelected = true;
  adminInstructorsCourseId = event.target.value;
  adminInstructorsBatchId = "";
  render();
  return;
}

if (isAdmin && event.target.id === "admin-instructors-batch") {
  adminInstructorFilterSelected = true;
  adminInstructorsBatchId = event.target.value;
  render();
  return;
}
  if (event.target.id === "admin-class-session-batch" && isAdmin) {
    adminClassSessionBatchId = event.target.value;
    adminClassSessionInstructors = [];
    if (!adminClassSessionBatchId) {
      render();
      return;
    }
    apiJson(`/api/batches/${Number(adminClassSessionBatchId)}/instructors`)
      .then(instructors => {
        adminClassSessionInstructors = Array.isArray(instructors) ? instructors : [];
        render();
      })
      .catch(error => {
        adminClassSessionInstructors = [];
        render();
        toast("Could not load assigned instructors: " + error.message);
      });
    return;
  }

  if (event.target.id === "admin-performance-course") {
    adminPerformanceCourseId = event.target.value;
    adminPerformanceBatchId = "";
    render();
    return;
  }
  if (event.target.id === "admin-performance-batch") {
    adminPerformanceBatchId = event.target.value;
    render();
    return;
  }
  if (event.target.id === "admin-class-course") {
    adminEnrollmentCourseId = event.target.value;
    adminEnrollmentBatchId = "";
    render();
    return;
  }
  if (event.target.id === "admin-class-batch") {
    adminEnrollmentBatchId = event.target.value;
    render();
    return;
  }
  if (event.target.id === "admin-enrollment-view-course") {
    adminEnrollmentViewCourseId = event.target.value;
    return;
  }

  if (event.target.id === "admin-access-student" && staff()) {
    accessStudent = event.target.value;
    render();
    return;
  }
  if (event.target.id === "admin-module-student" && isAdmin) {
    adminModuleStudentId = event.target.value;
    render();
    return;
  }
  if (event.target.id === "admin-module-instructor" && isAdmin) {
    adminModuleInstructorId = event.target.value;
    render();
    return;
  }
  const moduleAccessForm = event.target.closest("form[data-module-access]");
  if (moduleAccessForm && isAdmin) {
    if (event.target.matches("[data-module-all]")) {
      moduleAccessForm.querySelectorAll("[data-module-choice]").forEach(input => {
        input.checked = event.target.checked;
      });
      return;
    }
    if (event.target.matches("[data-module-choice]")) {
      const choices = [...moduleAccessForm.querySelectorAll("[data-module-choice]")];
      const all = moduleAccessForm.querySelector("[data-module-all]");
      if (all) all.checked = choices.length > 0 && choices.every(input => input.checked);
      return;
    }
  }
  if (event.target.id === "access-student") {
    accessStudent = event.target.value;
    renderAccessControls();
    return;
  }

  const checkbox = event.target.closest("[data-resource]");
  if (!checkbox || !staff()) return;

  const { student, lesson, resource } = checkbox.dataset;

  db.access[student] ||= {};
  db.access[student][lesson] ||= { live: true, recording: true };
  db.access[student][lesson][resource] = checkbox.checked;

  save();
  renderAccessControls();
  toast("Student access updated in this browser.");
});
      document.addEventListener("keydown", event => {
        if (event.key !== "Tab" || !event.target.matches("textarea.code-editor")) return;
        event.preventDefault();
        const editor = event.target;
        const start = editor.selectionStart;
        editor.setRangeText("    ", start, editor.selectionEnd, "end");
      });
      document.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button) return;
        if(button.hasAttribute("data-retry-dashboard")) { void startDashboard();return; }
        if(button.hasAttribute("data-refresh-activity")) { void startDashboard();return; }
        if (button.hasAttribute("data-performance-export") && isAdmin) {
          if(adminProgressError) return;
          const rows=adminStudentProgress.filter(item => (!adminPerformanceCourseId || String(item.courseId)===String(adminPerformanceCourseId)) && (!adminPerformanceBatchId || String(item.batchId)===String(adminPerformanceBatchId)));
          const columns=[["Student","studentName"],["Email","studentEmail"],["Course","courseName"],["Batch","batchName"],["Attendance %","attendancePercent"],["Assignment completion %","assignmentCompletionPercent"],["Accepted","acceptedAssignments"],["Released","releasedAssignments"],["Coding days","problemStreak"],["Class streak","attendanceStreak"]];
          const cell=v=>{let value=String(v??"");if(/^\s*[=+@-]|^[\t\r\n]/.test(value))value="'"+value;return '"'+value.replaceAll('"','""')+'"';};
          const csv=[columns.map(c=>cell(c[0])).join(","),...rows.map(r=>columns.map(c=>cell(r[c[1]])).join(","))].join("\r\n");
          const url=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"})); const a=document.createElement("a");a.href=url;a.download="Codrax-Student-Performance.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Report exported. Keep student information private.");return;
        }
        if (isAdmin && (button.hasAttribute("data-delete-module") || button.hasAttribute("data-delete-lesson") || button.hasAttribute("data-delete-assignment") || button.hasAttribute("data-delete-batch") || button.hasAttribute("data-delete-class-session"))) {
          const kind = button.hasAttribute("data-delete-module") ? "module" : button.hasAttribute("data-delete-lesson") ? "lesson" : button.hasAttribute("data-delete-batch") ? "batch" : button.hasAttribute("data-delete-class-session") ? "classSession" : "assignment";
          const id = Number(button.dataset[`delete${kind[0].toUpperCase()}${kind.slice(1)}`]);
          if (!Number.isSafeInteger(id) || id <= 0) return;
          button.disabled = true;
          try {
            if (!await deleteWithAdminConfirmation(`/api/admin/${kind === "batch" ? "batches" : kind === "classSession" ? "class-sessions" : kind + "s"}/${id}`,
                kind === "assignment"
                  ? "Permanently delete this assignment AND all student submissions for it? This cannot be undone."
                  : `Permanently delete this ${kind === "classSession" ? "upcoming class" : kind}? Connected records may prevent deletion.`)) {
              button.disabled = false;
              return;
            }
            await loadAdminData();
            render();
            toast(`${kind} deleted.`);
          } catch (error) {
            button.disabled = false;
            toast(`Cannot delete ${kind}: ${error.message}`);
          }
          return;
        }
        if (button.hasAttribute("data-go-back")) {
          page = pageHistory.pop() || "home";
          render();
          $("#main").focus();
          return;
        }
        if (button.dataset.manageSection && isAdmin) {
          navigate("manage");
          document.getElementById(button.dataset.manageSection)?.scrollIntoView({ behavior: "smooth" });
          return;
        }
        if (button.dataset.instructorPreview && isAdmin) {
          adminInstructorPreviewId = button.dataset.instructorPreview;
          adminInstructorProfile = null;
          navigate("instructorPreview");
          try {
            adminInstructorProfile = await apiJson(`/api/admin/instructors/${Number(adminInstructorPreviewId)}/profile`);
            render();
          } catch (error) {
            toast("Could not load instructor profile: " + error.message);
          }
          return;
        }
        if (isAdmin) {
  let path = "";
  let message = "";
  let refreshInstructors = false;

  const studentId = Number(
    button.dataset.removeEnrollment ??
    button.dataset.removeAllEnrollments
  );
  const courseId = Number(button.dataset.courseId);
  const instructorId = Number(
    button.dataset.instructorId ??
    button.dataset.deleteInstructor
  );

  if (button.hasAttribute("data-remove-enrollment")) {
    if (!Number.isSafeInteger(studentId) ||
        !Number.isSafeInteger(courseId)) return;

    path = `/api/admin/enrollments/students/${studentId}/courses/${courseId}`;
    message = "Remove this student's enrollment in this course?";
  } else if (button.hasAttribute("data-remove-all-enrollments")) {
    if (!Number.isSafeInteger(studentId)) return;

    path = `/api/admin/enrollments/students/${studentId}`;
    message = "Remove ALL course enrollments for this student?";
  } else if (button.hasAttribute("data-unassign-course")) {
    if (!Number.isSafeInteger(instructorId) ||
        !Number.isSafeInteger(Number(button.dataset.unassignCourse))) return;

    path = `/api/instructors/${instructorId}/courses/${button.dataset.unassignCourse}`;
    message = "Remove this course from the instructor?";
    refreshInstructors = true;
  } else if (button.hasAttribute("data-unassign-batch")) {
    if (!Number.isSafeInteger(instructorId) ||
        !Number.isSafeInteger(Number(button.dataset.unassignBatch))) return;

    path = `/api/batches/${button.dataset.unassignBatch}/instructors/${instructorId}`;
    message = "Remove this batch from the instructor?";
    refreshInstructors = true;
  } else if (button.hasAttribute("data-delete-instructor")) {
    if (!Number.isSafeInteger(instructorId)) return;

    path = `/api/admin/instructors/${instructorId}`;
    message = "Permanently delete this instructor account?";
    refreshInstructors = true;
  }

  if (path) {
    button.disabled = true;

    try {
      if (!await deleteWithAdminConfirmation(path, message)) {
        button.disabled = false;
        return;
      }
      await loadAdminData();

      if (refreshInstructors) {
        adminInstructorDirectoryLoaded = false;
        await loadAdminInstructorDirectory();
      }

      render();
      toast("Change saved.");
    } catch (error) {
      button.disabled = false;
      toast(`Could not complete action: ${error.message}`);
    }

    return;
  }
}
if (isAdmin && (button.hasAttribute("data-instructor-setup-email") || button.hasAttribute("data-instructor-set-password"))) {
  const sending=button.hasAttribute("data-instructor-setup-email");
  const id=Number(sending?button.dataset.instructorSetupEmail:button.dataset.instructorSetPassword);
  const instructor=adminInstructors.find(item=>Number(item.id)===id);
  if(!instructor) return;
  button.disabled=true;
  try {
    if(sending) {
      if(!window.confirm("Send a new password setup link to "+instructor.email+"? Previous unused links will expire.")) return;
      await apiJson(`/api/admin/instructors/${id}/account/setup-email`,{method:"POST"});
      toast("Setup email sent. Ask the instructor to check inbox and spam.");
    } else {
      if(!window.confirm("Set a password for "+instructor.email+"? Use only for authorized recovery or testing.")) return;
      const password=await askMaskedPassword("Set instructor password","New password (8–72 characters)",8);
      if(password===null) return;
      await apiJson(`/api/admin/instructors/${id}/account/password`,{method:"PATCH",body:JSON.stringify({password})});
      toast("Password updated. Instructor can log in with the registered email.");
    }
  } catch(error) { toast("Account action failed: "+error.message); }
  finally {button.disabled=false;}
  return;
}
if (isAdmin && (button.hasAttribute("data-student-setup-email") || button.hasAttribute("data-student-set-password"))) {
  const sending=button.hasAttribute("data-student-setup-email");
  const id=Number(sending?button.dataset.studentSetupEmail:button.dataset.studentSetPassword);
  const student=adminStudents.find(s=>Number(s.id)===id);
  if(!student) return;
  button.disabled=true;
  try {
    if(sending) {
      if(!window.confirm("Send a new password setup link to "+student.email+"? Previous unused links will expire.")) return;
      await apiJson(`/api/admin/students/${id}/account/setup-email`,{method:"POST"});
      toast("Setup email sent. Ask the student to check their inbox and spam folder.");
    } else {
      if(!window.confirm("Set a new password for "+student.email+"? Use this for test accounts or authorized recovery only.")) return;
      const password=await askMaskedPassword("Set student password","New password (8–72 characters)",8);
      if(password===null) return;
      await apiJson(`/api/admin/students/${id}/account/password`,{method:"PATCH",body:JSON.stringify({password})});
      toast("Password updated. Student can log in using their registered email.");
    }
  } catch(error) { toast("Account action failed: "+error.message); }
  finally {button.disabled=false;}
  return;
}
if (
  isAdmin &&
  (button.hasAttribute("data-delete-student") ||
   button.hasAttribute("data-delete-course"))
) {
  const deletingStudent = button.hasAttribute("data-delete-student");
  const id = Number(
    deletingStudent
      ? button.dataset.deleteStudent
      : button.dataset.deleteCourse
  );

  if (!Number.isSafeInteger(id) || id <= 0) return;

  const item = deletingStudent
    ? adminStudents.find(row => Number(row.id) === id)
    : adminCourses.find(row => Number(row.id) === id);

  if (!item) return;

  const kind = deletingStudent ? "student" : "course";
  const name = deletingStudent ? item.fullName : item.name;

  button.disabled = true;

  try {
    if (!await deleteWithAdminConfirmation(
      `/api/admin/${deletingStudent ? "students" : "courses"}/${id}`,
      deletingStudent
        ? `Permanently delete student "${name}", their account, enrollments, submissions, and learning history? This cannot be undone.`
        : `Permanently delete course "${name}"? This cannot be undone.`
    )) {
      button.disabled = false;
      return;
    }

    await loadAdminData();
    if (deletingStudent) { adminLearnerDashboard=null; page="adminStudents"; }
    render();
    toast(`${deletingStudent ? "Student" : "Course"} deleted.`);
  } catch (error) {
    button.disabled = false;
    toast(`Cannot delete ${kind}: ${error.message}`);
  }

  return;
}
        if (button.dataset.profileEdit && isStudent) {
          studentProfileEditingField = button.dataset.profileEdit;
          render();
          document.querySelector(`[data-student-profile-field="${CSS.escape(studentProfileEditingField)}"] input`)?.focus();
          return;
        }

        if (button.hasAttribute("data-profile-cancel") && isStudent) {
          studentProfileEditingField = "";
          render();
          return;
        }

        if (button.dataset.studentSession) {
          studentSelectedSessionId = button.dataset.studentSession;
          page = "home";
          render();
          return;
        }

        if (button.dataset.studentModule) {
          studentCurriculumModuleId = button.dataset.studentModule;
          render();
          return;
        }

        if (button.dataset.studentOpenLesson) {
          studentSelectedLessonId = button.dataset.studentOpenLesson;
          studentLessonTab = "session";
          page = "classroom";
          render();
          return;
        }

        if (button.dataset.studentTab) {
          studentLessonTab = button.dataset.studentTab;
          render();
          return;
        }

        if (button.dataset.page) navigate(button.dataset.page);

        if (button.dataset.adminStudent && isAdmin) {
          selectedAdminStudentId = button.dataset.adminStudent;
          adminLearnerDashboard = null;
          adminLearnerDashboardError = null;
          navigate("studentDetail");
          try {
            const id=Number(selectedAdminStudentId);
            adminStudentStreaks[id] = await apiJson(`/api/admin/students/${id}/streaks`).catch(()=>null);
            adminLearnerDashboard = await apiJson(`/api/admin/students/${id}/dashboard`);
          } catch (error) {
            adminLearnerDashboardError = error.message;
          }
          render();
          return;
        }

        if (button.dataset.adminClassStatus && isAdmin) {
          adminClassStatus = button.dataset.adminClassStatus;
          render();
        }

        if (button.dataset.adminSessionType && isAdmin) {
          adminSessionType = button.dataset.adminSessionType;
          render();
        }

        if (button.dataset.adminSessionView && isAdmin) {
          adminSessionView = button.dataset.adminSessionView;
          render();
        }

        if (button.hasAttribute("data-load-batch-instructors") && isAdmin) {
          const batchId = $("#admin-instructor-batch")?.value;
          if (!batchId) {
            toast("Select a batch first.");
            return;
          }
          try {
            adminBatchInstructors = await apiJson(`/api/batches/${batchId}/instructors`);
            render();
          } catch (error) {
            toast("Could not load batch instructors: " + error.message);
          }
        }

        if (button.hasAttribute("data-admin-load-enrollments") && isAdmin) {
          const courseId = adminEnrollmentViewCourseId || $("#admin-enrollment-view-course")?.value;
          if (!courseId) {
            toast("Choose a course first.");
            return;
          }
          adminEnrollmentViewCourseId = courseId;
          try {
            adminCourseEnrollments = await apiJson(`/api/enrollments/course/${courseId}`);
            render();
          } catch (error) {
            toast("Could not load enrollments: " + error.message);
          }
        }

        if (button.hasAttribute("data-admin-refresh") && staff()) {
          const refresh = isAdmin ? loadAdminData : loadInstructorData;
          refresh()
            .then(() => { render(); toast(isAdmin ? "Admin data refreshed." : "Instructor data refreshed."); })
            .catch(error => toast("Could not refresh admin data: " + error.message));
        }

        if (button.dataset.lesson) {
          const lesson = lessons().find(item => item.id === button.dataset.lesson);
          if (!lesson) return;

          selected = lesson.id;
          tab = button.dataset.section === "assignment" ? "assignment" : "notes";
          navigate("classroom");
        }

        if (button.dataset.tab) {
          tab = button.dataset.tab;
          render();
          const currentTab = document.querySelector(`[data-tab="${tab}"]`);
          currentTab?.focus();
        }

        if (button.dataset.release && staff()) {
          const lesson = lessons().find(item => item.id === button.dataset.release);
          if (!lesson) return;

          const startsAt = new Date(
            lesson.date + "T" + lesson.time + ":00+05:30"
          ).getTime();

          if (startsAt > Date.now()) {
            toast("This class has not started yet.");
            return;
          }

          lesson.ended = true;
          lesson.released = true;
          save();
          render();
          toast("Assignment released. Publish the recording when it is ready.");
        }

        if (button.dataset.attendance && staff()) {
          const [studentId, lessonId] = button.dataset.attendance.split(":");
          const lesson = lessons().find(item => item.id === lessonId && item.ended);

          if (!lesson || users[studentId]?.batch !== lesson.batch) return;

          db.attendance[button.dataset.attendance] =
            !db.attendance[button.dataset.attendance];

          save();
          render();
        }
      });

      document.addEventListener("click", async event => {
        const button=event.target.closest("[data-instructor-release-load],[data-admin-class-reviews]");
        if(!button)return;
        button.disabled=true;
        try{
          if(isInstructor&&button.dataset.instructorReleaseLoad) {
            const id=Number(button.dataset.instructorReleaseLoad);
            instructorReleaseTargets[id]=await apiJson("/api/instructors/me/assignment-releases/"+id);render();
          }
          if(isAdmin&&button.dataset.adminClassReviews) {
            const id=Number(button.dataset.adminClassReviews);
            adminClassReviewRows[id]=await apiJson("/api/admin/class-reviews/"+id);render();
          }
        }catch(e){toast(e.message);}finally{button.disabled=false;}
      });
      document.addEventListener("submit", async event => {
        const form = event.target;
        if (form.id === "chat-form") return;

        event.preventDefault();
        const data = new FormData(form);
        if (isAdmin && (form.dataset.directoryEdit || form.dataset.directoryStudentBatch || form.dataset.directoryInstructorBatch || form.dataset.directoryEditBatch)) {
          try {
            if(form.dataset.directoryEditBatch) {
              await apiJson("/api/admin/directory/batches/"+Number(form.dataset.directoryEditBatch),{method:"PUT",body:JSON.stringify({name:String(data.get("name")).trim(),code:String(data.get("code")).trim()})});
            } else if(form.dataset.directoryEdit) {
              const kind=form.dataset.directoryEdit;
              await apiJson("/api/admin/directory/"+kind+"/"+Number(form.dataset.id),{method:"PUT",body:JSON.stringify({fullName:String(data.get("fullName")).trim(),email:String(data.get("email")).trim()})});
            } else if(form.dataset.directoryStudentBatch) {
              await apiJson("/api/enrollments/"+Number(form.dataset.directoryStudentBatch)+"/batch",{method:"PUT",body:JSON.stringify({batchId:Number(data.get("batchId"))})});
            } else {
              await apiJson("/api/admin/directory/instructors/"+Number(form.dataset.directoryInstructorBatch)+"/batch",{method:"PUT",body:JSON.stringify({batchId:Number(data.get("batchId")),oldBatchId:data.get("oldBatchId")?Number(data.get("oldBatchId")):null})});
            }
            await loadAdminData(); if(page==="adminInstructors")await loadAdminInstructorDirectory(); render(); toast("Saved.");
          }catch(e){toast("Could not save: "+e.message);}return;
        }
        if(isInstructor && form.dataset.instructorTargetRelease) {
          try {
            const path="/api/instructors/me/assignment-releases/"+Number(form.dataset.id);
            await apiJson(path,{method:"PUT",body:JSON.stringify({type:form.dataset.instructorTargetRelease,targetId:Number(data.get("targetId")),released:event.submitter?.value==="true"})});
            instructorReleaseTargets[form.dataset.id]=await apiJson(path);
            await loadInstructorData();render();toast("Assignment release updated.");
          }catch(e){toast(e.message);}return;
        }
        if(isStudent && form.dataset.classReview) {
          try {
            await apiJson("/api/class-reviews/me/"+Number(form.dataset.classReview),{method:"PUT",body:JSON.stringify({rating:Number(data.get("rating")),comment:String(data.get("comment")||"")})});
            myClassReviews=await apiJson("/api/class-reviews/me");render();toast("Class review saved.");
          }catch(e){toast(e.message);}return;
        }

        if (isAdmin && (form.dataset.detailBatch || form.dataset.detailInstructorBatch || form.dataset.detailInstructorCourse)) {
          try {
            if (form.dataset.detailBatch) {
              await apiJson("/api/enrollments/"+Number(form.dataset.detailBatch)+"/batch",{method:"PUT",body:JSON.stringify({batchId:Number(data.get("batchId"))})});
              await loadAdminData();
              adminLearnerDashboard=await apiJson("/api/admin/students/"+adminLearnerDashboard.studentId+"/dashboard");
            } else {
              if (form.dataset.detailInstructorBatch) await apiJson("/api/batches/"+Number(data.get("batchId"))+"/instructors",{method:"POST",body:JSON.stringify({instructorId:Number(form.dataset.detailInstructorBatch)})});
              else await apiJson("/api/instructors/"+Number(form.dataset.detailInstructorCourse)+"/courses/"+Number(data.get("courseId")),{method:"PUT"});
              await loadAdminData(); await loadAdminInstructorDirectory();
            }
            render(); toast("Assignment saved.");
          } catch(error) { toast(error.message); } return;
        }
        if (form.dataset.targetRelease && isAdmin) {
          try {
            await apiJson("/api/admin/assignment-releases/"+Number(form.dataset.assignmentId), {method:"PUT",body:JSON.stringify({type:form.dataset.targetRelease,targetId:Number(data.get("targetId")),released:event.submitter?.value==="true"})});
            adminReleaseRows=await apiJson("/api/admin/assignment-releases"); render(); toast("Assignment release saved.");
          } catch(error) { toast(error.message); } return;
        }
        if (form.dataset.curriculumEdit && isAdmin) {
          const module = form.dataset.curriculumEdit==="module";
          const body = module ? {name:String(data.get("name")),moduleOrder:Number(data.get("moduleOrder"))} : {title:String(data.get("title")),lessonOrder:Number(data.get("lessonOrder")),liveLink:String(data.get("liveLink")||""),recordingLink:String(data.get("recordingLink")||"")};
          try { await apiJson("/api/"+(module?"modules":"lessons")+"/"+Number(form.dataset.id),{method:"PUT",body:JSON.stringify(body)}); await loadAdminData();render();toast("Saved."); } catch(error){toast(error.message);} return;
        }
        if (form.dataset.moduleAccess && isAdmin) {
          const kind = form.dataset.moduleAccess;
          const personId = Number(form.dataset.personId);
          const selectedModuleIds = data.getAll("moduleIds").map(Number);
          try {
            await apiJson(`/api/admin/${kind === "student" ? "students" : "instructors"}/${personId}/modules`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                allModules: data.has("allModules"),
                moduleIds: selectedModuleIds
              })
            });
            await loadAdminData();
            render();
            if (kind === "student" && page === "studentDetail") { adminLearnerDashboard = await apiJson("/api/admin/students/"+personId+"/dashboard"); render(); }
            toast(`${kind === "student" ? "Student" : "Instructor"} module access saved.`);
          } catch (error) {
            toast(`Could not save ${kind} module access: ${error.message}`);
          }
          return;
        }

        if (form.hasAttribute("data-account-photo")) {
          const file = data.get("photo");
          if (!(file instanceof File) || !file.size || file.size > 1024 * 1024) {
            toast("Choose a photo smaller than 1 MB.");
            return;
          }
          try {
            signedInAccount = await apiJson("/api/account/me/photo", {
              method: "POST", body: data
            });
            const email = String(tokenClaims.sub).toLowerCase();
            if (photoCache.get(email)) URL.revokeObjectURL(photoCache.get(email));
            photoCache.delete(email);
            render();
            toast("Photo updated.");
          } catch (error) {
            toast("Could not upload photo: " + error.message);
          }
          return;
        }

        if (form.hasAttribute("data-admin-profile") && isAdmin) {
          const years = String(data.get("experienceYears") || "").trim();
          try {
            signedInAccount = await apiJson("/api/account/me", {
              method: "PUT",
              body: JSON.stringify({
                fullName: String(data.get("fullName") || "").trim(),
                phoneNumber: String(data.get("phoneNumber") || "").trim(),
                qualification: String(data.get("qualification") || "").trim(),
                specialization: String(data.get("specialization") || "").trim(),
                experienceYears: years ? Number(years) : null,
                bio: String(data.get("bio") || "").trim()
              })
            });
            render();
            toast("Administrator profile saved.");
          } catch (error) {
            toast("Could not save profile: " + error.message);
          }
          return;
        }

        if (form.dataset.adminStudentProfile && isAdmin) {
          const id = Number(form.dataset.adminStudentProfile);
          try {
            await apiJson(`/api/admin/students/${id}/profile`, {
              method: "PUT",
              body: JSON.stringify({
                ...(adminLearnerDashboard?.profile || {}),
                name: String(data.get("name") || "").trim(),
                email: String(data.get("email") || "").trim(),
                phoneNumber: String(data.get("phoneNumber") || "").trim(),
                education: String(data.get("education") || "").trim()
              })
            });
            await loadAdminData();
            adminLearnerDashboard = await apiJson(`/api/admin/students/${id}/dashboard`);
            render();
            toast("Learner profile updated.");
          } catch (error) {
            toast("Could not update learner: " + error.message);
          }
          return;
        }
        if (form.dataset.adminStudentEnroll && isAdmin) {
          const id = Number(form.dataset.adminStudentEnroll);
          try {
            await apiJson("/api/enrollments", {
              method: "POST", body: JSON.stringify({
                studentId: id, courseId: Number(data.get("courseId"))
              })
            });
            await loadAdminData();
            adminLearnerDashboard = await apiJson(`/api/admin/students/${id}/dashboard`);
            render();
            toast("Learner enrolled in the course.");
          } catch (error) {
            toast("Could not enroll learner: " + error.message);
          }
          return;
        }
        if (form.dataset.adminInstructorProfile && isAdmin) {
          const id = Number(form.dataset.adminInstructorProfile);
          const years = String(data.get("experienceYears") || "").trim();
          try {
            adminInstructorProfile = await apiJson(`/api/admin/instructors/${id}/profile`, {
              method: "PUT",
              body: JSON.stringify({
                fullName: String(data.get("fullName") || "").trim(),
                phoneNumber: String(data.get("phoneNumber") || "").trim(),
                qualification: String(data.get("qualification") || "").trim(),
                specialization: String(data.get("specialization") || "").trim(),
                experienceYears: years ? Number(years) : null,
                bio: String(data.get("bio") || "").trim()
              })
            });
            await loadAdminData();
            render();
            toast("Instructor profile updated.");
          } catch (error) {
            toast("Could not update instructor: " + error.message);
          }
          return;
        }

        if (form.dataset.studentProfileField && isStudent) {
          const updatedProfile = {
            ...(studentProfile || {}),
            fullName: studentProfile?.fullName || tokenClaims.name || tokenClaims.sub
          };
          for (const [key, rawValue] of data.entries()) {
            const value = String(rawValue).trim();
            if (key === "experienceYears" || key === "expectedCtc" || key === "currentCtc") {
              updatedProfile[key] = value === "" ? null : Number(value);
            } else {
              updatedProfile[key] = value || null;
            }
          }

          try {
            studentProfile = await apiJson("/api/students/me/profile", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(updatedProfile)
            });
            studentProfileError = null;
            studentProfileEditingField = "";
            render();
            toast("Profile details saved securely.");
          } catch (error) {
            toast("Could not save profile: " + error.message);
          }
          return;
        }
        if (form.dataset.rescheduleSession && isInstructor) {
  try {
    await apiJson(
      `/api/instructors/me/class-sessions/${Number(form.dataset.rescheduleSession)}/schedule`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startsAt: String(data.get("startsAt")),
          endsAt: String(data.get("endsAt"))
        })
      }
    );

    await loadInstructorData();
    render();
    toast("Class schedule updated.");
  } catch (error) {
    toast("Could not reschedule class: " + error.message);
  }

  return;
}
if (form.dataset.teachingTime && isInstructor) {
  try {
    await apiJson(
      `/api/instructors/me/class-sessions/${Number(form.dataset.teachingTime)}/teaching-time`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taughtMinutes: Number(data.get("taughtMinutes"))
        })
      }
    );

    await loadInstructorData();
    render();
    toast("Teaching time recorded.");
  } catch (error) {
    toast("Could not record teaching time: " + error.message);
  }

  return;
}
        if (form.dataset.instructorAttendance && isInstructor) {
          try {
            await apiJson(`/api/instructors/me/class-sessions/${Number(form.dataset.sessionId)}/students/${Number(form.dataset.studentId)}/attendance`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: String(data.get("status")) })
            });
            await loadInstructorData();
            render();
            toast("Attendance saved.");
          } catch (error) {
            toast("Could not save attendance: " + error.message);
          }
          return;
        }

        if (form.hasAttribute("data-instructor-profile") && isInstructor) {
  const years = String(data.get("experienceYears") || "").trim();

  try {
    instructorProfile = await apiJson("/api/instructors/me/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: String(data.get("fullName") || "").trim(),
        phoneNumber: String(data.get("phoneNumber") || "").trim(),
        qualification: String(data.get("qualification") || "").trim(),
        specialization: String(data.get("specialization") || "").trim(),
        experienceYears: years === "" ? null : Number(years),
        bio: String(data.get("bio") || "").trim()
      })
    });

    render();
    toast("Instructor profile saved.");
  } catch (error) {
    toast("Could not save profile: " + error.message);
  }

  return;
}

if (form.dataset.instructorRelease && isInstructor) {
  try {
    await apiJson(
      `/api/assignments/${Number(form.dataset.instructorRelease)}/release`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ released: true })
      }
    );

    await loadInstructorData();
    render();
    toast("Assignment released to students.");
  } catch (error) {
    toast("Could not release assignment: " + error.message);
  }

  return;
}
        if (form.dataset.adminAction && staff()) {
          const action = form.dataset.adminAction;
          const jsonHeaders = { "Content-Type": "application/json" };
          try {
         if (action === "student") {
  const created = await apiJson("/api/admin/student-onboarding", {
    method: "POST",
    headers: jsonHeaders,
    body: JSON.stringify({
      fullName: String(data.get("fullName") || "").trim(),
      email: String(data.get("email") || "").trim(),
      phoneNumber: String(data.get("phoneNumber") || "").trim(), batchId: data.get("batchId") ? Number(data.get("batchId")) : null,
      allModules: data.has("allModules"), moduleIds: data.getAll("moduleIds").map(Number)
    })
  });
  let message="Student created and module access saved.";
  if(data.has("sendSetup")) {
    try { await apiJson(`/api/admin/students/${created.id}/account/setup-email`,{method:"POST"}); message+=" Setup email sent."; }
    catch(e) { message+=" Email failed: "+e.message+". Resend from the student card."; }
  }
  adminStudentFilterSelected=true; adminStudentsCourseId=""; adminStudentsBatchId="";
  await loadAdminData(); render(); toast(message); return;
 } else if (action === "instructor" && isAdmin) {
  const created=await apiJson("/api/admin/instructors/onboarding", {
    method:"POST", headers:jsonHeaders,
    body:JSON.stringify({fullName:String(data.get("fullName")||"").trim(),email:String(data.get("email")||"").trim()})
  });
  let message="Instructor created. Send a setup link from their card.";
  if(data.has("sendSetup")) {
    try { await apiJson(`/api/admin/instructors/${created.id}/account/setup-email`,{method:"POST"}); message="Instructor created and setup email sent."; }
    catch(e) { message="Instructor created, but email failed: "+e.message+". Use resend from the card."; }
  }
  adminInstructorFilterSelected=true; adminInstructorsCourseId=""; adminInstructorsBatchId="";
  await loadAdminData(); adminInstructorDirectoryLoaded=false;
  await loadAdminInstructorDirectory(); render(); toast(message); return;
            } else if (action === "course") {
              await apiJson("/api/courses", {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({
                  name: String(data.get("name") || "").trim(),
                  code: String(data.get("code") || "").trim()
                })
              });
            } else if (action === "enrollment") {
              await apiJson("/api/enrollments", {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({
                  studentId: Number(data.get("studentId")),
                  courseId: Number(data.get("courseId"))
                })
              });
            } else if (action === "module") {
              await apiJson("/api/modules", {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({
                  courseId: Number(data.get("courseId")),
                  name: String(data.get("name") || "").trim(),
                  moduleOrder: Number(data.get("moduleOrder"))
                })
              });
            } else if (action === "lesson") {
              await apiJson("/api/lessons", {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({
                  courseModuleId: Number(data.get("courseModuleId")),
                  title: String(data.get("title") || "").trim(),
                  lessonOrder: Number(data.get("lessonOrder")),
                  scheduledAt: String(data.get("scheduledAt") || "").trim() || null,
                  timeZone: data.get("scheduledAt") ? String(data.get("timeZone") || "Asia/Kolkata").trim() : null,
                  liveLink: String(data.get("liveLink") || "").trim(),
                  recordingLink: String(data.get("recordingLink") || "").trim()
                })
              });
            } else if (action === "lesson-links" && isAdmin) {
              await apiJson(`/api/lessons/${Number(data.get("lessonId"))}/links`, {
                method: "PUT", headers: jsonHeaders,
                body: JSON.stringify({
                  liveLink: String(data.get("liveLink") || "").trim(),
                  recordingLink: String(data.get("recordingLink") || "").trim()
                })
              });
            } else if (action === "assignment") {
              await apiJson(`/api/assignments/lessons/${Number(data.get("lessonId"))}`, {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({
                  title: String(data.get("title") || "").trim(),
                  instructions: String(data.get("instructions") || "").trim(),
                  points: Number(data.get("points")),
                  ...Object.fromEntries(["questionType","difficulty","evaluationMode","constraintsText","inputFormat","outputFormat","exampleInput1","exampleOutput1","exampleExplanation1","exampleInput2","exampleOutput2","exampleExplanation2","hint","starterCode","mcqOptions"].map(k=>[k,String(data.get(k)||"").trim()])),
                  correctOption: data.get("correctOption") ? Number(data.get("correctOption")) : null,
                  testCases: data.get("questionType")==="CODING" && data.get("evaluationMode")==="AUTOMATIC" ? data.getAll("useTest").map(i=>({input:String(data.get("testInput"+i)||""),expectedOutput:String(data.get("testOutput"+i)||"")})) : []
                })
              });
            } else if (action === "release") {
              await apiJson(`/api/assignments/${Number(data.get("assignmentId"))}/release`, {
                method: "PATCH", headers: jsonHeaders,
                body: JSON.stringify({ released: data.has("released") })
              });
            } else if (action === "attendance") {
              await apiJson(
                `/api/attendance/lessons/${Number(data.get("lessonId"))}/students/${Number(data.get("studentId"))}`,
                {
                  method: "PUT", headers: jsonHeaders,
                  body: JSON.stringify({ status: String(data.get("status")) })
                }
              );
            } else if (action === "batch" && isAdmin) {
              await apiJson("/api/batches", {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({
                  courseId: Number(data.get("courseId")),
                  name: String(data.get("name") || "").trim(),
                  code: String(data.get("code") || "").trim()
                })
              });
            } else if (action === "batch-instructor" && isAdmin) {
              await apiJson(`/api/batches/${Number(data.get("batchId"))}/instructors`, {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({ instructorId: Number(data.get("instructorId")) })
              });
            } else if (action === "bulk-assignment" && isAdmin) {
              const count = Number(data.get("assignmentCount"));
              const assignments = Array.from({ length: count }, (_, index) => ({
                title: String(data.get(`assignmentTitle${index}`) || "").trim(),
                instructions: String(data.get(`assignmentInstructions${index}`) || "").trim(),
                points: Number(data.get(`assignmentPoints${index}`))
              }));
              await apiJson(`/api/assignments/lessons/${Number(data.get("lessonId"))}/bulk`, {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({ assignments })
              });
            } else if (action === "release-all" && isAdmin) {
              await apiJson(`/api/assignments/lessons/${Number(data.get("lessonId"))}/release-all`, {
                method: "PATCH", headers: jsonHeaders,
                body: JSON.stringify({ released: data.has("released") })
              });
            } else if (action === "class-session" && isAdmin) {
              await apiJson("/api/admin/class-sessions", {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({
                  batchId: Number(data.get("batchId")),
                  lessonId: Number(data.get("lessonId")),
                  instructorId: Number(data.get("instructorId")),
                  startsAt: String(data.get("startsAt")),
                  endsAt: String(data.get("endsAt")),
                  timeZone: String(data.get("timeZone") || "Asia/Kolkata").trim()
                })
              });
            } else if (action === "support-session" && isAdmin) {
              await apiJson("/api/admin/support-sessions", {
                method: "POST", headers: jsonHeaders,
                body: JSON.stringify({
                  enrollmentId: Number(data.get("enrollmentId")),
                  sessionType: String(data.get("sessionType")),
                  scheduledAt: String(data.get("scheduledAt")),
                  timeZone: String(data.get("timeZone") || "Asia/Kolkata").trim(),
                  durationMinutes: Number(data.get("durationMinutes")),
                  notes: String(data.get("notes") || "").trim()
                })
              });
            }

            await loadAdminData();
            render();
            toast("Saved to the academy backend.");
          } catch (error) {
            toast("Could not save: " + error.message);
          }
          return;
        }

        if (form.dataset.adminEnrollmentBatch && isAdmin) {
          try {
            await apiJson(`/api/enrollments/${Number(form.dataset.adminEnrollmentBatch)}/batch`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ batchId: Number(data.get("batchId")) })
            });
            adminCourseEnrollments = await apiJson(
              `/api/enrollments/course/${adminEnrollmentViewCourseId}`
            );
            await loadAdminData();
            render();
            toast("Student batch assignment saved.");
          } catch (error) {
            toast("Could not assign student to batch: " + error.message);
          }
          return;
        }

        if (form.dataset.adminSessionStatus && isAdmin) {
          try {
            await apiJson(`/api/admin/support-sessions/${Number(form.dataset.adminSessionStatus)}/status`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                assignmentStatus: String(data.get("assignmentStatus")),
                completionStatus: String(data.get("completionStatus"))
              })
            });
            await loadAdminData();
            render();
            toast("Session status updated.");
          } catch (error) {
            toast("Could not update session status: " + error.message);
          }
          return;
        }

        if (form.dataset.adminSessionInstructor && isAdmin) {
          try {
            await apiJson(`/api/admin/support-sessions/${Number(form.dataset.adminSessionInstructor)}/instructor`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ instructorId: Number(data.get("instructorId")) })
            });
            await loadAdminData();
            render();
            toast("Instructor assignment saved.");
          } catch (error) {
            toast("Could not assign instructor: " + error.message);
          }
          return;
        }

        if (form.dataset.adminAccess && staff()) {
          try {
            const studentId = Number(form.dataset.studentId);
            const lessonId = Number(form.dataset.lessonId);
            await apiJson(`/api/lesson-access/students/${studentId}/lessons/${lessonId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                liveAllowed: data.has("liveAllowed"),
                recordingAllowed: data.has("recordingAllowed")
              })
            });
            await loadAdminData();
            render();
            toast("Lesson access saved.");
          } catch (error) {
            toast("Could not save access: " + error.message);
          }
          return;
        }

        if (form.dataset.adminReview && staff()) {
          try {
            const reviewPath = isInstructor
              ? `/api/instructors/me/assignment-submissions/${Number(form.dataset.adminReview)}/review`
              : `/api/assignments/submissions/${Number(form.dataset.adminReview)}/review`;
            await apiJson(reviewPath, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                status: event.submitter?.value,
                feedback: String(data.get("feedback") || "").trim(),
                awardedPoints: data.get("awardedPoints") === "" || data.get("awardedPoints") == null ? null : Number(data.get("awardedPoints"))
              })
            });
            if (isAdmin) await loadAdminData();
            else await loadInstructorData();
            render();
            toast("Submission review saved.");
          } catch (error) {
            toast("Could not save review: " + error.message);
          }
          return;
        }

        if (form.dataset.completeLesson && !staff()) {
          try {
            backendStreaks = await apiJson(`/api/progress/lessons/${Number(form.dataset.completeLesson)}/complete`,{method:"POST"});
            render(); toast("Recording marked complete.");
          } catch(error) { toast("Could not record completion: "+error.message); }
          return;
        }
        if (form.dataset.lessonFeedback && !staff()) {
          const lessonId = Number(form.dataset.lessonFeedback);
          const feedback = String(data.get("feedback") || "").trim();
          if (!feedback) return;

          try {
            await apiJson(`/api/lesson-feedback/lessons/${lessonId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ feedback })
            });
            backendLessonFeedback = await apiJson("/api/lesson-feedback/me");
            render();
            toast("Class feedback saved to the academy.");
          } catch (error) {
            toast("Could not save class feedback: " + error.message);
          }
          return;
        }

        if (form.id === "backend-support-form" && !staff()) {
  try {
    await apiJson("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject: String(data.get("subject") || "").trim(),
        message: String(data.get("message") || "").trim()
      })
    });

    backendSupport = await apiJson("/api/support/me");
    render();
    toast("Support request sent.");
  } catch (error) {
    toast("Could not send request: " + error.message);
  }

  return;
}

if (form.id === "student-support-session-form" && !staff()) {
  try {
    await apiJson("/api/support-sessions/me", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: Number(data.get("courseId")),
        sessionType: String(data.get("sessionType")),
        scheduledAt: String(data.get("scheduledAt")),
        timeZone: String(data.get("timeZone") || "Asia/Kolkata").trim(),
        durationMinutes: Number(data.get("durationMinutes")),
        notes: String(data.get("notes") || "").trim()
      })
    });
    backendStudentSupportSessions = await apiJson("/api/support-sessions/me");
    render();
    toast("TA or mentor session booked.");
  } catch (error) {
    toast("Could not book session: " + error.message);
  }
  return;
}

if (form.dataset.supportReply && staff()) {
  try {
    await apiJson(
      "/api/support/" + form.dataset.supportReply + "/reply",
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: String(data.get("response") || "").trim()
        })
      }
    );

    backendSupport = await apiJson("/api/support");
    render();
    toast("Reply saved.");
  } catch (error) {
    toast("Could not save reply: " + error.message);
  }

  return;
}

if (form.dataset.backendAssignment && !staff()) {
  event.preventDefault();

  const assignmentId = form.dataset.backendAssignment;
  const answer = String(data.get("answer") || "").trim();

  if (!answer || form.dataset.submitting) return;
  form.dataset.submitting="true";
  const submitButton=form.querySelector("button[type=submit],button:not([type])");
  if(submitButton){submitButton.disabled=true;submitButton.textContent="Submitting…";}

  try {
    const result = await apiJson(`/api/assignments/${assignmentId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer })
    });

    backendSubmissions = await apiJson("/api/assignments/my-submissions");
    backendProgress=await apiJson("/api/progress/me");
    backendStreaks=await apiJson("/api/progress/streaks/me").catch(()=>null);
    render();
    toast(result.status === "ACCEPTED" ? "Correct. Assignment accepted." : result.status === "NEEDS_CHANGES" ? "Not correct. Try again." : "Assignment submitted for review.");
  } catch (error) {
    toast("Submission failed: " + error.message);
  } finally {delete form.dataset.submitting;if(submitButton){submitButton.disabled=false;submitButton.textContent="Submit solution";}}

  return;
}
        if (form.dataset.answer && !staff()) {
          const problemId = form.dataset.answer;

          if (!lessons().some(lesson =>
            lesson.released &&
            lesson.problems.some(problem => problem.id === problemId)
          )) return;

          const key = profile + ":" + problemId;
          if (db.submissions[key]?.status === "accepted") return;

          const answer = String(data.get("answer") || "").trim();
          if (!answer) return;

          db.submissions[key] = {
            answer,
            status: "submitted",
            feedback: "",
            submittedOn: day()
          };

          save();
          render();

          const submitted = document.querySelector(
            '[data-answer="' + problemId + '"]'
          );

          if (submitted) {
            submitted.closest("details").open = true;
            submitted.querySelector("textarea")?.focus();
          }

          toast("Attempt submitted for review.");
        }

        if (form.dataset.links && staff()) {
          const lesson = lessons().find(item => item.id === form.dataset.links);
          if (!lesson) return;

          const live = String(data.get("live") || "").trim();
          const recording = String(data.get("recording") || "").trim();

          if ((live && !safeURL(live)) || (recording && !safeURL(recording))) {
            toast("Enter complete HTTPS links.");
            return;
          }

          lesson.live = safeURL(live);
          lesson.recording = safeURL(recording);
          save();
          toast("Links saved in this browser.");
        }

        if (form.dataset.review && staff()) {
          const key = form.dataset.review;
          const problemId = key.split(":")[1];

          if (!lessons().some(lesson =>
            lesson.problems.some(problem => problem.id === problemId)
          )) return;

          const submission = db.submissions[key];
          const decision = event.submitter?.value;
          const feedback = String(data.get("feedback") || "").trim();

          if (
            !submission ||
            !["accepted", "needs_changes"].includes(decision) ||
            !feedback
          ) return;

          submission.status = decision;
          submission.feedback = feedback;
          save();
          render();
          toast("Review saved.");
        }

      });

      function chatMessage(text, isUser = false) {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        if (isUser) paragraph.className = "user";
        $("#chat-log").append(paragraph);
        $("#chat-log").scrollTop = $("#chat-log").scrollHeight;
      }

      function answer(question) {
        const q = question.toLowerCase();

        if (/record|video|youtube/.test(q)) {
          return "Open Classroom or Courses & curriculum and select a lesson. Choose Watch recording in the session area. The link appears after your instructor publishes it.";
        }

        if (/assign|submit|problem/.test(q)) {
          return "Open Assignments or select the Assignments tab inside a lesson. Select an assignment row to open the answer box. Submit your attempt for review. Accepted mandatory problems count toward completion.";
        }

        if (/streak|attendance|percent|progress/.test(q)) {
          return "Open My performance to see your percentages and streak rules. Meeting links do not mark attendance. Your instructor records attendance in the academy dashboard.";
        }

        if (/mentor|credit/.test(q)) {
          return "Java Backend Development includes 1 mentor session; the Complete Developer Package includes 3 sessions total. DSA, LLD, Git & GitHub, HTML & CSS, HLD and AI & Agents do not include mentor sessions. Contact the academy to confirm booking and session details.";
        }

        if (/\bta\b|doubt|support|help/.test(q)) {
          const supportEmail = window.CODRAX_DASHBOARD_CONFIG?.supportEmail || "codraxacademy@gmail.com";
          return `Open TA & mentor support. Share your batch, lesson and attempted solution when asking for help. For account or access issues, email ${supportEmail}.`;
        }

        if (/update|announcement/.test(q)) {
          return "Open Home and look at Updates. Published recording links, released assignments and available assignment reviews appear for your selected batch.";
        }

        if (/live|class|batch|schedule/.test(q)) {
          return "Your selected batch's classes appear in Classroom and Courses & curriculum. Choose a scheduled class to find its published meeting link. Your schedule depends on the batch assigned by the academy.";
        }

        return "I can help you find classes, recordings, assignments, attendance, updates and support. This assistant uses prepared FAQ answers.";
      }

      function chat(open) {
        $("#chat").hidden = !open;
        $("#chat-toggle").setAttribute("aria-expanded", String(open));
        (open ? $("#chat-input") : $("#chat-toggle")).focus();
      }

      $("#chat-toggle").onclick = () => chat($("#chat").hidden);
      $("#chat-close").onclick = () => chat(false);

      $("#chat").onkeydown = event => {
        if (event.key === "Escape") chat(false);
      };

      $("#chat-form").onsubmit = event => {
        event.preventDefault();

        const question = $("#chat-input").value.trim();
        if (!question) return;

        chatMessage(question, true);
        chatMessage(answer(question));
        $("#chat-input").value = "";
        $("#chat-input").focus();
      };

      async function startDashboard() {
        dashboardReady=false;dashboardLoadError="";render();
        try {
          signedInAccount = await apiJson("/api/account/me");
          if (isAdmin) {
            await loadAdminData();
          } else if (isInstructor) {
            await loadInstructorData();
          } else {
            const [
              progressData,
              assignmentData,
              submissionData,
              lessonAccessData,
              attendanceData,
              supportData,
              enrollmentData,
              curriculumData,
              lessonFeedbackData,
              classSessionData,
              studentSupportSessionData,
              studentProfileData
            ] = await Promise.all([
              apiJson("/api/progress/me"),
              apiJson("/api/assignments/me"),
              apiJson("/api/assignments/my-submissions"),
              apiJson("/api/lesson-access/me"),
              apiJson("/api/attendance/me"),
              apiJson("/api/support/me"),
              apiJson("/api/enrollments/me"),
              apiJson("/api/curriculum/me").catch(error => {
                backendCurriculumError = error.message;
                return null;
              }),
              apiJson("/api/lesson-feedback/me").catch(() => []),
              apiJson("/api/class-sessions/me").catch(() => []),
              apiJson("/api/support-sessions/me").catch(() => []),
              apiJson("/api/students/me/profile").catch(error => {
                studentProfileError = error.message;
                return null;
              })
            ]);

            backendProgress = progressData;
            backendStreaks = await apiJson("/api/progress/streaks/me").catch(()=>null);
            backendAssignments = assignmentData;
            backendSubmissions = submissionData;
            backendLessonAccess = lessonAccessData;
            backendAttendance = attendanceData;
            backendSupport = supportData;
            backendEnrollments = enrollmentData;
            backendCurriculum = curriculumData;
            backendLessonFeedback = Array.isArray(lessonFeedbackData) ? lessonFeedbackData : [];
            backendClassSessions = Array.isArray(classSessionData) ? classSessionData : [];
            myClassReviews=await apiJson("/api/class-reviews/me").catch(()=>[]);
            backendStudentSupportSessions = Array.isArray(studentSupportSessionData)
              ? studentSupportSessionData
              : [];
            studentProfile = studentProfileData;
            backendCurriculumError = curriculumData === null ? backendCurriculumError : null;
          }
          dashboardReady=true;
        } catch (error) {
          dashboardLoadError=error.message;
          toast("Could not load dashboard data: " + error.message);
        }
        render();
      }

      hydrateIcons();
      const brandImage=new Image(); brandImage.onload=()=>document.querySelectorAll(".brand .logo").forEach(node=>{
        const img=brandImage.cloneNode();img.className="dashboard-logo";img.alt="Codrax Academy";img.width=46;img.height=46;node.replaceWith(img);
      });brandImage.src="./images/logo.png";
      chatMessage(
        "Welcome to your Codrax classroom. Ask me about recordings, assignments, progress, updates or support."
      );
      render();
      startDashboard();
    })();
