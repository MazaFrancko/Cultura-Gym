(() => {
  const form = document.querySelector("#checkin-form"),
    result = document.querySelector("#result"),
    input = document.querySelector("#identifier");
  const formatDate = (value, options = { dateStyle: "long" }) =>
    new Intl.DateTimeFormat("es-AR", options).format(new Date(value));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const response = GymData.registerAttendance(input.value.trim());
    if (response.ok) {
      const { member, attendance } = response;
      result.innerHTML = `<section class="portal-message success"><div class="success-mark" aria-hidden="true">✓</div><strong>¡ASISTENCIA REGISTRADA!</strong><div>${member.firstName} ${member.lastName}</div><small>${formatDate(attendance.at, { dateStyle: "long", timeStyle: "short" })} · Membresía vigente</small><small>Próximo vencimiento: ${formatDate(`${member.expiresAt}T12:00:00`)}</small></section>`;
      form.reset();
      return;
    }
    if (response.reason === "expired") {
      result.innerHTML =
        '<div class="portal-message error"><strong>Cuota vencida</strong>Tu membresía necesita regularizarse. Por favor, acercate a recepción antes de ingresar.</div>';
      return;
    }
    if (response.reason === "duplicate") {
      result.innerHTML = `<div class="portal-message error"><strong>Ingreso ya registrado</strong>Ya registraste tu asistencia hace menos de 30 minutos. Si necesitás ayuda, consultá en recepción.</div>`;
      return;
    }
    result.innerHTML =
      '<div class="portal-message error"><strong>No encontramos tu registro</strong>Revisá el DNI o número de socio. Si el problema continúa, consultá en recepción.</div>';
  });
  input.addEventListener("input", () => {
    result.replaceChildren();
  });
})();
