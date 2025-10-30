// Employee Directory - client-only app using localStorage
// Features:
// - Search by name, role, department
// - Manager: view "My Team"
// - HR: add/update employee profiles
// - Admin/IT: manage users (create/change role)
// NOTE: This is a demo only. Passwords are stored in localStorage in plaintext for simplicity.
// Do NOT use this pattern for production systems.

(function () {
  // Helpers
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const LS_EMP = "emp_directory_employees_v1";
  const LS_USERS = "emp_directory_users_v1";
  const LS_CURR = "emp_directory_current_user_v1";

  // Initial sample data - only created if localStorage empty
  function seedData() {
    if (!localStorage.getItem(LS_USERS)) {
      const users = [
        {
          username: "admin",
          password: "admin123",
          role: "admin",
          active: true,
        },
        { username: "hr", password: "hr123", role: "hr", active: true },
        {
          username: "manager",
          password: "manager123",
          role: "manager",
          active: true,
        },
        {
          username: "alice",
          password: "alice123",
          role: "employee",
          active: true,
        },
        { username: "bob", password: "bob123", role: "employee", active: true },
      ];
      localStorage.setItem(LS_USERS, JSON.stringify(users));
    }

    if (!localStorage.getItem(LS_EMP)) {
      const employees = [
        {
          id: id(),
          name: "Alice Johnson",
          email: "alice.j@example.com",
          role: "Frontend Engineer",
          department: "Engineering",
          managerUsername: "manager",
        },
        {
          id: id(),
          name: "Bob Smith",
          email: "bob.smith@example.com",
          role: "Product Designer",
          department: "Design",
          managerUsername: "manager",
        },
        {
          id: id(),
          name: "Charlie Brown",
          email: "charlie.b@example.com",
          role: "Engineering Manager",
          department: "Engineering",
          managerUsername: "",
        },
      ];
      localStorage.setItem(LS_EMP, JSON.stringify(employees));
    }
  }

  function id() {
    return "e" + Date.now() + Math.floor(Math.random() * 1000);
  }

  // Data access
  function getUsers() {
    return JSON.parse(localStorage.getItem(LS_USERS) || "[]");
  }
  function saveUsers(u) {
    localStorage.setItem(LS_USERS, JSON.stringify(u));
  }
  function getEmployees() {
    return JSON.parse(localStorage.getItem(LS_EMP) || "[]");
  }
  function saveEmployees(e) {
    localStorage.setItem(LS_EMP, JSON.stringify(e));
  }
  function getCurrentUser() {
    return JSON.parse(sessionStorage.getItem(LS_CURR) || "null");
  }
  function setCurrentUser(u) {
    if (u) sessionStorage.setItem(LS_CURR, JSON.stringify(u));
    else sessionStorage.removeItem(LS_CURR);
  }

  // UI nodes
  const searchInput = $("#searchInput");
  const filterRole = $("#filterRole");
  const filterDept = $("#filterDept");
  const clearFilters = $("#clearFilters");
  const employeesList = $("#employeesList");
  const loginBtn = $("#loginBtn");
  const logoutBtn = $("#logoutBtn");
  const loginModal = $("#loginModal");
  const doLogin = $("#doLogin");
  const closeLogin = $("#closeLogin");
  const welcomeText = $("#welcomeText");
  const loginUsername = $("#loginUsername");
  const loginPassword = $("#loginPassword");
  const addEmployeeBtn = $("#addEmployeeBtn");
  const employeeModal = $("#employeeModal");
  const employeeForm = $("#employeeForm");
  const empIdInput = $("#empId");
  const empName = $("#empName");
  const empEmail = $("#empEmail");
  const empRole = $("#empRole");
  const empDept = $("#empDept");
  const empManager = $("#empManager");
  const cancelEmpBtn = $("#cancelEmpBtn");
  const employeeModalTitle = $("#employeeModalTitle");
  const viewMyTeamBtn = $("#viewMyTeamBtn");
  const viewAllBtn = $("#viewAllBtn");
  const manageUsersBtn = $("#manageUsersBtn");
  const usersModal = $("#usersModal");
  const usersTableBody = $("#usersTable tbody");
  const addUserForm = $("#addUserForm");
  const newUserName = $("#newUserName");
  const newUserPass = $("#newUserPass");
  const newUserRole = $("#newUserRole");

  // State
  let employees = [];
  let users = [];
  let currentUser = null;
  let showingTeamOnly = false;

  // Init app
  function init() {
    seedData();
    employees = getEmployees();
    users = getUsers();
    currentUser = getCurrentUser();
    bindEvents();
    refreshFilterOptions();
    render();
  }

  // Events
  function bindEvents() {
    searchInput.addEventListener("input", render);
    filterRole.addEventListener("change", render);
    filterDept.addEventListener("change", render);
    clearFilters.addEventListener("click", () => {
      searchInput.value = "";
      filterRole.value = "";
      filterDept.value = "";
      render();
    });

    loginBtn.addEventListener("click", () => openModal(loginModal));
    closeLogin.addEventListener("click", () => closeModal(loginModal));
    doLogin.addEventListener("click", handleLogin);
    logoutBtn.addEventListener("click", handleLogout);

    addEmployeeBtn.addEventListener("click", () => openEmployeeModal());
    cancelEmpBtn.addEventListener("click", () => closeModal(employeeModal));
    employeeForm.addEventListener("submit", handleEmployeeSave);

    viewMyTeamBtn.addEventListener("click", () => {
      showingTeamOnly = true;
      render();
    });
    viewAllBtn.addEventListener("click", () => {
      showingTeamOnly = false;
      render();
    });

    manageUsersBtn.addEventListener("click", () => openModal(usersModal));
    $("#closeUsers").addEventListener("click", () => closeModal(usersModal));
    addUserForm.addEventListener("submit", handleAddUser);

    // Delegated handlers for employee actions (edit, delete)
    employeesList.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      const action = btn.dataset.action;
      const eid = btn.dataset.id;
      if (action === "edit") openEmployeeModal(eid);
      if (action === "delete") deleteEmployee(eid);
    });

    // delegated for users
    usersTableBody.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      const action = btn.dataset.action;
      const username = btn.dataset.username;
      if (action === "toggle") toggleUserActive(username);
      if (action === "role") changeUserRole(username);
      if (action === "delete") deleteUser(username);
    });
  }

  // Authentication
  function handleLogin() {
    const u = loginUsername.value.trim();
    const p = loginPassword.value;
    const found = users.find((x) => x.username === u && x.password === p);
    if (!found) {
      alert("Invalid credentials");
      return;
    }
    if (!found.active) {
      alert("User is inactive. Contact an admin.");
      return;
    }
    currentUser = { username: found.username, role: found.role };
    setCurrentUser(currentUser);
    closeModal(loginModal);
    loginUsername.value = "";
    loginPassword.value = "";
    render();
  }

  function handleLogout() {
    currentUser = null;
    setCurrentUser(null);
    render();
  }

  // Employee CRUD
  function openEmployeeModal(empId) {
    if (!currentUser || !["hr", "admin"].includes(currentUser.role)) {
      // allow managers and employees to view but not edit
      if (empId && currentUser) {
        // open view-only modal (we'll reuse the form but disable fields)
        const emp = employees.find((e) => e.id === empId);
        if (!emp) return;
        empIdInput.value = emp.id;
        empName.value = emp.name;
        empEmail.value = emp.email;
        empRole.value = emp.role;
        empDept.value = emp.department;
        empManager.value = emp.managerUsername || "";
        employeeModalTitle.textContent = "View Employee";
        $("#saveEmpBtn").classList.add("hidden");
        empName.disabled =
          empEmail.disabled =
          empRole.disabled =
          empDept.disabled =
          empManager.disabled =
            true;
        openModal(employeeModal);
      } else {
        alert("Only HR or Admin can add/edit employees.");
      }
      return;
    }

    if (!empId) {
      employeeModalTitle.textContent = "Add Employee";
      empIdInput.value = "";
      empName.value = "";
      empEmail.value = "";
      empRole.value = "";
      empDept.value = "";
      empManager.value = "";
      $("#saveEmpBtn").classList.remove("hidden");
      empName.disabled =
        empEmail.disabled =
        empRole.disabled =
        empDept.disabled =
        empManager.disabled =
          false;
      openModal(employeeModal);
      return;
    }
    const emp = employees.find((e) => e.id === empId);
    if (!emp) return;
    employeeModalTitle.textContent = "Edit Employee";
    empIdInput.value = emp.id;
    empName.value = emp.name;
    empEmail.value = emp.email;
    empRole.value = emp.role;
    empDept.value = emp.department;
    empManager.value = emp.managerUsername || "";
    $("#saveEmpBtn").classList.remove("hidden");
    empName.disabled =
      empEmail.disabled =
      empRole.disabled =
      empDept.disabled =
      empManager.disabled =
        false;
    openModal(employeeModal);
  }

  function handleEmployeeSave(ev) {
    ev.preventDefault();
    const eid = empIdInput.value;
    const obj = {
      id: eid || id(),
      name: empName.value.trim(),
      email: empEmail.value.trim(),
      role: empRole.value.trim(),
      department: empDept.value.trim(),
      managerUsername: empManager.value.trim(),
    };
    if (eid) {
      // update
      employees = employees.map((e) => (e.id === eid ? obj : e));
    } else {
      employees.push(obj);
    }
    saveEmployees(employees);
    refreshFilterOptions();
    closeModal(employeeModal);
    render();
  }

  function deleteEmployee(eid) {
    if (!currentUser || !["hr", "admin"].includes(currentUser.role)) {
      alert("Only HR or Admin can delete employees.");
      return;
    }
    if (!confirm("Delete this employee?")) return;
    employees = employees.filter((e) => e.id !== eid);
    saveEmployees(employees);
    refreshFilterOptions();
    render();
  }

  // User management (admin)
  function handleAddUser(ev) {
    ev.preventDefault();
    const username = newUserName.value.trim();
    const password = newUserPass.value;
    const role = newUserRole.value;
    if (users.find((u) => u.username === username)) {
      alert("Username already exists");
      return;
    }
    users.push({ username, password, role, active: true });
    saveUsers(users);
    newUserName.value = "";
    newUserPass.value = "";
    newUserRole.value = "employee";
    renderUsersTable();
  }

  function renderUsersTable() {
    usersTableBody.innerHTML = "";
    users = getUsers();
    users.forEach((u) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${u.username}</td>
        <td>${u.role}</td>
        <td>
          <button class="btn" data-action="toggle" data-username="${
            u.username
          }">${u.active ? "Deactivate" : "Activate"}</button>
          <button class="btn" data-action="role" data-username="${
            u.username
          }">Change role</button>
          <button class="btn" data-action="delete" data-username="${
            u.username
          }">Delete</button>
        </td>
      `;
      usersTableBody.appendChild(tr);
    });
  }

  function toggleUserActive(username) {
    if (!confirm("Toggle active state for " + username + "?")) return;
    users = users.map((u) =>
      u.username === username ? { ...u, active: !u.active } : u
    );
    saveUsers(users);
    renderUsersTable();
  }

  function changeUserRole(username) {
    const u = users.find((x) => x.username === username);
    if (!u) return;
    const newRole = prompt(
      "Set role for " + username + " (employee, manager, hr, admin):",
      u.role
    );
    if (!newRole) return;
    if (!["employee", "manager", "hr", "admin"].includes(newRole)) {
      alert("Invalid role");
      return;
    }
    users = users.map((x) =>
      x.username === username ? { ...x, role: newRole } : x
    );
    saveUsers(users);
    renderUsersTable();
    // if changed role of current user, refresh UI
    if (currentUser && currentUser.username === username) {
      currentUser.role = newRole;
      setCurrentUser(currentUser);
      render();
    }
  }

  function deleteUser(username) {
    if (!confirm("Delete user " + username + "?")) return;
    users = users.filter((u) => u.username !== username);
    saveUsers(users);
    renderUsersTable();
  }

  // Rendering
  function render() {
    employees = getEmployees();
    users = getUsers();
    currentUser = getCurrentUser();

    // header / auth UI
    if (currentUser) {
      welcomeText.textContent = `${currentUser.username} (${currentUser.role})`;
      loginBtn.classList.add("hidden");
      logoutBtn.classList.remove("hidden");
    } else {
      welcomeText.textContent = "Not signed in";
      loginBtn.classList.remove("hidden");
      logoutBtn.classList.add("hidden");
    }

    // role-based controls
    addEmployeeBtn.classList.toggle(
      "hidden",
      !(currentUser && ["hr", "admin"].includes(currentUser.role))
    );
    manageUsersBtn.classList.toggle(
      "hidden",
      !(currentUser && currentUser.role === "admin")
    );
    viewMyTeamBtn.classList.toggle(
      "hidden",
      !(currentUser && currentUser.role === "manager")
    );
    viewAllBtn.classList.toggle(
      "hidden",
      !(currentUser && currentUser.role === "manager")
    );

    // users modal
    if (usersModal && !usersModal.classList.contains("hidden")) {
      renderUsersTable();
    }

    // Build filter matches
    const q = (searchInput.value || "").toLowerCase().trim();
    const roleFilter = filterRole.value;
    const deptFilter = filterDept.value;

    let filtered = employees.filter((e) => {
      // manager-only view
      if (showingTeamOnly && currentUser && currentUser.role === "manager") {
        if (e.managerUsername !== currentUser.username) return false;
      }
      // search across name, role, department
      if (q) {
        const hay = `${e.name} ${e.role} ${e.department}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (roleFilter && e.role !== roleFilter) return false;
      if (deptFilter && e.department !== deptFilter) return false;
      return true;
    });

    // Render cards
    employeesList.innerHTML = "";
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "card";
      empty.innerHTML = `<p class="meta">No employees found</p>`;
      employeesList.appendChild(empty);
    } else {
      filtered.forEach((e) => {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <h3>${escapeHtml(e.name)}</h3>
          <div class="meta">${escapeHtml(e.role)} • ${escapeHtml(
          e.department
        )}</div>
          <div class="meta">${escapeHtml(e.email)}</div>
          <div class="meta">Manager: ${escapeHtml(
            e.managerUsername || "—"
          )}</div>
          <div class="actions">
            <button class="btn" data-action="edit" data-id="${
              e.id
            }">View / Edit</button>
            ${
              currentUser && ["hr", "admin"].includes(currentUser.role)
                ? `<button class="btn danger" data-action="delete" data-id="${e.id}">Delete</button>`
                : ""
            }
          </div>
        `;
        employeesList.appendChild(card);
      });
    }
  }

  function refreshFilterOptions() {
    employees = getEmployees();
    const uniqueRoles = Array.from(
      new Set(employees.map((e) => e.role))
    ).sort();
    const uniqueDepts = Array.from(
      new Set(employees.map((e) => e.department))
    ).sort();

    // reset selects
    filterRole.innerHTML = '<option value="">All roles</option>';
    filterDept.innerHTML = '<option value="">All departments</option>';
    uniqueRoles.forEach((r) => {
      const opt = document.createElement("option");
      opt.value = r;
      opt.textContent = r;
      filterRole.appendChild(opt);
    });
    uniqueDepts.forEach((d) => {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      filterDept.appendChild(opt);
    });
  }

  // Modal utilities
  function openModal(mod) {
    mod.classList.remove("hidden");
  }
  function closeModal(mod) {
    mod.classList.add("hidden");
  }

  // Security note escape
  function escapeHtml(s) {
    if (!s) return "";
    return s.replace(
      /[&<>"']/g,
      (m) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[m])
    );
  }

  // On load
  document.addEventListener("DOMContentLoaded", init);
})();
