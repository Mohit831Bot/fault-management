(() => {
  "use strict";

  const USERS_KEY = "fms_users_v1";
  const SESSION_KEY = "fms_session_v1";
  const FLASH_KEY = "fms_flash_v1";
  const USER_ROLES = ["ADMIN", "MANAGER", "OPERATOR"];
  const PAGE_SIZE = 10;

  let usersPage = 1;
  let selectedRoleUserId = null;
  let currentReport = "status";

  const seedUsers = [
    { id: 1, username: "ADMIN", password: "ADMIN", role: "ADMIN", state: "Activated", securityQuestion: "Default admin account?", answer: "yes" },
    { id: 2, username: "USER1", password: "USER1", role: "MANAGER", state: "Activated", securityQuestion: "City?", answer: "Pune" },
    { id: 3, username: "User2", password: "User2", role: "OPERATOR", state: "Activated", securityQuestion: "Pet?", answer: "Dog" },
    { id: 4, username: "User3", password: "User3", role: "ADMIN", state: "Activated", securityQuestion: "Color?", answer: "Blue" },
    { id: 5, username: "OPERATOR", password: "OPERATOR", role: "OPERATOR", state: "Activated", securityQuestion: "City?", answer: "Chennai" },
    { id: 6, username: "VIEW", password: "VIEW", role: "ADMIN", state: "Activated", securityQuestion: "Color?", answer: "Green" },
    { id: 7, username: "View user", password: "View user", role: "MANAGER", state: "Activated", securityQuestion: "Food?", answer: "Rice" },
    { id: 8, username: "USER 4", password: "USER 4", role: "OPERATOR", state: "Activated", securityQuestion: "Car?", answer: "No" },
    { id: 9, username: "USER 5", password: "USER 5", role: "MANAGER", state: "Activated", securityQuestion: "Place?", answer: "Delhi" },
    { id: 10, username: "USER 6", password: "USER 6", role: "OPERATOR", state: "Activated", securityQuestion: "Team?", answer: "FMS" },
    { id: 11, username: "USER 7", password: "USER 7", role: "ADMIN", state: "Activated", securityQuestion: "Code?", answer: "007" },
    { id: 12, username: "USER 8", password: "USER 8", role: "OPERATOR", state: "Activated", securityQuestion: "Code?", answer: "008" },
    { id: 13, username: "USER 9", password: "USER 9", role: "MANAGER", state: "Activated", securityQuestion: "Code?", answer: "009" },
    { id: 14, username: "USER 10", password: "USER 10", role: "OPERATOR", state: "Activated", securityQuestion: "Code?", answer: "010" },
    { id: 15, username: "USER 11", password: "USER 11", role: "MANAGER", state: "Activated", securityQuestion: "Code?", answer: "011" }
  ];

  const reportData = {
    status: {
      title: "Status",
      labels: ["New", "Acknowledged", "Terminated", "AutoCleared"],
      values: [58, 24, 10, 8],
      colors: ["#0b6f9f", "#d06b18", "#77736a", "#f1b21a"]
    },
    severity: {
      title: "Severity",
      labels: ["Critical", "Major", "Minor", "Warning"],
      values: [18, 34, 31, 17],
      colors: ["#b91c1c", "#ea580c", "#0b6f9f", "#f1b21a"]
    },
    role: {
      title: "User Role",
      labels: USER_ROLES,
      values: [],
      colors: ["#0b6f9f", "#d06b18", "#77736a"]
    }
  };

  const app = document.getElementById("app");

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function getUsers() {
    const saved = localStorage.getItem(USERS_KEY);
    if (!saved) {
      localStorage.setItem(USERS_KEY, JSON.stringify(seedUsers));
      return [...seedUsers];
    }

    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [...seedUsers];
    } catch {
      localStorage.setItem(USERS_KEY, JSON.stringify(seedUsers));
      return [...seedUsers];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function getSession() {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    try {
      return JSON.parse(raw);
    } catch {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  }

  function setSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      id: user.id,
      username: user.username,
      role: user.role,
      loginAt: new Date().toISOString()
    }));
  }

  function removeSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function setFlash(type, message) {
    sessionStorage.setItem(FLASH_KEY, JSON.stringify({ type, message }));
  }

  function consumeFlash() {
    const raw = sessionStorage.getItem(FLASH_KEY);
    if (!raw) return null;

    sessionStorage.removeItem(FLASH_KEY);
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function activeUsers() {
    return getUsers().filter(user => user.state === "Activated");
  }

  function userById(id) {
    return getUsers().find(user => user.id === Number(id));
  }

  function currentPageFromHash() {
    const page = window.location.hash.replace("#", "").trim();
    return page || "home";
  }

  function navItems() {
    return [
      { page: "home", label: "⌂", className: "fms-home-tab", title: "Home" },
      { page: "users", label: "USER DETAILS" },
      { page: "add", label: "ADD USER" },
      { page: "role", label: "CHANGE ROLE" },
      { page: "delete", label: "DELETE USER" },
      { page: "report", label: "REPORT" }
    ];
  }

  function alertHtml(flash) {
    if (!flash || !flash.message) return "";
    const type = flash.type === "success" ? "success" : flash.type === "warning" ? "warning" : "danger";
    return `<div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${escapeHtml(flash.message)}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>`;
  }

  function renderLogin(incomingFlash = null) {
    const flash = incomingFlash || consumeFlash();
    const successHeading = flash?.type === "success" && /logged out/i.test(flash.message || "")
      ? "SUCCESSFULLY LOGGED OUT"
      : "";

    app.innerHTML = `
      <section class="fms-auth-wrapper">
        <div class="fms-login-card">
          <h1 class="fms-title-hand">FAULT MANAGEMENT SYSTEM</h1>
          ${successHeading ? `<h2 class="fms-status-heading">${successHeading}</h2>` : ""}
          ${alertHtml(flash)}
          <form id="loginForm" novalidate>
            <div class="row align-items-center mb-4">
              <label for="username" class="col-sm-4 col-form-label form-label">Username :</label>
              <div class="col-sm-8">
                <input id="username" name="username" class="form-control form-control-lg" autocomplete="username" required>
              </div>
            </div>
            <div class="row align-items-center mb-3">
              <label for="password" class="col-sm-4 col-form-label form-label">Password :</label>
              <div class="col-sm-8">
                <input id="password" name="password" type="password" class="form-control form-control-lg" autocomplete="current-password" required>
              </div>
            </div>
            <div class="text-center mb-4">
              <a href="#" class="fw-bold text-secondary" id="forgotPasswordLink">Forgot Password ?</a>
            </div>
            <div id="loginError" aria-live="polite"></div>
            <div class="text-center">
              <button class="btn fms-primary-btn" type="submit">Login</button>
            </div>
          </form>
          <p class="fms-demo-note text-center">
            Demo login: <strong>ADMIN</strong> / <strong>ADMIN</strong>. This is a frontend-only Bootstrap demo and stores sample data in your browser localStorage.
          </p>
        </div>
      </section>
    `;

    const loginForm = document.getElementById("loginForm");
    loginForm?.addEventListener("submit", handleLogin);
    document.getElementById("forgotPasswordLink")?.addEventListener("click", event => {
      event.preventDefault();
      document.getElementById("loginError").innerHTML = `<div class="alert alert-info">Forgot password flow can be connected to US04 security question details from the backend.</div>`;
    });
  }

  function handleLogin(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const username = form.username.value.trim();
    const password = form.password.value;
    const errorBox = document.getElementById("loginError");

    if (!username || !password) {
      errorBox.innerHTML = `<div class="alert alert-danger">Please enter username and password.</div>`;
      return;
    }

    const users = getUsers();
    const user = users.find(item => item.username.toLowerCase() === username.toLowerCase());

    if (!user || user.password !== password) {
      errorBox.innerHTML = `<div class="alert alert-danger">Wrong username or password.</div>`;
      return;
    }

    if (user.state !== "Activated") {
      errorBox.innerHTML = `<div class="alert alert-danger">User is deactivated.</div>`;
      return;
    }

    setSession(user);
    history.replaceState(null, "", "#home");
    render();
  }

  function render() {
    const session = getSession();
    if (!session) {
      renderLogin();
      return;
    }

    const page = currentPageFromHash() === "login" ? "home" : currentPageFromHash();
    const allowedPages = ["home", "users", "add", "role", "delete", "report"];
    const safePage = allowedPages.includes(page) ? page : "home";
    const flash = consumeFlash();

    app.innerHTML = `
      <section class="fms-page-wrapper">
        <div class="fms-shell">
          <header class="fms-topbar">
            <div class="fms-brand">FAULT MANAGEMENT SYSTEM</div>
            <div class="fms-userbox">
              <div>
                <span class="fms-welcome">WELCOME ${escapeHtml(session.role)}</span>
                <button class="fms-link-btn" type="button" id="changePasswordBtn">Change password</button>
              </div>
              <button class="fms-logout-btn" type="button" id="logoutBtn">LOGOUT</button>
            </div>
          </header>
          <nav class="fms-tabs" aria-label="Admin module navigation">
            ${navItems().map(item => `
              <a class="fms-tab-link ${item.className || ""} ${item.page === safePage ? "active" : ""}" href="#${item.page}" title="${escapeHtml(item.title || item.label)}">
                ${escapeHtml(item.label)}
              </a>
            `).join("")}
          </nav>
          <div class="fms-content">
            ${alertHtml(flash)}
            ${renderPage(safePage)}
          </div>
        </div>
      </section>
    `;

    attachCommonHandlers();
    attachPageHandlers(safePage);
  }

  function renderPage(page) {
    switch (page) {
      case "users": return usersPageHtml();
      case "add": return addUserPageHtml();
      case "role": return changeRolePageHtml();
      case "delete": return deleteUserPageHtml();
      case "report": return reportPageHtml();
      case "home":
      default:
        return homePageHtml();
    }
  }

  function attachCommonHandlers() {
    document.getElementById("logoutBtn")?.addEventListener("click", () => {
      removeSession();
      selectedRoleUserId = null;
      setFlash("success", "User Logged out Successfully.");
      history.replaceState(null, "", "#login");
      renderLogin();
    });

    document.getElementById("changePasswordBtn")?.addEventListener("click", openChangePasswordModal);
  }

  function attachPageHandlers(page) {
    if (page === "users") attachUsersHandlers();
    if (page === "add") attachAddUserHandlers();
    if (page === "role") attachRoleHandlers();
    if (page === "delete") attachDeleteHandlers();
    if (page === "report") attachReportHandlers();
  }

  function homePageHtml() {
    return `
      <section class="fms-empty-page">
        <h2 class="fw-bold text-uppercase mb-3">Admin Home Page</h2>
        <p class="lead mb-0">Use the tabs to manage users, roles, reports, logout and password change.</p>
      </section>
    `;
  }

  function usersPageHtml() {
    const users = activeUsers();
    const totalPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE));
    usersPage = Math.min(Math.max(usersPage, 1), totalPages);
    const start = (usersPage - 1) * PAGE_SIZE;
    const visible = users.slice(start, start + PAGE_SIZE);

    return `
      <section class="fms-table-area">
        <div class="table-responsive">
          <table class="table fms-table text-center align-middle">
            <thead>
              <tr>
                <th>Username</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              ${visible.map(user => `
                <tr>
                  <td>${escapeHtml(user.username)}</td>
                  <td>${escapeHtml(user.role)}</td>
                </tr>
              `).join("") || `<tr><td colspan="2">No activated users found.</td></tr>`}
            </tbody>
          </table>
        </div>
        ${paginationHtml(totalPages, usersPage)}
      </section>
    `;
  }

  function paginationHtml(totalPages, current) {
    if (totalPages <= 1) return "";
    return `
      <nav aria-label="User table pagination">
        <ul class="pagination fms-pagination justify-content-center mt-3">
          ${Array.from({ length: totalPages }, (_, index) => {
            const pageNumber = index + 1;
            return `<li class="page-item ${pageNumber === current ? "active" : ""}">
              <button type="button" class="page-link" data-page-number="${pageNumber}">${pageNumber}</button>
            </li>`;
          }).join("")}
        </ul>
      </nav>
    `;
  }

  function attachUsersHandlers() {
    document.querySelectorAll("[data-page-number]").forEach(button => {
      button.addEventListener("click", () => {
        usersPage = Number(button.dataset.pageNumber);
        render();
      });
    });
  }

  function addUserPageHtml() {
    return `
      <section class="fms-form-panel">
        <h2 class="fms-section-title">Enter Details to Add New User</h2>
        <form id="addUserForm" novalidate>
          ${formRowHtml("newUsername", "USER NAME", "text", "", "User 4", "usernameFeedback")}
          ${formRowHtml("newPassword", "PASSWORD", "password", "", "", "passwordFeedback")}
          ${formRowHtml("confirmPassword", "CONFIRM PASSWORD", "password", "", "", "confirmFeedback")}
          <div class="fms-form-row">
            <label for="role" class="form-label">Role :</label>
            <select id="role" name="role" class="form-select fms-field" required>
              <option value="">----Choose role ----</option>
              ${USER_ROLES.map(role => `<option value="${role}">${role}</option>`).join("")}
            </select>
            <div class="fms-validation-slot" id="roleFeedback"></div>
          </div>
          <div class="fms-form-row">
            <label for="securityQuestion" class="form-label">SECURITY QUESTION :</label>
            <select id="securityQuestion" name="securityQuestion" class="form-select fms-field" required>
              <option value="">---Choose Question---</option>
              <option value="What is your birth city?">What is your birth city?</option>
              <option value="What is your favorite color?">What is your favorite color?</option>
              <option value="What is your school name?">What is your school name?</option>
            </select>
            <div class="fms-validation-slot" id="questionFeedback"></div>
          </div>
          ${formRowHtml("answer", "ANSWER", "text", "", "", "answerFeedback")}
          <div class="text-center mt-4">
            <button class="btn fms-primary-btn" type="submit">Add User</button>
          </div>
          <div class="fms-password-help text-center mt-3">
            Password rule: use uppercase, lowercase, number and one of @ # $ % & * ! ^. Length 4–6 = weak, 7–8 = medium, more than 8 = strong.
          </div>
        </form>
      </section>
    `;
  }

  function formRowHtml(id, label, type, value, placeholder, feedbackId) {
    return `
      <div class="fms-form-row">
        <label for="${id}" class="form-label">${label} :</label>
        <input id="${id}" name="${id}" type="${type}" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" class="form-control fms-field" required>
        <div class="fms-validation-slot" id="${feedbackId}"></div>
      </div>
    `;
  }

  function attachAddUserHandlers() {
    const form = document.getElementById("addUserForm");
    const validateLive = () => validateAddUserForm(false);

    ["newUsername", "newPassword", "confirmPassword", "role", "securityQuestion", "answer"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", validateLive);
      document.getElementById(id)?.addEventListener("change", validateLive);
    });

    form?.addEventListener("submit", event => {
      event.preventDefault();
      const result = validateAddUserForm(true);
      if (!result.valid) return;

      const users = getUsers();
      const formData = new FormData(form);
      users.push({
        id: Date.now(),
        username: formData.get("newUsername").trim(),
        password: formData.get("newPassword"),
        role: formData.get("role"),
        state: "Activated",
        securityQuestion: formData.get("securityQuestion"),
        answer: formData.get("answer").trim()
      });
      saveUsers(users);
      usersPage = Math.ceil(activeUsers().length / PAGE_SIZE);
      setFlash("success", "User added successfully.");
      window.location.hash = "users";
      render();
    });
  }

  function setFeedback(id, message) {
    const target = document.getElementById(id);
    if (!target) return;
    target.innerHTML = message ? `<span class="fms-info-icon">i</span>${escapeHtml(message)}` : "";
  }

  function validateAddUserForm(showAll) {
    const username = document.getElementById("newUsername")?.value.trim() || "";
    const password = document.getElementById("newPassword")?.value || "";
    const confirm = document.getElementById("confirmPassword")?.value || "";
    const role = document.getElementById("role")?.value || "";
    const question = document.getElementById("securityQuestion")?.value || "";
    const answer = document.getElementById("answer")?.value.trim() || "";
    const users = getUsers();
    let valid = true;

    const usernameExists = users.some(user => user.username.toLowerCase() === username.toLowerCase());
    const passwordCheck = evaluatePassword(password);

    if ((showAll || username) && usernameExists) {
      valid = false;
      setFeedback("usernameFeedback", "USERNAME already exists");
    } else if (showAll && !username) {
      valid = false;
      setFeedback("usernameFeedback", "Username is required");
    } else {
      setFeedback("usernameFeedback", "");
    }

    if ((showAll || password) && !passwordCheck.accepted) {
      valid = false;
      setFeedback("passwordFeedback", passwordCheck.message || "Password requirement is not matched");
    } else if (password) {
      setFeedback("passwordFeedback", `${passwordCheck.strength} password`);
    } else {
      setFeedback("passwordFeedback", "");
    }

    if ((showAll || confirm) && password !== confirm) {
      valid = false;
      setFeedback("confirmFeedback", "Password doesn't match");
    } else {
      setFeedback("confirmFeedback", "");
    }

    if (showAll && !role) {
      valid = false;
      setFeedback("roleFeedback", "Role is required");
    } else {
      setFeedback("roleFeedback", "");
    }

    if (showAll && !question) {
      valid = false;
      setFeedback("questionFeedback", "Security question is required");
    } else {
      setFeedback("questionFeedback", "");
    }

    if (showAll && !answer) {
      valid = false;
      setFeedback("answerFeedback", "Answer is required");
    } else {
      setFeedback("answerFeedback", "");
    }

    return { valid };
  }

  function changeRolePageHtml() {
    const users = activeUsers();
    const selected = selectedRoleUserId ? users.find(user => user.id === selectedRoleUserId) : null;

    return `
      <section class="fms-role-layout">
        <div class="fms-wide-table-area">
          <div class="table-responsive">
            <table class="table fms-table align-middle text-center">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Role</th>
                  <th class="fms-table-actions">Edit</th>
                </tr>
              </thead>
              <tbody>
                ${users.map(user => `
                  <tr>
                    <td>${escapeHtml(user.username)}</td>
                    <td>${escapeHtml(user.role)}</td>
                    <td><button class="fms-edit-button" type="button" data-edit-user="${user.id}" aria-label="Edit ${escapeHtml(user.username)} role">✎</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          ${paginationHtml(Math.max(1, Math.ceil(users.length / PAGE_SIZE)), 1)}
        </div>
        <aside class="fms-side-card">
          ${selected ? roleEditorHtml(selected) : `<h3>Choose new Role</h3><p class="text-muted text-center mb-0">Click the edit icon for a user.</p>`}
        </aside>
      </section>
    `;
  }

  function roleEditorHtml(user) {
    const options = USER_ROLES.filter(role => role !== user.role);
    return `
      <h3>Choose new Role</h3>
      <div class="mb-3 text-center">
        <div class="fw-bold">${escapeHtml(user.username)}</div>
        <div class="small text-muted">Current role: ${escapeHtml(user.role)}</div>
      </div>
      <select id="newRole" class="form-select fms-field mb-3">
        <option value="">-- CHOOSE --</option>
        ${options.map(role => `<option value="${role}">${role}</option>`).join("")}
      </select>
      <div class="d-grid">
        <button class="btn fms-primary-btn" type="button" id="changeRoleSubmit">Change</button>
      </div>
    `;
  }

  function attachRoleHandlers() {
    document.querySelectorAll("[data-edit-user]").forEach(button => {
      button.addEventListener("click", () => {
        selectedRoleUserId = Number(button.dataset.editUser);
        render();
      });
    });

    document.getElementById("changeRoleSubmit")?.addEventListener("click", () => {
      const newRole = document.getElementById("newRole")?.value;
      if (!newRole) {
        setFlash("warning", "Please choose a new role.");
        render();
        return;
      }

      const user = userById(selectedRoleUserId);
      if (!user) return;

      showConfirmModal({
        title: "Confirm Role Update",
        message: `Are you sure to update ${user.username} role to ${newRole}?`,
        confirmText: "Confirm",
        onConfirm: () => {
          const users = getUsers().map(item => item.id === user.id ? { ...item, role: newRole } : item);
          saveUsers(users);
          selectedRoleUserId = null;
          setFlash("success", "User updated successfully.");
          window.location.hash = "users";
          render();
        }
      });
    });
  }

  function deleteUserPageHtml() {
    const users = activeUsers();
    return `
      <section class="fms-wide-table-area">
        <div class="table-responsive">
          <table class="table fms-table align-middle text-center">
            <thead>
              <tr>
                <th>Username</th>
                <th>Role</th>
                <th class="fms-table-actions">Delete</th>
              </tr>
            </thead>
            <tbody>
              ${users.map(user => `
                <tr>
                  <td>${escapeHtml(user.username)}</td>
                  <td>${escapeHtml(user.role)}</td>
                  <td><button class="fms-icon-button" type="button" data-delete-user="${user.id}">DELETE</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function attachDeleteHandlers() {
    document.querySelectorAll("[data-delete-user]").forEach(button => {
      button.addEventListener("click", () => {
        const user = userById(button.dataset.deleteUser);
        if (!user) return;

        showConfirmModal({
          title: "Delete User",
          message: `ARE YOU SURE TO DELETE ${user.username}?`,
          confirmText: "Confirm",
          onConfirm: () => {
            const session = getSession();
            const users = getUsers().map(item => item.id === user.id ? { ...item, state: "Deactivated" } : item);
            saveUsers(users);

            if (session?.id === user.id) removeSession();
            usersPage = 1;
            setFlash("success", "User deactivated successfully.");
            window.location.hash = session?.id === user.id ? "login" : "users";
            render();
          }
        });
      });
    });
  }

  function reportPageHtml() {
    const report = getReportData(currentReport);
    const gradient = donutGradient(report.values, report.colors);

    return `
      <section class="fms-report-panel">
        <select id="reportType" class="form-select fms-report-select" aria-label="Choose report category">
          <option value="" disabled>---Choose Report---</option>
          <option value="status" ${currentReport === "status" ? "selected" : ""}>Status</option>
          <option value="severity" ${currentReport === "severity" ? "selected" : ""}>Severity</option>
          <option value="role" ${currentReport === "role" ? "selected" : ""}>User Role</option>
        </select>
        <div class="fms-chart-title">${escapeHtml(report.title)}</div>
        <div class="fms-donut" style="background: ${gradient};" role="img" aria-label="${escapeHtml(report.title)} donut chart"></div>
        <div class="fms-legend">
          ${report.labels.map((label, index) => `
            <span class="fms-legend-item">
              <span class="fms-legend-color" style="background:${report.colors[index]}"></span>
              ${escapeHtml(label)} (${report.values[index]})
            </span>
          `).join("")}
        </div>
      </section>
    `;
  }

  function attachReportHandlers() {
    document.getElementById("reportType")?.addEventListener("change", event => {
      currentReport = event.target.value;
      render();
    });
  }

  function getReportData(type) {
    if (type === "role") {
      const users = activeUsers();
      return {
        ...reportData.role,
        values: USER_ROLES.map(role => users.filter(user => user.role === role).length)
      };
    }
    return reportData[type] || reportData.status;
  }

  function donutGradient(values, colors) {
    const total = values.reduce((sum, value) => sum + value, 0) || 1;
    let start = 0;
    const segments = values.map((value, index) => {
      const end = start + (value / total) * 100;
      const segment = `${colors[index]} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
      start = end;
      return segment;
    });
    return `conic-gradient(${segments.join(", ")})`;
  }

  function showConfirmModal({ title, message, confirmText = "Confirm", cancelText = "Cancel", onConfirm }) {
    const modalId = `confirmModal${Date.now()}`;
    document.body.insertAdjacentHTML("beforeend", `
      <div class="modal fade" id="${modalId}" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content border-0 rounded-4 overflow-hidden">
            <div class="modal-header fms-confirm-title border-0">
              <h5 class="modal-title fw-bold">${escapeHtml(title)}</h5>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body fs-5 fw-bold text-center py-4">${escapeHtml(message)}</div>
            <div class="modal-footer border-0 justify-content-center pb-4">
              <button type="button" class="btn fms-secondary-btn" data-bs-dismiss="modal">${escapeHtml(cancelText)}</button>
              <button type="button" class="btn fms-primary-btn" id="${modalId}Confirm">${escapeHtml(confirmText)}</button>
            </div>
          </div>
        </div>
      </div>
    `);

    const modalElement = document.getElementById(modalId);
    const modal = new bootstrap.Modal(modalElement, { backdrop: "static" });
    document.getElementById(`${modalId}Confirm`)?.addEventListener("click", () => {
      modal.hide();
      onConfirm?.();
    });
    modalElement.addEventListener("hidden.bs.modal", () => modalElement.remove());
    modal.show();
  }

  function generateCaptcha() {
    const pool = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789@#$";
    let code = "";
    for (let index = 0; index < 6; index += 1) {
      code += pool[Math.floor(Math.random() * pool.length)];
    }
    return code;
  }

  function openChangePasswordModal() {
    let captcha = generateCaptcha();
    const modalId = `changePasswordModal${Date.now()}`;

    document.body.insertAdjacentHTML("beforeend", `
      <div class="modal fade" id="${modalId}" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered modal-lg">
          <div class="modal-content border-0 rounded-5 overflow-hidden">
            <div class="modal-header fms-confirm-title border-0">
              <h5 class="modal-title fw-bold text-uppercase">Change Password</h5>
              <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <form id="changePasswordForm" novalidate>
              <div class="modal-body p-4 p-md-5">
                <div id="changePasswordError" aria-live="polite"></div>
                <div class="row g-3 align-items-center mb-3">
                  <label for="currentPassword" class="col-md-4 col-form-label fw-bold text-md-end">Current Password :</label>
                  <div class="col-md-8"><input id="currentPassword" type="password" class="form-control form-control-lg" autocomplete="current-password" required></div>
                </div>
                <div class="row g-3 align-items-center mb-2">
                  <label for="modalNewPassword" class="col-md-4 col-form-label fw-bold text-md-end">New Password :</label>
                  <div class="col-md-8"><input id="modalNewPassword" type="password" class="form-control form-control-lg" autocomplete="new-password" required></div>
                </div>
                <div class="row mb-3">
                  <div class="offset-md-4 col-md-8">
                    <div class="progress fms-strength" style="height: 9px;">
                      <div id="strengthBar" class="progress-bar" style="width: 0%;"></div>
                    </div>
                    <small id="strengthText" class="text-muted">Enter a new password.</small>
                    <div class="fms-password-help mt-1">Must include uppercase, lowercase, number and @ # $ % & * ! ^.</div>
                  </div>
                </div>
                <div class="row g-3 align-items-center mb-3">
                  <label for="retypePassword" class="col-md-4 col-form-label fw-bold text-md-end">Retype New Password :</label>
                  <div class="col-md-8"><input id="retypePassword" type="password" class="form-control form-control-lg" autocomplete="new-password" required></div>
                </div>
                <div class="row g-3 align-items-center mb-3">
                  <div class="col-md-4 text-md-end"><span class="fms-captcha" id="captchaCode">${captcha}</span></div>
                  <div class="col-md-6"><input id="captchaInput" class="form-control form-control-lg" placeholder="ENTER CAPTCHA" autocomplete="off" required></div>
                  <div class="col-md-2"><button class="btn btn-outline-secondary w-100" type="button" id="refreshCaptcha" aria-label="Refresh captcha">↻</button></div>
                </div>
              </div>
              <div class="modal-footer border-0 justify-content-center pb-4">
                <button type="submit" class="btn fms-primary-btn">Change</button>
                <button type="button" class="btn fms-secondary-btn" data-bs-dismiss="modal">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `);

    const modalElement = document.getElementById(modalId);
    const modal = new bootstrap.Modal(modalElement, { backdrop: "static" });
    const form = document.getElementById("changePasswordForm");
    const newPassword = document.getElementById("modalNewPassword");
    const retype = document.getElementById("retypePassword");
    const errorBox = document.getElementById("changePasswordError");

    const refreshCaptcha = () => {
      captcha = generateCaptcha();
      const code = document.getElementById("captchaCode");
      if (code) code.textContent = captcha;
      const input = document.getElementById("captchaInput");
      if (input) input.value = "";
    };

    const clearPasswordFields = () => {
      document.getElementById("currentPassword").value = "";
      newPassword.value = "";
      retype.value = "";
      document.getElementById("captchaInput").value = "";
      updatePasswordStrength("");
      refreshCaptcha();
      document.getElementById("currentPassword").focus();
    };

    const showError = (message) => {
      errorBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(message)}</div>`;
      clearPasswordFields();
    };

    newPassword?.addEventListener("input", event => updatePasswordStrength(event.target.value));
    retype?.addEventListener("input", () => {
      if (newPassword.value && retype.value && newPassword.value !== retype.value) {
        retype.classList.add("is-invalid");
      } else {
        retype.classList.remove("is-invalid");
      }
    });
    document.getElementById("refreshCaptcha")?.addEventListener("click", refreshCaptcha);

    form?.addEventListener("submit", event => {
      event.preventDefault();
      const session = getSession();
      const users = getUsers();
      const currentUser = users.find(user => user.id === session?.id);
      const currentPassword = document.getElementById("currentPassword").value;
      const proposedPassword = newPassword.value;
      const retypedPassword = retype.value;
      const captchaInput = document.getElementById("captchaInput").value.trim();
      const passwordCheck = evaluatePassword(proposedPassword);

      if (!currentUser || currentUser.password !== currentPassword) {
        showError("Current password is not valid");
        return;
      }

      if (!passwordCheck.accepted) {
        showError("Password Requirement is not matched");
        return;
      }

      if (proposedPassword !== retypedPassword) {
        showError("Password provided are not same");
        return;
      }

      if (captchaInput !== captcha) {
        showError("Captcha is not valid");
        return;
      }

      const updatedUsers = users.map(user => user.id === currentUser.id ? { ...user, password: proposedPassword } : user);
      saveUsers(updatedUsers);
      removeSession();
      modal.hide();
      setFlash("success", "Password changed successfully, Please login again.");
      history.replaceState(null, "", "#login");
      renderLogin();
    });

    modalElement.addEventListener("hidden.bs.modal", () => modalElement.remove());
    modal.show();
  }

  function evaluatePassword(password) {
    const value = String(password || "");
    const errors = [];
    const allowedPattern = /^[A-Za-z0-9@#$%&*!^]+$/;

    if (value.length <= 3) errors.push("0-3 characters - Not Accepted");
    if (value && !allowedPattern.test(value)) errors.push("Only @ # $ % & * ! ^ special characters are allowed");
    if (!/[A-Z]/.test(value)) errors.push("Uppercase letter required");
    if (!/[a-z]/.test(value)) errors.push("Lowercase letter required");
    if (!/[0-9]/.test(value)) errors.push("Number required");
    if (!/[@#$%&*!^]/.test(value)) errors.push("Special character required");

    let strength = "Not Accepted";
    if (value.length >= 4 && value.length <= 6) strength = "Weak";
    if (value.length >= 7 && value.length <= 8) strength = "Medium";
    if (value.length > 8) strength = "Strong";

    return {
      accepted: errors.length === 0,
      strength,
      message: errors[0] || ""
    };
  }

  function updatePasswordStrength(password) {
    const check = evaluatePassword(password);
    const bar = document.getElementById("strengthBar");
    const text = document.getElementById("strengthText");
    if (!bar || !text) return;

    bar.className = "progress-bar";
    if (!password) {
      bar.style.width = "0%";
      text.textContent = "Enter a new password.";
      text.className = "text-muted";
      return;
    }

    if (!check.accepted) {
      bar.style.width = "25%";
      bar.classList.add("bg-danger");
      text.textContent = check.message;
      text.className = "text-danger fw-bold";
      return;
    }

    if (check.strength === "Weak") {
      bar.style.width = "45%";
      bar.classList.add("bg-warning");
      text.textContent = "Weak password";
      text.className = "text-warning fw-bold";
    } else if (check.strength === "Medium") {
      bar.style.width = "70%";
      bar.classList.add("bg-info");
      text.textContent = "Medium password";
      text.className = "text-info fw-bold";
    } else {
      bar.style.width = "100%";
      bar.classList.add("bg-success");
      text.textContent = "Strong password";
      text.className = "text-success fw-bold";
    }
  }

  window.addEventListener("hashchange", render);
  render();
})();
