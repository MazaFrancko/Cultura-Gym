(function (global) {
  const KEY = "cultura-gym-demo-v1";
  const daysFromNow = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().slice(0, 10);
  };
  const minutesAgo = (minutes) =>
    new Date(Date.now() - minutes * 60000).toISOString();
  const seedMembers = [
    [
      "CG-001",
      "Lucía",
      "Fernández",
      "30124567",
      "264 512-3401",
      "lucia.fernandez@email.com",
      -290,
      24,
      "Plan mensual",
      18500,
    ],
    [
      "CG-002",
      "Mateo",
      "Gómez",
      "32876901",
      "264 430-1288",
      "mateo.gomez@email.com",
      -260,
      2,
      "Plan mensual",
      18500,
    ],
    [
      "CG-003",
      "Valentina",
      "Pérez",
      "34112890",
      "264 501-7720",
      "valentina.perez@email.com",
      -230,
      -8,
      "Plan trimestral",
      49000,
    ],
    [
      "CG-004",
      "Santiago",
      "López",
      "31560987",
      "264 612-4402",
      "santiago.lopez@email.com",
      -210,
      18,
      "Plan mensual",
      18500,
    ],
    [
      "CG-005",
      "Martina",
      "Rodríguez",
      "35903124",
      "264 544-9820",
      "martina.rodriguez@email.com",
      -180,
      0,
      "Plan mensual",
      18500,
    ],
    [
      "CG-006",
      "Benjamín",
      "Sánchez",
      "30221789",
      "264 473-0091",
      "benjamin.sanchez@email.com",
      -160,
      -21,
      "Plan libre",
      22000,
    ],
    [
      "CG-007",
      "Emma",
      "Torres",
      "36654012",
      "264 588-3044",
      "emma.torres@email.com",
      -140,
      12,
      "Plan mensual",
      18500,
    ],
    [
      "CG-008",
      "Joaquín",
      "Díaz",
      "33789102",
      "264 611-5528",
      "joaquin.diaz@email.com",
      -120,
      30,
      "Plan trimestral",
      49000,
    ],
    [
      "CG-009",
      "Catalina",
      "Romero",
      "37901234",
      "264 520-1146",
      "catalina.romero@email.com",
      -100,
      -3,
      "Plan mensual",
      18500,
    ],
    [
      "CG-010",
      "Tomás",
      "Álvarez",
      "32450988",
      "264 400-2891",
      "tomas.alvarez@email.com",
      -88,
      6,
      "Plan mensual",
      18500,
    ],
    [
      "CG-011",
      "Sofía",
      "Ruiz",
      "35544321",
      "264 499-6610",
      "sofia.ruiz@email.com",
      -65,
      -15,
      "Plan libre",
      22000,
    ],
    [
      "CG-012",
      "Felipe",
      "Acosta",
      "31223456",
      "264 561-7742",
      "felipe.acosta@email.com",
      -52,
      20,
      "Plan mensual",
      18500,
    ],
    [
      "CG-013",
      "Olivia",
      "Castro",
      "36881234",
      "264 405-3308",
      "olivia.castro@email.com",
      -35,
      4,
      "Plan mensual",
      18500,
    ],
    [
      "CG-014",
      "Thiago",
      "Molina",
      "33998765",
      "264 482-2094",
      "thiago.molina@email.com",
      -20,
      -1,
      "Plan trimestral",
      49000,
    ],
    [
      "CG-015",
      "Renata",
      "Herrera",
      "38123456",
      "264 599-9180",
      "renata.herrera@email.com",
      -8,
      28,
      "Plan mensual",
      18500,
    ],
  ].map((m, i) => ({
    id: m[0],
    firstName: m[1],
    lastName: m[2],
    dni: m[3],
    phone: m[4],
    email: m[5],
    joinedAt: daysFromNow(m[6]),
    expiresAt: daysFromNow(m[7]),
    membership: m[8],
    fee: m[9],
    notes: "",
    payments: [
      {
        id: `P-${i + 1}`,
        date: daysFromNow(-7),
        amount: m[9],
        membership: m[8],
        expiresAt: daysFromNow(m[7]),
        notes: "Pago de demostración",
      },
    ],
  }));
  function makeDemo() {
    const attendances = [];
    for (let day = 0; day < 7; day++) {
      const count = [5, 8, 6, 10, 7, 4, 3][day];
      for (let i = 0; i < count; i++) {
        const date = new Date();
        date.setDate(date.getDate() - day);
        date.setHours(7 + ((i * 2 + day) % 12), (i * 13) % 60, 0, 0);
        const member = seedMembers[(i * 3 + day) % seedMembers.length];
        attendances.push({
          id: `A-${day}-${i}`,
          memberId: member.id,
          at: date.toISOString(),
        });
      }
    }
    return {
      members: seedMembers,
      attendances,
      notifications: [],
      initializedAt: new Date().toISOString(),
    };
  }
  function read() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY));
      if (parsed && Array.isArray(parsed.members)) return parsed;
    } catch (_) {}
    const demo = makeDemo();
    write(demo);
    return demo;
  }
  function write(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
    global.dispatchEvent(new CustomEvent("gym:data-updated"));
    return data;
  }
  function getStatus(member) {
    const diff = Math.ceil(
      (new Date(`${member.expiresAt}T23:59:59`) - new Date()) / 86400000,
    );
    return diff < 0 ? "Vencida" : diff <= 5 ? "Por vencer" : "Vigente";
  }
  const api = {
    key: KEY,
    getAll: read,
    getMembers: () => read().members,
    getMember(id) {
      return read().members.find((m) => m.id === id);
    },
    createMember(input) {
      const data = read();
      if (data.members.some((m) => m.dni === input.dni))
        throw new Error("Ya existe un socio con ese DNI.");
      const member = {
        ...input,
        id: `CG-${String(Date.now()).slice(-6)}`,
        payments: [],
      };
      data.members.unshift(member);
      write(data);
      return member;
    },
    updateMember(id, input) {
      const data = read(),
        i = data.members.findIndex((m) => m.id === id);
      if (i < 0) throw new Error("No se encontró el socio.");
      if (data.members.some((m) => m.dni === input.dni && m.id !== id))
        throw new Error("Ya existe un socio con ese DNI.");
      data.members[i] = { ...data.members[i], ...input };
      write(data);
      return data.members[i];
    },
    deleteMember(id) {
      const data = read();
      data.members = data.members.filter((m) => m.id !== id);
      write(data);
    },
    getAttendances() {
      return read()
        .attendances.slice()
        .sort((a, b) => b.at.localeCompare(a.at));
    },
    attendanceFor(id) {
      return this.getAttendances().filter((a) => a.memberId === id);
    },
    registerAttendance(identifier) {
      const data = read(),
        member = data.members.find(
          (m) =>
            m.dni === identifier ||
            m.id.toLowerCase() === identifier.toLowerCase(),
        );
      if (!member) return { ok: false, reason: "not-found" };
      if (getStatus(member) === "Vencida")
        return { ok: false, reason: "expired", member };
      const last = data.attendances
        .filter((a) => a.memberId === member.id)
        .sort((a, b) => b.at.localeCompare(a.at))[0];
      if (last && Date.now() - new Date(last.at).getTime() < 30 * 60000)
        return { ok: false, reason: "duplicate", member, lastAt: last.at };
      const attendance = {
        id: `A-${Date.now()}`,
        memberId: member.id,
        at: new Date().toISOString(),
      };
      data.attendances.push(attendance);
      write(data);
      return { ok: true, member, attendance };
    },
    registerPayment(memberId, payment) {
      const data = read(),
        member = data.members.find((m) => m.id === memberId);
      if (!member) throw new Error("No se encontró el socio.");
      member.payments = member.payments || [];
      member.payments.unshift({ ...payment, id: `P-${Date.now()}` });
      member.expiresAt = payment.expiresAt;
      member.membership = payment.membership;
      if (payment.amount) member.fee = Number(payment.amount);
      write(data);
      return member;
    },
    getStatus,
    reset() {
      return write(makeDemo());
    },
    addNotification(item) {
      const data = read();
      data.notifications.unshift({
        ...item,
        id: `N-${Date.now()}`,
        simulatedAt: new Date().toISOString(),
      });
      write(data);
    },
    getNotifications() {
      return read().notifications || [];
    },
  };
  global.GymData = api;
  read();
})(window);
