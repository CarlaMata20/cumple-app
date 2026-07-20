/* =========================================================
   INVITACIÓN DE CUMPLEAÑOS — lógica de la app
   ========================================================= */

// ---------- CONFIGURACIÓN FÁCIL DE EDITAR ----------
const WHATSAPP_NUMBER = "5491128079509";
const SPOTIFY_PLAYLIST_URL = "https://open.spotify.com/playlist/7aE20A7Tf2sHoGW7WDHOu3?si=gxRUaPzWSN-nR6ZRKtysUg&utm_source=whatsapp&pt=cda323b42a4ed104849620ce2982fa94&pi=lSsuE-duS_qkt";

// ---------- REFERENCIAS AL DOM ----------
const screens = {
  invite: document.getElementById("screen-invite"),
  rsvp: document.getElementById("screen-rsvp"),
  playlist: document.getElementById("screen-playlist"),
};

const btnNext = document.getElementById("btn-next");
const btnBackToInvite = document.getElementById("btn-back-to-invite");
const btnConfirm = document.getElementById("btn-confirm");
const btnDecline = document.getElementById("btn-decline");
const btnSpotify = document.getElementById("btn-spotify");
const btnRestart = document.getElementById("btn-restart");

const inputNombre = document.getElementById("input-nombre");
const inputDni = document.getElementById("input-dni");
const errorNombre = document.getElementById("error-nombre");
const errorDni = document.getElementById("error-dni");
const loadingStatus = document.getElementById("loading-status");
const declineNote = document.getElementById("decline-note");
const rsvpForm = document.getElementById("rsvp-form");

// ---------- NAVEGACIÓN ENTRE PANTALLAS ----------

/**
 * Muestra una pantalla y oculta las demás, aplicando la animación de entrada.
 * @param {string} name - "invite" | "rsvp" | "playlist"
 */
function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.remove("screen--active", "screen--entering");
    if (key === name) {
      el.classList.add("screen--active");
      // reflow para forzar el reinicio de la animación
      void el.offsetWidth;
      el.classList.add("screen--entering");
      // mover el foco al encabezado para accesibilidad
      const heading = el.querySelector("h1, h2");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
    }
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

btnNext.addEventListener("click", () => showScreen("rsvp"));
btnBackToInvite.addEventListener("click", () => showScreen("invite"));

// ---------- PERSISTENCIA TEMPORAL (sessionStorage) ----------

function saveDataToSession() {
  const data = {
    nombre: inputNombre.value.trim(),
    dni: inputDni.value.trim(),
  };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    // sessionStorage no disponible (modo privado, etc.) — seguimos sin persistencia
  }
}

function restoreDataFromSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data.nombre) inputNombre.value = data.nombre;
    if (data.dni) inputDni.value = data.dni;
  } catch (e) {
    // ignorar datos corruptos
  }
}

function clearSessionData() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    // nada que hacer
  }
}

inputNombre.addEventListener("input", saveDataToSession);
inputDni.addEventListener("input", saveDataToSession);

// ---------- VALIDACIÓN ----------

/**
 * Valida los campos del formulario y muestra los mensajes de error correspondientes.
 * @returns {{valid: boolean, nombre: string, dni: string}}
 */
function validateForm() {
  let valid = true;

  const nombre = inputNombre.value.trim();
  const dni = inputDni.value.trim();

  // --- Nombre ---
  if (nombre.length === 0) {
    errorNombre.textContent = "Ingresá tu nombre y apellido.";
    inputNombre.setAttribute("aria-invalid", "true");
    valid = false;
  } else {
    errorNombre.textContent = "";
    inputNombre.setAttribute("aria-invalid", "false");
  }

  // --- DNI ---
  if (dni.length === 0) {
    errorDni.textContent = "Ingresá tu DNI.";
    inputDni.setAttribute("aria-invalid", "true");
    valid = false;
  } else if (!/^\d+$/.test(dni)) {
    errorDni.textContent = "El DNI solo puede contener números.";
    inputDni.setAttribute("aria-invalid", "true");
    valid = false;
  } else {
    errorDni.textContent = "";
    inputDni.setAttribute("aria-invalid", "false");
  }

  return { valid, nombre, dni };
}

