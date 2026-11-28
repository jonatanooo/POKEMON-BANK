import type { CuentaPokemon, ServicioATM, TipoTransaccion, TransaccionATM } from "./atm-service";

// Claves utilizadas en LocalStorage para almacenar la información del cajero
export const STORAGE_KEYS = {
  USUARIO: "pokemon_bank_usuario",
  TRANSACCIONES: "pokemon_bank_transacciones",
  SERVICIOS: "pokemon_bank_servicios",
  SESION: "pokemon_bank_sesion_activa",
} as const;

export interface UsuarioLocalStorage extends CuentaPokemon {
  pin: string;
}

// Datos iniciales requeridos por el planteamiento del problema (Fase 2)
export const USUARIO_INICIAL_ASH: UsuarioLocalStorage = {
  nombre: "Ash Ketchum",
  pin: "1234",
  numeroCuenta: "0987654321",
  saldo: 500.0,
  tipoCuenta: "Cuenta de Ahorro",
  estado: "Activa",
  fotoPerfil: "/ICONOS%20POKEMON%20BANK/CHARIZARD.png",
  nivelEntrenador: "Entrenador Pokémon • Pueblo Paleta",
  limiteRetiroDiario: 25000,
};

// Catálogo inicial de servicios disponibles para pago en el cajero
export const SERVICIOS_INICIALES: ServicioATM[] = [
  {
    id: "1",
    nombre: "Energía Eléctrica",
    institucion: "Centro Pokémon",
    npe: "324235346564532423",
    icono: "⚡",
  },
  {
    id: "2",
    nombre: "Internet",
    institucion: "Tigo El Salvador",
    npe: "112233445566778899",
    icono: "📶",
  },
  {
    id: "3",
    nombre: "Telefonía",
    institucion: "Claro",
    npe: "998877665544332211",
    icono: "📞",
  },
  {
    id: "4",
    nombre: "Agua Potable",
    institucion: "ANDA",
    npe: "556677889900112233",
    icono: "💧",
  },
];

// Formatea la fecha actual en formato DD/MM/AA | HH:MM
export function formatearFechaLocal(fecha = new Date()): string {
  const partes = new Intl.DateTimeFormat("es-SV", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);
  const p = (tipo: string) => partes.find((x) => x.type === tipo)?.value ?? "";
  return `${p("day")}/${p("month")}/${p("year")} | ${p("hour")}:${p("minute")}`;
}

// Inicializa los datos de Ash Ketchum en LocalStorage si aún no existen
export function inicializarDatosLocalStorage(): {
  usuario: UsuarioLocalStorage;
  transacciones: TransaccionATM[];
  servicios: ServicioATM[];
} {
  if (typeof window === "undefined") {
    return {
      usuario: USUARIO_INICIAL_ASH,
      transacciones: [],
      servicios: SERVICIOS_INICIALES,
    };
  }

  // Inicializar usuario
  let usuario = USUARIO_INICIAL_ASH;
  const rawUsuario = window.localStorage.getItem(STORAGE_KEYS.USUARIO);
  if (rawUsuario) {
    try {
      const parsed = JSON.parse(rawUsuario) as Partial<UsuarioLocalStorage>;
      if (parsed && parsed.numeroCuenta && parsed.nombre && typeof parsed.saldo === "number") {
        usuario = {
          ...USUARIO_INICIAL_ASH,
          ...parsed,
          pin: parsed.pin || USUARIO_INICIAL_ASH.pin,
        };
      } else {
        window.localStorage.setItem(STORAGE_KEYS.USUARIO, JSON.stringify(USUARIO_INICIAL_ASH));
      }
    } catch {
      window.localStorage.setItem(STORAGE_KEYS.USUARIO, JSON.stringify(USUARIO_INICIAL_ASH));
    }
  } else {
    window.localStorage.setItem(STORAGE_KEYS.USUARIO, JSON.stringify(USUARIO_INICIAL_ASH));
  }

  // Inicializar lista de transacciones
  let transacciones: TransaccionATM[] = [];
  const rawTx = window.localStorage.getItem(STORAGE_KEYS.TRANSACCIONES);
  if (rawTx) {
    try {
      const parsedTx = JSON.parse(rawTx);
      if (Array.isArray(parsedTx)) {
        transacciones = parsedTx;
      }
    } catch {
      transacciones = [];
    }
  } else {
    window.localStorage.setItem(STORAGE_KEYS.TRANSACCIONES, JSON.stringify([]));
  }

  // Inicializar catálogo de servicios
  let servicios: ServicioATM[] = SERVICIOS_INICIALES;
  const rawServicios = window.localStorage.getItem(STORAGE_KEYS.SERVICIOS);
  if (rawServicios) {
    try {
      const parsedServicios = JSON.parse(rawServicios);
      if (Array.isArray(parsedServicios) && parsedServicios.length > 0) {
        servicios = parsedServicios;
      }
    } catch {
      servicios = SERVICIOS_INICIALES;
    }
  } else {
    window.localStorage.setItem(STORAGE_KEYS.SERVICIOS, JSON.stringify(SERVICIOS_INICIALES));
  }

  return { usuario, transacciones, servicios };
}

