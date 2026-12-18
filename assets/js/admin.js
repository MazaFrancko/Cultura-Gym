(() => {
  const app = document.querySelector("#app");
  const money = (value) =>
    new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 0,
    }).format(Number(value) || 0);
  const date = (value) =>
    value
      ? new Intl.DateTimeFormat("es-AR", { dateStyle: "medium" }).format(
          new Date(`${String(value).slice(0, 10)}T12:00:00`),
        )
      : "—";
  const time = (value) =>
    new Intl.DateTimeFormat("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  const initials = (m) =>
    `${m.firstName?.[0] || ""}${m.lastName?.[0] || ""}`.toUpperCase();
  const all = () => GymData.getAll(),
    members = () => GymData.getMembers(),
    status = (m) => GymData.getStatus(m);
  let section = "dashboard",
    query = "",
    filter = "Todos",
    sort = "lastName",
    sortDir = 1,
    dateFilter = "",
    editingId = null,
    profileId = null,
    noticeMember = "",
    noticeTemplate = "soon",
    menuOpen = false;
  const nav = [
    ["dashboard", "R", "Resumen"],
    ["members", "S", "Socios"],
    ["fees", "Q", "Cuotas"],
    ["attendance", "A", "Asistencias"],
    ["notices", "N", "Notificaciones"],
  ];
  function render() {
    if (!sessionStorage.getItem("cultura-admin")) {
      document.body.classList.remove("menu-open");
      return renderLogin();
    }
    document.body.classList.toggle(
      "menu-open",
      menuOpen && window.matchMedia("(max-width: 760px)").matches,
    );
    app.innerHTML = `<div class="admin-shell"><aside id="admin-sidebar" class="sidebar ${menuOpen ? "open" : ""}" aria-label="Navegación de administración"><a class="brand" href="/admin"><span class="brand-mark">C</span><span class="brand-copy">CULTURA GYM<small>GESTIÓN DEPORTIVA</small></span></a><div class="nav-label">Administración</div><nav>${nav.map(([id, icon, label]) => `<a href="#${id}" class="nav-link ${section === id ? "active" : ""}" data-section="${id}" aria-label="${label}"><span class="nav-icon">${icon}</span><span>${label}</span></a>`).join("")}</nav><div class="sidebar-bottom">Sistema de gestión<br>Datos guardados en este navegador</div></aside><button class="sidebar-scrim" type="button" data-action="close-menu" aria-label="Cerrar menú"></button><main class="admin-main"><header class="topbar"><div class="topbar-start"><button class="mobile-menu" type="button" data-action="toggle-menu" aria-label="${menuOpen ? "Cerrar" : "Abrir"} menú de navegación" aria-expanded="${menuOpen}" aria-controls="admin-sidebar"><span class="burger-icon" aria-hidden="true"></span></button><div class="topbar-title">${nav.find((x) => x[0] === section)?.[2] || "Gestión"}</div></div><div class="user-chip"><span class="avatar">CG</span><span class="user-name">Recepción</span><button class="btn ghost small" data-action="logout">Salir</button></div></header><div class="content">${renderSection()}</div></main></div><div id="modal-root"></div>`;
  }
  function renderLogin() {
    app.innerHTML = `<main class="login-screen"><form class="login-card" id="login-form"><div class="brand"><span class="brand-mark">C</span><span>CULTURA GYM</span></div><div class="eyebrow">Panel administrativo</div><h1>Bienvenido de nuevo</h1><p>Ingresá para gestionar el gimnasio.</p><div class="field"><label for="username">Usuario o correo</label><input id="username" name="username" autocomplete="username" required placeholder="recepcion"></div><div class="field"><label for="password">Contraseña</label><input id="password" name="password" type="password" autocomplete="current-password" required placeholder="••••••••"></div><div id="login-error"></div><button class="btn" type="submit">Iniciar sesión</button><div class="demo-hint"><b>Acceso de demostración</b><br>Usuario: <b>recepcion</b> · Contraseña: <b>cultura2025</b></div><div class="login-footer">Prototipo local · No hay cuentas reales conectadas</div></form></main>`;
  }
  function renderSection() {
    if (section === "members") return renderMembers();
    if (section === "fees") return renderFees();
    if (section === "attendance") return renderAttendance();
    if (section === "notices") return renderNotices();
    return renderDashboard();
  }
  function heading(title, sub, button = "") {
    return `<div class="page-heading"><div><div class="eyebrow">CULTURA GYM / ${title}</div><h1>${title}</h1><p>${sub}</p></div>${button}</div>`;
  }
  function metric(label, value, note, icon) {
    return `<article class="panel stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon" aria-hidden="true">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></article>`;
  }
  function renderDashboard() {
    const data = all(),
      ms = data.members,
      today = new Date().toISOString().slice(0, 10),
      counts = ms.reduce((a, m) => (a[status(m)]++, a), {
        Vigente: 0,
        "Por vencer": 0,
        Vencida: 0,
      }),
      todayAtt = data.attendances.filter((a) => a.at.slice(0, 10) === today),
      active = counts.Vigente + counts["Por vencer"];
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = d.toISOString().slice(0, 10);
      return {
        key,
        label: new Intl.DateTimeFormat("es-AR", { weekday: "short" })
          .format(d)
          .replace(".", ""),
        count: data.attendances.filter((a) => a.at.slice(0, 10) === key).length,
      };
    });
    const max = Math.max(...days.map((d) => d.count), 1);
    const signupMonths = Array.from({ length: 6 }, (_, i) => {
      const month = new Date();
      month.setDate(1);
      month.setMonth(month.getMonth() - (5 - i));
      const key = month.toISOString().slice(0, 7);
      return {
        key,
        label: new Intl.DateTimeFormat("es-AR", { month: "short" })
          .format(month)
          .replace(".", ""),
        count: ms.filter((m) => m.joinedAt?.slice(0, 7) === key).length,
      };
    });
    const signupMax = Math.max(...signupMonths.map((m) => m.count), 1);
    const recent = GymData.getAttendances().slice(0, 6);
    const total = ms.length || 1;
    return `${heading("Resumen", "Vista general de la actividad del gimnasio.", `<button class="btn secondary" data-action="reset">Restaurar demo</button>`)}<section class="stats-grid">${metric("Socios registrados", ms.length, "Base total", "S")}${metric("Socios activos", active, `${Math.round((active / total) * 100)}% de la base`, "A")}${metric("Cuotas vencidas", counts.Vencida, "Requieren seguimiento", "!")}${metric("Próximos a vencer", counts["Por vencer"], "En los próximos 5 días", "5d")}${metric("Asistencias hoy", todayAtt.length, "Ingresos registrados", "↗")}</section><section class="dashboard-grid"><article class="panel section-panel"><div class="section-head"><h2>Asistencias de la semana</h2><span class="eyebrow">ÚLTIMOS 7 DÍAS</span></div><div class="week-chart">${days.map((d, i) => `<div class="chart-day"><div class="chart-bar ${i === 6 ? "today" : ""}" style="height:${Math.max(5, (d.count / max) * 78)}%"><span>${d.count}</span></div><small>${d.label}</small></div>`).join("")}</div></article><article class="panel section-panel"><div class="section-head"><h2>Estado de socios</h2><span class="eyebrow">${ms.length} EN TOTAL</span></div><div class="split-stats">${[
      ["Activos", active, ""],
      ["Inactivos", counts.Vencida, "inactive"],
    ]
      .map(
        ([label, val, cls]) =>
          `<div class="split-row"><span>${label}</span><div class="track ${cls}"><span style="width:${Math.max(2, (val / total) * 100)}%"></span></div><b>${val}</b></div>`,
      )
      .join(
        "",
      )}</div><div class="notice-box" style="margin:22px 0 0">${counts.Vencida + counts["Por vencer"]} cuotas requieren atención.</div></article></section><section class="dashboard-grid" style="grid-template-columns:1fr"><article class="panel section-panel"><div class="section-head"><h2>Inscripciones por mes</h2><span class="eyebrow">ÚLTIMOS 6 MESES</span></div><div class="week-chart">${signupMonths.map((month, i) => `<div class="chart-day"><div class="chart-bar ${i === 5 ? "today" : ""}" style="height:${Math.max(5, (month.count / signupMax) * 78)}%"><span>${month.count}</span></div><small>${month.label}</small></div>`).join("")}</div></article></section><section class="dashboard-grid"><article class="panel section-panel"><div class="section-head"><h2>Ingresos recientes</h2><button class="btn ghost small" data-section="attendance">Ver asistencias</button></div>${
      recent.length
        ? recent
            .map((a) => {
              const m = ms.find((x) => x.id === a.memberId);
              return m
                ? `<div class="recent-row"><div class="recent-person"><div class="mini-avatar">${escapeHtml(initials(m))}</div><div><b>${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</b><small>${escapeHtml(m.id)}</small></div></div><div class="recent-time">Hoy, ${time(a.at)}</div></div>`
                : "";
            })
            .join("")
        : '<div class="empty">Todavía no hay ingresos registrados.</div>'
    }</article><article class="panel section-panel"><div class="section-head"><h2>Altas recientes</h2><button class="btn ghost small" data-section="members">Ver socios</button></div>${ms
      .slice()
      .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
      .slice(0, 5)
      .map(
        (m) =>
          `<div class="recent-row"><div class="recent-person"><div class="mini-avatar">${escapeHtml(initials(m))}</div><div><b>${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</b><small>Alta ${date(m.joinedAt)}</small></div></div><span class="status ${statusClass(status(m))}">${status(m)}</span></div>`,
      )
      .join("")}</article></section>`;
  }
  function statusClass(s) {
    return s === "Vigente"
      ? "good"
      : s === "Por vencer"
        ? "warn"
        : s === "Vencida"
          ? "bad"
          : "neutral";
  }
  function renderMembers() {
    let list = members()
      .filter((m) =>
        `${m.firstName} ${m.lastName} ${m.dni} ${m.id}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      )
      .filter((m) => filter === "Todos" || status(m) === filter)
      .sort(
        (a, b) =>
          String(a[sort] || "").localeCompare(String(b[sort] || ""), "es", {
            numeric: true,
          }) * sortDir,
      );
    return `${heading("Socios", "Administrá perfiles, membresías y actividad.", `<button class="btn" data-action="new-member">＋ Nuevo socio</button>`)}<section class="panel"><div class="section-panel"><div class="toolbar"><input class="search-input" id="member-search" value="${escapeHtml(query)}" placeholder="Buscar nombre, DNI o número…" aria-label="Buscar socios"><select class="search-input" id="member-filter" aria-label="Filtrar por estado">${["Todos", "Vigente", "Por vencer", "Vencida"].map((s) => `<option ${filter === s ? "selected" : ""}>${s}</option>`).join("")}</select><span class="muted">${list.length} socios</span></div></div><div class="table-wrap"><table><thead><tr><th><button class="btn ghost small" data-sort="id">Socio ↕</button></th><th><button class="btn ghost small" data-sort="lastName">Nombre ↕</button></th><th>DNI</th><th>Teléfono</th><th>Correo</th><th>Inscripción</th><th><button class="btn ghost small" data-sort="expiresAt">Vencimiento ↕</button></th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${list.length ? list.map((m) => `<tr><td><b>${escapeHtml(m.id)}</b></td><td><span class="member-name">${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</span></td><td>${escapeHtml(m.dni)}</td><td>${escapeHtml(m.phone)}</td><td>${escapeHtml(m.email)}</td><td>${date(m.joinedAt)}</td><td>${date(m.expiresAt)}</td><td><span class="status ${statusClass(status(m))}">${status(m)}</span></td><td><div class="table-actions"><button class="icon-button" data-action="profile" data-id="${m.id}" title="Ver ficha" aria-label="Ver ficha de ${escapeHtml(m.firstName)}">↗</button><button class="icon-button" data-action="edit-member" data-id="${m.id}" title="Editar" aria-label="Editar ${escapeHtml(m.firstName)}">✎</button><button class="icon-button" data-action="payment" data-id="${m.id}" title="Registrar pago" aria-label="Registrar pago de ${m.firstName}">$</button></div></td></tr>`).join("") : `<tr><td colspan="9" class="empty">No encontramos socios con esos criterios.</td></tr>`}</tbody></table></div></section>`;
  }
  function renderFees() {
    const list = members()
      .filter(
        (m) =>
          filter === "Todos" ||
          (filter === "Vigentes" && status(m) === "Vigente") ||
          (filter === "Por vencer" && status(m) === "Por vencer") ||
          (filter === "Vencidas" && status(m) === "Vencida"),
      )
      .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
    return `${heading("Cuotas", "Controlá estados y registrá pagos de membresías.")}<section class="panel"><div class="section-panel"><div class="toolbar"><select class="search-input" id="fee-filter">${["Todos", "Vigentes", "Por vencer", "Vencidas"].map((s) => `<option ${filter === s ? "selected" : ""}>${s}</option>`).join("")}</select><span class="muted">Los estados se calculan automáticamente según el vencimiento.</span></div></div><div class="table-wrap"><table><thead><tr><th>Socio</th><th>Documento</th><th>Membresía</th><th>Importe de referencia</th><th>Vencimiento</th><th>Estado</th><th>Historial</th><th></th></tr></thead><tbody>${list.map((m) => `<tr><td class="member-name">${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</td><td>${escapeHtml(m.dni)}</td><td>${escapeHtml(m.membership)}</td><td>${money(m.fee)}</td><td>${date(m.expiresAt)}</td><td><span class="status ${statusClass(status(m))}">${status(m)}</span></td><td>${(m.payments || []).length} pagos</td><td><button class="btn secondary small" data-action="payment" data-id="${m.id}">Registrar pago</button></td></tr>`).join("")}</tbody></table></div></section>`;
  }
  function renderAttendance() {
    const ms = members(),
      list = GymData.getAttendances().filter((a) => {
        const m = ms.find((x) => x.id === a.memberId);
        return (
          (!query ||
            `${m?.firstName} ${m?.lastName} ${m?.dni}`
              .toLowerCase()
              .includes(query.toLowerCase())) &&
          (!dateFilter || a.at.slice(0, 10) === dateFilter)
        );
      });
    const today = new Date().toISOString().slice(0, 10),
      todayCount = GymData.getAttendances().filter(
        (a) => a.at.slice(0, 10) === today,
      ).length,
      week = new Date();
    week.setDate(week.getDate() - 7);
    const weekCount = GymData.getAttendances().filter(
      (a) => new Date(a.at) >= week,
    ).length;
    return `${heading("Asistencias", "Ingresos registrados desde el portal de socios.")}<section class="stats-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${metric("Ingresos hoy", todayCount, "Jornada actual", "↗")}${metric("Últimos 7 días", weekCount, "Concurrencia semanal", "7")}${metric("Registros totales", GymData.getAttendances().length, "Historial de demostración", "T")}</section><section class="panel"><div class="section-panel"><div class="toolbar"><input class="search-input" id="attendance-search" value="${escapeHtml(query)}" placeholder="Buscar por socio o DNI…" aria-label="Buscar asistencias"><div class="field"><label for="attendance-date">Fecha</label><input class="search-input" type="date" id="attendance-date" value="${dateFilter}"></div><button class="btn secondary small" data-action="clear-filters">Limpiar filtros</button></div></div><div class="table-wrap"><table><thead><tr><th>Socio</th><th>DNI</th><th>Fecha</th><th>Hora de ingreso</th><th>Asistencias totales</th></tr></thead><tbody>${
      list.length
        ? list
            .map((a) => {
              const m = ms.find((x) => x.id === a.memberId);
              return m
                ? `<tr><td class="member-name"><button class="btn ghost small" data-action="profile" data-id="${m.id}">${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)}</button></td><td>${escapeHtml(m.dni)}</td><td>${date(a.at)}</td><td>${time(a.at)}</td><td>${GymData.attendanceFor(m.id).length}</td></tr>`
                : "";
            })
            .join("")
        : `<tr><td colspan="5" class="empty">No hay asistencias para mostrar.</td></tr>`
    }</tbody></table></div></section>`;
  }
  function renderNotices() {
    const list = members().filter(
      (m) => status(m) === "Por vencer" || status(m) === "Vencida",
    );
    const selected = members().find((m) => m.id === noticeMember) || list[0];
    if (!noticeMember && selected) noticeMember = selected.id;
    const expired = selected && status(selected) === "Vencida",
      suggested = expired ? "expired" : "soon";
    if (selected && noticeTemplate === "auto") noticeTemplate = suggested;
    const subject =
      noticeTemplate === "expired"
        ? "Tu cuota de CULTURA GYM está vencida"
        : "Tu cuota de CULTURA GYM está próxima a vencer";
    const body = selected
      ? noticeTemplate === "expired"
        ? `Hola, ${selected.firstName}.\n\nTu membresía de CULTURA GYM venció el ${date(selected.expiresAt)}. Para seguir entrenando, acercate a recepción para regularizar tu cuota.\n\n¡Te esperamos!\nCULTURA GYM.`
        : `Hola, ${selected.firstName}.\n\nTe recordamos que tu membresía de CULTURA GYM está próxima a vencer.\n\nFecha de vencimiento: ${date(selected.expiresAt)}.\n\n¡Te esperamos para seguir entrenando!\nCULTURA GYM.`
      : "";
    return `${heading("Notificaciones", "Prepará avisos para socios con cuotas por vencer o vencidas.")}<section class="panel section-panel"><div class="toolbar" style="justify-content:space-between"><div><h2 style="font-size:16px;margin-bottom:4px">Seguimiento de cuotas</h2><p class="muted" style="margin:0">${list.length} socios necesitan atención</p></div><span class="eyebrow">SIMULACIÓN LOCAL</span></div><div class="toolbar" style="margin-top:20px;align-items:flex-end"><div class="field" style="flex:1;min-width:220px"><label for="notice-member">Socio</label><select id="notice-member" class="search-input">${list.map((m) => `<option value="${escapeHtml(m.id)}" ${selected?.id === m.id ? "selected" : ""}>${escapeHtml(m.firstName)} ${escapeHtml(m.lastName)} · ${status(m)}</option>`).join("")}</select></div><div class="field" style="flex:1;min-width:220px"><label for="notice-template">Plantilla</label><select id="notice-template" class="search-input"><option value="soon" ${noticeTemplate === "soon" ? "selected" : ""}>Próximo vencimiento</option><option value="expired" ${noticeTemplate === "expired" ? "selected" : ""}>Cuota vencida</option></select></div></div>${selected ? `<div class="form-grid" style="margin-top:18px"><div class="field wide"><label>Correo registrado</label><input readonly value="${escapeHtml(selected.email)}"></div><div class="field wide"><label for="notice-subject">Asunto editable</label><input id="notice-subject" value="${escapeHtml(subject)}"></div><div class="field wide"><label for="notice-body">Mensaje editable</label><textarea id="notice-body">${escapeHtml(body)}</textarea></div></div><div class="toolbar" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-action="send-notice">Simular envío</button></div>` : '<div class="empty">No hay socios próximos a vencer o vencidos.</div>'}<p class="muted" style="font-size:11px;margin:16px 0 0">La acción solo guarda un registro de simulación. No se envía ningún correo.</p></section><section class="panel section-panel" style="margin-top:14px"><div class="section-head"><h2>Actividad de notificaciones</h2><span class="eyebrow">${GymData.getNotifications().length} SIMULACIONES</span></div>${
      GymData.getNotifications()
        .slice(0, 5)
        .map(
          (n) =>
            `<div class="recent-row"><div><b>${escapeHtml(n.subject)}</b><div class="muted">${escapeHtml(n.email)} · Envío simulado</div></div><small class="muted">${date(n.simulatedAt)} ${time(n.simulatedAt)}</small></div>`,
        )
        .join("") || '<div class="empty">Todavía no hay simulaciones.</div>'
    }</section>`;
  }
  function escapeHtml(value = "") {
    return String(value).replace(
      /[&<>"']/g,
      (char) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char],
    );
  }
  function openModal(html) {
    document.querySelector("#modal-root").innerHTML =
      `<div class="overlay" data-action="overlay-close"><section class="modal" role="dialog" aria-modal="true">${html}</section></div>`;
  }
  function closeModal() {
    document.querySelector("#modal-root").innerHTML = "";
  }
  function memberForm(member) {
    const m = member || {
      firstName: "",
      lastName: "",
      dni: "",
      phone: "",
      email: "",
      joinedAt: new Date().toISOString().slice(0, 10),
      membership: "Plan mensual",
      expiresAt: "",
      fee: 18500,
      notes: "",
    };
    editingId = member?.id || null;
    openModal(
      `<div class="modal-head"><div><div class="eyebrow">${member ? "Actualizar perfil" : "Alta de socio"}</div><h2>${member ? "Editar socio" : "Nuevo socio"}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Cerrar">×</button></div><form id="member-form"><div class="form-grid"><div class="field"><label for="firstName">Nombre *</label><input id="firstName" name="firstName" required value="${escapeHtml(m.firstName)}"></div><div class="field"><label for="lastName">Apellido *</label><input id="lastName" name="lastName" required value="${escapeHtml(m.lastName)}"></div><div class="field"><label for="dni">DNI *</label><input id="dni" name="dni" required inputmode="numeric" pattern="[0-9]{7,9}" value="${escapeHtml(m.dni)}"></div><div class="field"><label for="phone">Teléfono *</label><input id="phone" name="phone" required value="${escapeHtml(m.phone)}"></div><div class="field"><label for="email">Correo electrónico *</label><input id="email" name="email" type="email" required value="${escapeHtml(m.email)}"></div><div class="field"><label for="joinedAt">Fecha de inscripción *</label><input id="joinedAt" name="joinedAt" type="date" required value="${m.joinedAt}"></div><div class="field"><label for="membership">Membresía *</label><select id="membership" name="membership"><option ${m.membership === "Plan mensual" ? "selected" : ""}>Plan mensual</option><option ${m.membership === "Plan trimestral" ? "selected" : ""}>Plan trimestral</option><option ${m.membership === "Plan libre" ? "selected" : ""}>Plan libre</option></select></div><div class="field"><label for="expiresAt">Vencimiento *</label><input id="expiresAt" name="expiresAt" type="date" required value="${m.expiresAt}"></div><div class="field"><label for="fee">Importe de referencia (ARS)</label><input id="fee" name="fee" type="number" min="0" value="${m.fee || 0}"></div><div class="field wide"><label for="notes">Observaciones</label><textarea id="notes" name="notes">${escapeHtml(m.notes || "")}</textarea></div></div><div id="form-error" class="login-error"></div><div class="modal-actions"><button type="button" class="btn secondary" data-action="close-modal">Cancelar</button><button class="btn" type="submit">${member ? "Guardar cambios" : "Crear socio"}</button></div></form>`,
    );
  }
  function paymentForm(member) {
    openModal(
      `<div class="modal-head"><div><div class="eyebrow">Cuotas / Pago</div><h2>Registrar pago</h2><p class="muted" style="margin:0">${member.firstName} ${member.lastName} · ${member.id}</p></div><button class="icon-button" data-action="close-modal" aria-label="Cerrar">×</button></div><form id="payment-form" data-member="${member.id}"><div class="form-grid"><div class="field"><label for="payment-date">Fecha del pago *</label><input id="payment-date" name="date" type="date" required value="${new Date().toISOString().slice(0, 10)}"></div><div class="field"><label for="payment-amount">Importe (ARS) *</label><input id="payment-amount" name="amount" type="number" min="1" required value="${member.fee || 0}"></div><div class="field"><label for="payment-membership">Membresía *</label><select id="payment-membership" name="membership"><option ${member.membership === "Plan mensual" ? "selected" : ""}>Plan mensual</option><option ${member.membership === "Plan trimestral" ? "selected" : ""}>Plan trimestral</option><option ${member.membership === "Plan libre" ? "selected" : ""}>Plan libre</option></select></div><div class="field"><label for="payment-expiry">Nuevo vencimiento *</label><input id="payment-expiry" name="expiresAt" type="date" required value="${member.expiresAt > new Date().toISOString().slice(0, 10) ? member.expiresAt : ""}"></div><div class="field wide"><label for="payment-notes">Observaciones</label><textarea id="payment-notes" name="notes"></textarea></div></div><div id="form-error" class="login-error"></div><div class="modal-actions"><button type="button" class="btn secondary" data-action="close-modal">Cancelar</button><button class="btn" type="submit">Guardar pago</button></div></form><div class="muted" style="font-size:11px;margin-top:12px">${(member.payments || []).length} pagos anteriores conservados.</div>`,
    );
  }
  function profile(member) {
    const visits = GymData.attendanceFor(member.id),
      week = new Date();
    week.setDate(week.getDate() - 7);
    const month = new Date();
    month.setDate(month.getDate() - 30);
    const payments = member.payments || [];
    profileId = member.id;
    openModal(
      `<div class="modal-head"><div><div class="eyebrow">Ficha individual / ${escapeHtml(member.id)}</div><h2>Perfil del socio</h2></div><button class="icon-button" data-action="close-modal" aria-label="Cerrar">×</button></div><div class="member-hero"><div class="avatar">${initials(member)}</div><div><h3 style="margin:0 0 3px">${escapeHtml(member.firstName)} ${escapeHtml(member.lastName)}</h3><span class="status ${statusClass(status(member))}">${status(member)}</span></div><div style="margin-left:auto;text-align:right"><div class="attendance-count">${visits.length}</div><div class="eyebrow">Asistencias totales</div></div></div><div class="detail-grid"><div class="detail-item"><small>DNI</small><b>${escapeHtml(member.dni)}</b></div><div class="detail-item"><small>Teléfono</small><b>${escapeHtml(member.phone)}</b></div><div class="detail-item"><small>Correo</small><b>${escapeHtml(member.email)}</b></div><div class="detail-item"><small>Inscripción</small><b>${date(member.joinedAt)}</b></div><div class="detail-item"><small>Membresía</small><b>${escapeHtml(member.membership)}</b></div><div class="detail-item"><small>Vencimiento</small><b>${date(member.expiresAt)}</b></div><div class="detail-item"><small>Asistencias · 7 días</small><b>${visits.filter((a) => new Date(a.at) >= week).length}</b></div><div class="detail-item"><small>Asistencias · 30 días</small><b>${visits.filter((a) => new Date(a.at) >= month).length}</b></div><div class="detail-item"><small>Cuota ref.</small><b>${money(member.fee)}</b></div></div>${member.notes ? `<p class="muted" style="margin:14px 0 0"><b>Observaciones:</b> ${escapeHtml(member.notes)}</p>` : ""}<div class="section-head" style="margin-top:22px"><h2>Historial de cuotas</h2><span class="eyebrow">${payments.length} REGISTROS</span></div><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Importe</th><th>Membresía</th><th>Vencimiento</th></tr></thead><tbody>${payments.length ? payments.map((p) => `<tr><td>${date(p.date)}</td><td>${money(p.amount)}</td><td>${p.membership}</td><td>${date(p.expiresAt)}</td></tr>`).join("") : '<tr><td colspan="4" class="empty">Sin pagos registrados</td></tr>'}</tbody></table></div><div class="section-head" style="margin-top:18px"><h2>Últimas asistencias</h2><span class="eyebrow">${visits.length} TOTAL</span></div><div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Hora</th></tr></thead><tbody>${
        visits
          .slice(0, 5)
          .map((a) => `<tr><td>${date(a.at)}</td><td>${time(a.at)}</td></tr>`)
          .join("") ||
        '<tr><td colspan="2" class="empty">Sin asistencias registradas</td></tr>'
      }</tbody></table></div><div class="modal-actions"><button class="btn danger small" data-action="delete-member" data-id="${member.id}">Eliminar socio</button><button class="btn secondary" data-action="edit-member" data-id="${member.id}">Editar datos</button><button class="btn" data-action="payment" data-id="${member.id}">Registrar pago</button></div>`,
    );
  }
  function toast(message) {
    const old = document.querySelector(".toast");
    old?.remove();
    const el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.textContent = message;
    document.body.append(el);
    setTimeout(() => el.remove(), 2800);
  }
  function goSection(id) {
    menuOpen = false;
    section = id;
    query = "";
    filter = "Todos";
    dateFilter = "";
    render();
    window.scrollTo(0, 0);
  }
  app.addEventListener("click", (event) => {
    const sectionLink = event.target.closest("[data-section]");
    if (sectionLink) {
      event.preventDefault();
      goSection(sectionLink.dataset.section);
      return;
    }
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "toggle-menu") {
      menuOpen = !menuOpen;
      render();
      document.querySelector(".mobile-menu")?.focus();
      return;
    }
    if (action === "close-menu") {
      menuOpen = false;
      render();
      document.querySelector(".mobile-menu")?.focus();
      return;
    }
    if (action === "logout") {
      sessionStorage.removeItem("cultura-admin");
      render();
    }
    if (action === "close-modal") closeModal();
    if (action === "overlay-close" && event.target === button) closeModal();
    if (action === "new-member") memberForm();
    if (action === "edit-member") {
      const m = GymData.getMember(id || profileId);
      if (m) memberForm(m);
    }
    if (action === "profile") {
      const m = GymData.getMember(id);
      if (m) profile(m);
    }
    if (action === "payment") {
      const m = GymData.getMember(id || profileId);
      if (m) paymentForm(m);
    }
    if (action === "delete-member") {
      const m = GymData.getMember(id || profileId);
      if (
        m &&
        confirm(
          `¿Eliminar a ${m.firstName} ${m.lastName}? Esta acción no se puede deshacer.`,
        )
      ) {
        GymData.deleteMember(m.id);
        closeModal();
        render();
        toast("Socio eliminado.");
      }
    }
    if (
      action === "reset" &&
      confirm(
        "¿Restaurar todos los datos a la demostración inicial? Se perderán los cambios guardados.",
      )
    ) {
      GymData.reset();
      render();
      toast("Datos de demostración restaurados.");
    }
    if (action === "send-notice") {
      const m = GymData.getMember(noticeMember);
      if (!m) return;
      GymData.addNotification({
        memberId: m.id,
        email: m.email,
        subject: document.querySelector("#notice-subject").value,
        body: document.querySelector("#notice-body").value,
      });
      toast("Simulación guardada. No se envió ningún correo.");
      render();
    }
    if (action === "clear-filters") {
      query = "";
      dateFilter = "";
      render();
    }
    if (button.dataset.sort) {
      const key = button.dataset.sort;
      if (sort === key) sortDir *= -1;
      else {
        sort = key;
        sortDir = 1;
      }
      render();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuOpen) {
      menuOpen = false;
      render();
      document.querySelector(".mobile-menu")?.focus();
    }
  });
  window.addEventListener("resize", () => {
    if (!window.matchMedia("(max-width: 760px)").matches && menuOpen) {
      menuOpen = false;
      render();
    }
  });
  app.addEventListener("input", (event) => {
    if (
      event.target.id === "member-search" ||
      event.target.id === "attendance-search"
    ) {
      query = event.target.value;
      const pos = event.target.selectionStart;
      render();
      const el = document.querySelector(`#${event.target.id}`);
      el?.focus();
      el?.setSelectionRange(pos, pos);
    }
  });
  app.addEventListener("change", (event) => {
    if (event.target.id === "member-filter") {
      filter = event.target.value;
      render();
    }
    if (event.target.id === "fee-filter") {
      filter = event.target.value;
      render();
    }
    if (event.target.id === "attendance-date") {
      dateFilter = event.target.value;
      render();
    }
    if (event.target.id === "notice-member") {
      noticeMember = event.target.value;
      noticeTemplate = "auto";
      render();
    }
    if (event.target.id === "notice-template") {
      noticeTemplate = event.target.value;
      render();
    }
  });
  app.addEventListener("submit", (event) => {
    event.preventDefault();
    if (event.target.id === "login-form") {
      const form = new FormData(event.target),
        user = form.get("username").trim(),
        pass = form.get("password");
      if (user === "recepcion" && pass === "cultura2025") {
        sessionStorage.setItem("cultura-admin", "demo");
        section = "dashboard";
        render();
      } else
        document.querySelector("#login-error").innerHTML =
          '<p class="login-error">Credenciales incorrectas. Usá los datos de demostración indicados.</p>';
    }
    if (event.target.id === "member-form") {
      const values = Object.fromEntries(new FormData(event.target));
      values.fee = Number(values.fee || 0);
      try {
        if (editingId) GymData.updateMember(editingId, values);
        else GymData.createMember(values);
        closeModal();
        render();
        toast(editingId ? "Cambios guardados." : "Socio registrado.");
      } catch (error) {
        document.querySelector("#form-error").textContent = error.message;
      }
    }
    if (event.target.id === "payment-form") {
      const values = Object.fromEntries(new FormData(event.target));
      values.amount = Number(values.amount);
      try {
        GymData.registerPayment(
          document.querySelector("#payment-form").dataset.member,
          values,
        );
        closeModal();
        render();
        toast("Pago registrado y vencimiento actualizado.");
      } catch (error) {
        document.querySelector("#form-error").textContent = error.message;
      }
    }
  });
  document.addEventListener("click", (event) => {
    if (
      event.target.closest('[data-action="payment"]') &&
      event.target.closest("#modal-root")
    ) {
      const b = event.target.closest('[data-action="payment"]');
      const form = document.querySelector("#payment-form");
      if (form) form.dataset.member = b.dataset.id || profileId;
    }
  });
  window.addEventListener("gym:data-updated", () => {
    if (
      sessionStorage.getItem("cultura-admin") &&
      document.querySelector("#modal-root")?.innerHTML === ""
    )
      render();
  });
  render();
})();