// Limpia el error de un campo apenas el usuario empieza a corregirlo
inputNombre.addEventListener("input", () => {
  if (inputNombre.value.trim().length > 0) {
    errorNombre.textContent = "";
    inputNombre.setAttribute("aria-invalid", "false");
  }
});

inputDni.addEventListener("input", () => {
  // Solo permitir dígitos mientras se escribe (mejora de UX, además de validar al confirmar)
  const soloNumeros = inputDni.value.replace(/[^\d]/g, "");
  if (soloNumeros !== inputDni.value) {
    inputDni.value = soloNumeros;
  }
  if (/^\d+$/.test(inputDni.value) && inputDni.value.length > 0) {
    errorDni.textContent = "";
    inputDni.setAttribute("aria-invalid", "false");
  }
});

// ---------- UTILIDAD: deshabilitar botones temporalmente ----------

function disableButtonsTemporarily(ms = 2500) {
  btnConfirm.disabled = true;
  btnDecline.disabled = true;
  setTimeout(() => {
    btnConfirm.disabled = false;
    btnDecline.disabled = false;
  }, ms);
}

// ---------- ACCIÓN: CONFIRMAR ASISTENCIA ----------

btnConfirm.addEventListener("click", () => {
  const { valid, nombre, dni } = validateForm();
  if (!valid) {
    // Enfocar el primer campo con error para accesibilidad
    if (errorNombre.textContent) {
      inputNombre.focus();
    } else if (errorDni.textContent) {
      inputDni.focus();
    }
    return;
  }

  disableButtonsTemporarily();
  loadingStatus.textContent = "Abriendo WhatsApp...";

  const mensaje =
    `¡Hola! Confirmo mi asistencia al cumpleaños 🎉\n\n` +
    `Nombre: ${nombre}\n` +
    `DNI: ${dni}`;

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, "_blank");

  // Pequeña pausa visual antes de pasar a la playlist
  setTimeout(() => {
    loadingStatus.textContent = "";
    showScreen("playlist");
  }, 900);
});

// ---------- ACCIÓN: NO PUEDO ASISTIR ----------

btnDecline.addEventListener("click", () => {
  const { valid, nombre, dni } = validateForm();
  if (!valid) {
    if (errorNombre.textContent) {
      inputNombre.focus();
    } else if (errorDni.textContent) {
      inputDni.focus();
    }
    return;
  }

  disableButtonsTemporarily();
  loadingStatus.textContent = "Abriendo WhatsApp...";

  const mensaje =
    `¡Hola! Gracias por la invitación. No voy a poder asistir.\n\n` +
    `Nombre: ${nombre}\n` +
    `DNI: ${dni}`;

  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`;
  window.open(url, "_blank");

  setTimeout(() => {
    loadingStatus.textContent = "";
    declineNote.hidden = false;
    declineNote.setAttribute("tabindex", "-1");
    declineNote.focus({ preventScroll: true });
  }, 700);
});

// ---------- ACCIÓN: ABRIR SPOTIFY ----------

btnSpotify.addEventListener("click", () => {
  btnSpotify.disabled = true;
  window.open(SPOTIFY_PLAYLIST_URL, "_blank");
  setTimeout(() => {
    btnSpotify.disabled = false;
  }, 1500);
});

// ---------- ACCIÓN: VOLVER AL INICIO ----------

btnRestart.addEventListener("click", () => {
  // Limpiar formulario y estado
  inputNombre.value = "";
  inputDni.value = "";
  errorNombre.textContent = "";
  errorDni.textContent = "";
  inputNombre.setAttribute("aria-invalid", "false");
  inputDni.setAttribute("aria-invalid", "false");
  loadingStatus.textContent = "";
  declineNote.hidden = true;
  clearSessionData();

  showScreen("invite");
});

// ---------- INICIALIZACIÓN ----------

restoreDataFromSession();
