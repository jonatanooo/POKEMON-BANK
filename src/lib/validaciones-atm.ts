import validate from "validate.js";
import swal from "sweetalert";

// Módulo de validaciones con ValidateJS y diálogos interactivos con SweetAlert

export interface ResultadoValidacion {
  esValido: boolean;
  errores: string[];
  mensajePrincipal: string;
}

// Formatea el resultado devuelto por ValidateJS en una lista legible de errores
function procesarResultadoValidateJS(
  resultado: Record<string, string[]> | undefined
): ResultadoValidacion {
  if (!resultado) {
    return {
      esValido: true,
      errores: [],
      mensajePrincipal: "",
    };
  }

  const errores = Object.values(resultado).flat();
  return {
    esValido: false,
    errores,
    mensajePrincipal: errores[0] || "Por favor verifique los datos ingresados.",
  };
}

// 1. Validación del campo PIN (inicio de sesión y confirmación de operaciones)
export function validarCampoPin(pin: string): ResultadoValidacion {
  const esquema = {
    pin: {
      presence: {
        allowEmpty: false,
        message: "^Debe ingresar su PIN de seguridad.",
      },
      length: {
        is: 4,
        message: "^El PIN debe tener exactamente 4 dígitos.",
      },
      format: {
        pattern: "^[0-9]{4}$",
        message: "^El PIN solo puede contener números del 0 al 9.",
      },
    },
  };

  const resultado = validate({ pin: (pin || "").trim() }, esquema);
  return procesarResultadoValidateJS(resultado);
}

// 2. Validación del monto a depositar con ValidateJS
export function validarCampoDeposito(montoInput: number | string | null): ResultadoValidacion {
  const valorNumerico =
    typeof montoInput === "string"
      ? montoInput.trim() === ""
        ? null
        : Number(montoInput)
      : montoInput;

  const esquema = {
    monto: {
      presence: {
        allowEmpty: false,
        message: "^Seleccione o digite la cantidad que desea depositar.",
      },
      numericality: {
        greaterThan: 0,
        lessThanOrEqualTo: 10000,
        notValid: "^El monto a depositar debe ser un número válido.",
        notGreaterThan: "^El monto a depositar debe ser mayor a $0.00.",
        notLessThanOrEqualTo: "^El monto máximo por depósito en cajero es de $10,000.00.",
      },
    },
  };

  const resultado = validate({ monto: valorNumerico }, esquema);
  return procesarResultadoValidateJS(resultado);
}

// 3. Validación del monto a retirar con ValidateJS (incluye validación de saldo y límite)
export function validarCampoRetiro(
  montoInput: number | string | null,
  saldoDisponible: number,
  limiteDiario = 25000
): ResultadoValidacion {
  const valorNumerico =
    typeof montoInput === "string"
      ? montoInput.trim() === ""
        ? null
        : Number(montoInput)
      : montoInput;

  const esquema = {
    monto: {
      presence: {
        allowEmpty: false,
        message: "^Seleccione o digite la cantidad que desea retirar.",
      },
      numericality: {
        greaterThan: 0,
        lessThanOrEqualTo: Math.min(saldoDisponible, limiteDiario),
        notValid: "^El monto a retirar debe ser un valor numérico válido.",
        notGreaterThan: "^El monto a retirar debe ser mayor a $0.00.",
        notLessThanOrEqualTo:
          saldoDisponible < limiteDiario
            ? `^Fondos insuficientes. Su saldo disponible es de $${saldoDisponible.toFixed(2)}.`
            : `^El monto excede el límite diario de retiro ($${limiteDiario.toFixed(2)}).`,
      },
    },
  };

  const resultado = validate({ monto: valorNumerico }, esquema);
  return procesarResultadoValidateJS(resultado);
}