// Obtiene los datos actuales del usuario desde LocalStorage
export function obtenerUsuarioLocalStorage(): UsuarioLocalStorage {
  return inicializarDatosLocalStorage().usuario;
}

// Guarda o actualiza los datos del usuario en LocalStorage
export function guardarUsuarioLocalStorage(datos: Partial<UsuarioLocalStorage>): UsuarioLocalStorage {
  const actual = obtenerUsuarioLocalStorage();
  const actualizado: UsuarioLocalStorage = {
    ...actual,
    ...datos,
    saldo:
      typeof datos.saldo === "number" && !isNaN(datos.saldo)
        ? Math.round(datos.saldo * 100) / 100
        : actual.saldo,
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.USUARIO, JSON.stringify(actualizado));
  }
  return actualizado;
}

// Restablece LocalStorage a los valores originales del documento (Ash Ketchum, $500.00, PIN 1234)
export function restablecerDatosInicialesLocalStorage(): {
  usuario: UsuarioLocalStorage;
  transacciones: TransaccionATM[];
  servicios: ServicioATM[];
} {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.USUARIO, JSON.stringify(USUARIO_INICIAL_ASH));
    window.localStorage.setItem(STORAGE_KEYS.TRANSACCIONES, JSON.stringify([]));
    window.localStorage.setItem(STORAGE_KEYS.SERVICIOS, JSON.stringify(SERVICIOS_INICIALES));
  }
  return {
    usuario: USUARIO_INICIAL_ASH,
    transacciones: [],
    servicios: SERVICIOS_INICIALES,
  };
}

// Valida el PIN ingresado contra el PIN guardado en LocalStorage
export function validarPinLocalStorage(pinIngresado: string): {
  valido: boolean;
  usuario: UsuarioLocalStorage;
  mensaje: string;
} {
  const usuario = obtenerUsuarioLocalStorage();
  const pinLimpio = (pinIngresado || "").trim();
  if (!/^\d{4}$/.test(pinLimpio)) {
    return {
      valido: false,
      usuario,
      mensaje: "El PIN debe contener exactamente 4 dígitos numéricos.",
    };
  }
  if (pinLimpio !== usuario.pin) {
    return {
      valido: false,
      usuario,
      mensaje: "El PIN ingresado es incorrecto. Intente nuevamente.",
    };
  }
  return {
    valido: true,
    usuario,
    mensaje: `Bienvenido, ${usuario.nombre}`,
  };
}

// Obtiene el historial de transacciones guardado en LocalStorage
export function obtenerTransaccionesLocalStorage(): TransaccionATM[] {
  return inicializarDatosLocalStorage().transacciones;
}

// Registra una nueva transacción en LocalStorage y actualiza el saldo del usuario
export function registrarTransaccionLocalStorage(params: {
  tipo: TipoTransaccion;
  monto: number;
  descripcion: string;
}): {
  usuario: UsuarioLocalStorage;
  transaccion: TransaccionATM;
  transacciones: TransaccionATM[];
} {
  const { usuario, transacciones } = inicializarDatosLocalStorage();
  const montoAbsoluto = Math.round(Math.abs(params.monto) * 100) / 100;
  const esIngreso = params.tipo === "DEPOSITO";

  if (!esIngreso && montoAbsoluto > usuario.saldo) {
    throw new Error("Fondos insuficientes en la cuenta para realizar esta transacción.");
  }

  const saldoAnterior = Math.round(usuario.saldo * 100) / 100;
  const saldoPosterior = esIngreso
    ? Math.round((saldoAnterior + montoAbsoluto) * 100) / 100
    : Math.round((saldoAnterior - montoAbsoluto) * 100) / 100;

  const correlativo = transacciones.length + 1;
  const nuevaTransaccion: TransaccionATM = {
    id: String(correlativo),
    tipo: params.tipo,
    monto: montoAbsoluto,
    saldoAnterior,
    saldoPosterior,
    descripcion: params.descripcion,
    referencia: `TX-${String(correlativo).padStart(6, "0")}`,
    estado: "EXITOSA",
    fecha: formatearFechaLocal(new Date()),
  };

  const usuarioActualizado = guardarUsuarioLocalStorage({ saldo: saldoPosterior });
  const nuevasTransacciones = [nuevaTransaccion, ...transacciones];

  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.TRANSACCIONES, JSON.stringify(nuevasTransacciones));
  }

  return {
    usuario: usuarioActualizado,
    transaccion: nuevaTransaccion,
    transacciones: nuevasTransacciones,
  };
}

// Manejo de estado de sesión activa en LocalStorage
export function obtenerSesionActivaLocalStorage(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STORAGE_KEYS.SESION) === "true";
}

export function guardarSesionActivaLocalStorage(activa: boolean): void {
  if (typeof window === "undefined") return;
  if (activa) {
    window.localStorage.setItem(STORAGE_KEYS.SESION, "true");
  } else {
    window.localStorage.removeItem(STORAGE_KEYS.SESION);
  }
}