// 4. Validación del pago de servicios con ValidateJS
export function validarCampoPagoServicio(
  servicioId: string | null,
  montoInput: number | string | null,
  saldoDisponible: number
): ResultadoValidacion {
  const valorNumerico =
    typeof montoInput === "string"
      ? montoInput.trim() === ""
        ? null
        : Number(montoInput)
      : montoInput;

  const esquema = {
    servicioId: {
      presence: {
        allowEmpty: false,
        message: "^Debe seleccionar un servicio para realizar el pago.",
      },
    },
    monto: {
      presence: {
        allowEmpty: false,
        message: "^Ingrese el monto a pagar del servicio seleccionado.",
      },
      numericality: {
        greaterThan: 0,
        lessThanOrEqualTo: saldoDisponible,
        notValid: "^El monto del servicio debe ser un número válido.",
        notGreaterThan: "^El monto a pagar debe ser mayor a $0.00.",
        notLessThanOrEqualTo: `^Saldo insuficiente para realizar este pago. Saldo actual: $${saldoDisponible.toFixed(2)}.`,
      },
    },
  };

  const resultado = validate({ servicioId, monto: valorNumerico }, esquema);
  return procesarResultadoValidateJS(resultado);
}

// 5. Validación de formulario de configuración de cuenta en LocalStorage
export function validarFormularioCuenta(datos: {
  nombre: string;
  tipoCuenta: string;
  saldo: string | number;
  pin?: string;
}): ResultadoValidacion {
  const saldoNum =
    typeof datos.saldo === "string"
      ? datos.saldo.trim() === ""
        ? null
        : Number(datos.saldo)
      : datos.saldo;

  const pinLimpio = (datos.pin || "").trim();

  const esquema: Record<string, unknown> = {
    nombre: {
      presence: {
        allowEmpty: false,
        message: "^El nombre del titular no puede quedar vacío.",
      },
      length: {
        minimum: 3,
        message: "^El nombre del titular debe tener al menos 3 caracteres.",
      },
    },
    tipoCuenta: {
      presence: {
        allowEmpty: false,
        message: "^El tipo de cuenta es obligatorio.",
      },
    },
    saldo: {
      presence: {
        allowEmpty: false,
        message: "^El saldo disponible es obligatorio.",
      },
      numericality: {
        greaterThanOrEqualTo: 0,
        notValid: "^El saldo debe ser un número válido.",
        notGreaterThanOrEqualTo: "^El saldo no puede ser negativo.",
      },
    },
  };

  if (pinLimpio.length > 0) {
    esquema.pin = {
      length: {
        is: 4,
        message: "^El nuevo PIN debe tener exactamente 4 dígitos.",
      },
      format: {
        pattern: "^[0-9]{4}$",
        message: "^El nuevo PIN solo debe contener dígitos numéricos.",
      },
    };
  }

  const resultado = validate(
    {
      nombre: datos.nombre.trim(),
      tipoCuenta: datos.tipoCuenta.trim(),
      saldo: saldoNum,
      pin: pinLimpio,
    },
    esquema
  );

  return procesarResultadoValidateJS(resultado);
}

// Diálogos interactivos con SweetAlert (reemplazando alert() y prompt() nativos)

export async function mostrarDialogoError(titulo: string, mensaje: string): Promise<void> {
  if (typeof window === "undefined") return;
  await swal({
    title: titulo,
    text: mensaje,
    icon: "error",
    buttons: {
      confirm: {
        text: "Entendido",
        visible: true,
      },
    },
  });
}

export async function mostrarDialogoExito(titulo: string, mensaje: string): Promise<void> {
  if (typeof window === "undefined") return;
  await swal({
    title: titulo,
    text: mensaje,
    icon: "success",
    buttons: {
      confirm: {
        text: "Aceptar",
        visible: true,
      },
    },
  });
}

// Diálogo SweetAlert posterior a una transacción que permite imprimir/descargar el comprobante PDF
export async function mostrarDialogoTransaccionPDF(
  titulo: string,
  mensaje: string
): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const descargar = await swal({
    title: titulo,
    text: `${mensaje}\n\n¿Desea descargar e imprimir su comprobante en formato PDF?`,
    icon: "success",
    buttons: ["Ver en pantalla", "📄 Descargar PDF"],
  });
  return Boolean(descargar);
}

export async function mostrarDialogoConfirmacion(
  titulo: string,
  mensaje: string,
  textoConfirmar = "Confirmar"
): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const respuesta = await swal({
    title: titulo,
    text: mensaje,
    icon: "warning",
    buttons: ["Cancelar", textoConfirmar],
    dangerMode: false,
  });
  return Boolean(respuesta);
}
