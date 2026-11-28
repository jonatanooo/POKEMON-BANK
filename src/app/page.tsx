"use client";

import { useState, useEffect } from "react";
import type { CuentaPokemon, TransaccionATM, ServicioATM } from "@/lib/atm-service";
import {
  USUARIO_INICIAL_ASH,
  SERVICIOS_INICIALES,
  inicializarDatosLocalStorage,
  guardarUsuarioLocalStorage,
  restablecerDatosInicialesLocalStorage,
  validarPinLocalStorage,
  registrarTransaccionLocalStorage,
  guardarSesionActivaLocalStorage,
} from "@/lib/storage-atm";
import {
  validarCampoPin,
  validarCampoDeposito,
  validarCampoRetiro,
  validarCampoPagoServicio,
  validarFormularioCuenta,
  mostrarDialogoError,
  mostrarDialogoExito,
  mostrarDialogoConfirmacion,
  mostrarDialogoTransaccionPDF,
} from "@/lib/validaciones-atm";
import { generarComprobantePDF, generarEstadoCuentaPDF } from "@/lib/comprobante-pdf";

type ServiceType = "login" | "main" | "depositar" | "consultar" | "retirar" | "pagar" | "historial";

const ETIQUETA_TIPO: Record<TransaccionATM["tipo"], string> = {
  DEPOSITO: "DEPÓSITO",
  RETIRO: "RETIRO",
  PAGO_SERVICIO: "PAGO DE SERVICIO",
};

// Cuenta inicial basada en los datos solicitados en el documento (Ash Ketchum)
const CUENTA_VACIA: CuentaPokemon = {
  numeroCuenta: USUARIO_INICIAL_ASH.numeroCuenta,
  nombre: USUARIO_INICIAL_ASH.nombre,
  tipoCuenta: USUARIO_INICIAL_ASH.tipoCuenta,
  saldo: USUARIO_INICIAL_ASH.saldo,
  estado: USUARIO_INICIAL_ASH.estado,
  fotoPerfil: USUARIO_INICIAL_ASH.fotoPerfil,
  nivelEntrenador: USUARIO_INICIAL_ASH.nivelEntrenador,
  limiteRetiroDiario: USUARIO_INICIAL_ASH.limiteRetiroDiario,
};

const COLOR_PIN = {
  amber: { titulo: "text-amber-700", digito: "border-amber-600 bg-amber-50 text-amber-800", boton: "bg-amber-600 hover:bg-amber-700" },
  emerald: { titulo: "text-emerald-700", digito: "border-emerald-600 bg-emerald-50 text-emerald-800", boton: "bg-emerald-600 hover:bg-emerald-700" },
};

// Teclado de PIN para depósitos y retiros
function TecladoPin(props: {
  pin: string;
  setPin: (pin: string) => void;
  etiquetaMonto: string;
  monto: number;
  textoBoton: string;
  textoCargando: string;
  cargando: boolean;
  color: keyof typeof COLOR_PIN;
  onTecla: () => void;
  onAtras: () => void;
  onConfirmar: () => void;
}) {
  const { pin, setPin, cargando } = props;
  const color = COLOR_PIN[props.color];

  return (
    <div className="my-auto max-w-xs mx-auto text-center bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
      <div className={`flex items-center justify-center gap-1.5 font-orbitron font-bold text-xs mb-1 ${color.titulo}`}>
        <span>🔒</span>
        <span>INGRESE PIN DE SEGURIDAD</span>
      </div>
      <p className="text-[11px] text-slate-500 mb-2">
        {props.etiquetaMonto}:{" "}
        <strong className="text-black font-orbitron">
          ${props.monto.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
        </strong>
      </p>

      <div className="flex justify-center gap-2.5 mb-3">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`w-7 h-8 border-2 rounded-md flex items-center justify-center text-lg font-bold font-mono transition-all ${
              pin.length > idx ? color.digito : "border-slate-300 bg-slate-50 text-slate-300"
            }`}
          >
            {pin.length > idx ? "•" : ""}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-1.5 max-w-[200px] mx-auto mb-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, "C", 0, "⌫"].map((keyVal) => (
          <button
            key={String(keyVal)}
            onClick={() => {
              props.onTecla();
              if (keyVal === "C") {
                setPin("");
              } else if (keyVal === "⌫") {
                setPin(pin.slice(0, -1));
              } else if (pin.length < 4) {
                setPin(pin + String(keyVal));
              }
            }}
            className="py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-xs font-orbitron font-bold text-slate-800 transition-colors cursor-pointer border border-slate-200"
          >
            {keyVal}
          </button>
        ))}
      </div>

      <p className="text-[10px] text-slate-400 font-mono mb-2">El PIN se valida con la base de datos</p>

      <div className="flex gap-2 justify-center">
        <button
          onClick={props.onAtras}
          className="px-3 py-1 text-[11px] font-orbitron text-slate-600 hover:text-black cursor-pointer"
        >
          Atrás
        </button>
        <button
          disabled={cargando || pin.length !== 4}
          onClick={props.onConfirmar}
          className={`px-4 py-1.5 disabled:opacity-50 text-white font-orbitron font-bold text-xs rounded-lg transition-colors cursor-pointer shadow-xs ${color.boton}`}
        >
          {cargando ? props.textoCargando : props.textoBoton}
        </button>
      </div>
    </div>
  );
}

// Gráfica del saldo después de cada transacción
function GraficaTransacciones({ transacciones }: { transacciones: TransaccionATM[] }) {
  // De la más vieja a la más nueva
  const datos = transacciones.slice(0, 5).reverse();
  if (datos.length === 0) {
    return <p className="m-auto text-xs text-slate-400 font-orbitron">Sin transacciones</p>;
  }

  const ancho = 400;
  const alto = 320;
  const ejeY = 270;
  const valores = [datos[0].saldoAnterior, ...datos.map((tx) => tx.saldoPosterior)];
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const y = (v: number) => (max === min ? ejeY / 2 : ejeY - 35 - ((v - min) / (max - min)) * (ejeY - 75));
  const x = (i: number) => 50 + i * ((ancho - 90) / Math.max(datos.length - 1, 1));

  const puntos = datos.map((tx, i) => ({
    x: x(i),
    y: y(tx.saldoPosterior),
    monto: tx.saldoPosterior - tx.saldoAnterior,
    id: tx.id,
  }));
  const linea = [`0,${y(datos[0].saldoAnterior)}`, ...puntos.map((p) => `${p.x},${p.y}`)].join(" ");

  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} className="w-full h-full" role="img" aria-label="Gráfica de transacciones">
      <polyline points={linea} fill="none" stroke="black" strokeWidth="2" />
      <line x1="0" y1={ejeY} x2={ancho} y2={ejeY} stroke="black" strokeWidth="3" />
      {puntos.map((p) => {
        const color = p.monto >= 0 ? "#00e33a" : "#ff1a1a";
        return (
          <g key={p.id}>
            <line x1={p.x} y1={ejeY - 7} x2={p.x} y2={ejeY + 7} stroke="black" strokeWidth="2" />
            <circle cx={p.x} cy={p.y} r="11" fill={color} />
            <text
              x={p.x}
              y={ejeY + 28}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={color}
              stroke="black"
              strokeWidth="0.6"
              className="font-orbitron"
            >
              $ {p.monto.toFixed(2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function PokemonBankApp() {
  const [activeScreen, setActiveScreen] = useState<ServiceType>("login");
  const [loginPin, setLoginPin] = useState<string>("");
  const [customAmount, setCustomAmount] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [screenSize, setScreenSize] = useState<"normal" | "grande" | "max">("grande");
  const [showDbModal, setShowDbModal] = useState<boolean>(false);
  const [loadingAction, setLoadingAction] = useState<boolean>(false);

  // Comprobante
  const [activeReceipt, setActiveReceipt] = useState<TransaccionATM | null>(null);

  // Depósito con PIN
  const [depositStep, setDepositStep] = useState<"monto" | "otra" | "pin">("monto");
  const [depositAmount, setDepositAmount] = useState<number | null>(null);
  const [depositPin, setDepositPin] = useState<string>("");

  // Retiro con PIN
  const [withdrawPin, setWithdrawPin] = useState<string>("");
  const [withdrawAmount, setWithdrawAmount] = useState<number | null>(null);
  const [showPinPad, setShowPinPad] = useState<boolean>(false);
  const [retiroOtra, setRetiroOtra] = useState<boolean>(false);

  // Cuenta y estado de almacenamiento en LocalStorage
  const [cuenta, setCuenta] = useState<CuentaPokemon>(CUENTA_VACIA);
  const [dbStatus, setDbStatus] = useState<"conectando" | "conectado" | "error">("conectado");

  // Campos del modal de la cuenta
  const [editNombre, setEditNombre] = useState("");
  const [editTipo, setEditTipo] = useState("");
  const [editSaldo, setEditSaldo] = useState("");
  const [editPin, setEditPin] = useState("");

  // Servicios
  const [servicios, setServicios] = useState<ServicioATM[]>(SERVICIOS_INICIALES);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(SERVICIOS_INICIALES[0]?.id ?? null);
  const [montoServicio, setMontoServicio] = useState<string>("");

  // Transacciones
  const [transactions, setTransactions] = useState<TransaccionATM[]>([]);

  // Inicializa y carga la cuenta, transacciones y servicios desde LocalStorage
  const recargarCuenta = () => {
    const { usuario } = inicializarDatosLocalStorage();
    setCuenta(usuario);
    setDbStatus("conectado");
  };

  const recargarTransacciones = () => {
    const { transacciones } = inicializarDatosLocalStorage();
    setTransactions(transacciones);
  };

  const recargarServicios = () => {
    const { servicios: listaServicios } = inicializarDatosLocalStorage();
    setServicios(listaServicios);
    setSelectedServiceId((prev) => prev ?? listaServicios[0]?.id ?? null);
  };

  useEffect(() => {
    const { usuario, transacciones, servicios: listaServicios } = inicializarDatosLocalStorage();
    setCuenta(usuario);
    setTransactions(transacciones);
    setServicios(listaServicios);
    setSelectedServiceId(listaServicios[0]?.id ?? null);
    setDbStatus("conectado");
  }, []);

  // Sonidos
  const playSound = (type: "beep" | "success" | "dispense" | "error") => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === "beep") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } else if (type === "success") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16);
        osc.frequency.setValueAtTime(1046.5, ctx.currentTime + 0.24);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.38);
        osc.start();
        osc.stop(ctx.currentTime + 0.38);
      } else if (type === "dispense") {
        osc.type = "square";
        osc.frequency.setValueAtTime(400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.22);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.22);
        osc.start();
        osc.stop(ctx.currentTime + 0.22);
      } else {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.setValueAtTime(180, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      }
    } catch {
      // El navegador puede bloquear el audio
    }
  };

  const showToast = (text: string, type: "success" | "error" | "info" = "info", duration = 3000) => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), duration);
  };

  // Inicio de sesión validando el PIN con ValidateJS y LocalStorage
  const handleLoginPin = async () => {
    const validacionFormato = validarCampoPin(loginPin);
    if (!validacionFormato.esValido) {
      playSound("error");
      showToast(validacionFormato.mensajePrincipal, "error");
      await mostrarDialogoError("Validación de PIN", validacionFormato.mensajePrincipal);
      return;
    }

    const validacion = validarPinLocalStorage(loginPin);
    if (!validacion.valido) {
      playSound("error");
      setLoginPin("");
      showToast(validacion.mensaje, "error");
      await mostrarDialogoError("Acceso Denegado", validacion.mensaje);
      return;
    }

    playSound("success");
    setCuenta(validacion.usuario);
    guardarSesionActivaLocalStorage(true);
    setLoginPin("");
    setActiveScreen("main");
    showToast(`¡Bienvenido ${validacion.usuario.nombre}! Cuenta: ${validacion.usuario.numeroCuenta}`, "success");
    await mostrarDialogoExito(
      `¡Bienvenido, ${validacion.usuario.nombre}!`,
      `Cuenta N.° ${validacion.usuario.numeroCuenta}\nSaldo disponible: $${validacion.usuario.saldo.toFixed(2)}`
    );
  };

  // Cerrar sesión del cajero con diálogo de confirmación SweetAlert
  const handleSalir = async () => {
    playSound("beep");
    const confirmar = await mostrarDialogoConfirmacion(
      "¿Desea salir del cajero?",
      "Se cerrará la sesión actual de su cuenta Pokémon Bank.",
      "Sí, salir"
    );
    if (!confirmar) return;

    guardarSesionActivaLocalStorage(false);
    setLoginPin("");
    reiniciarDeposito();
    reiniciarRetiro();
    setActiveScreen("login");
    showToast("Sesión finalizada. Retire su tarjeta Pokémon.", "info");
  };

  // Depósito
  const reiniciarDeposito = () => {
    setDepositStep("monto");
    setDepositAmount(null);
    setDepositPin("");
    setCustomAmount("");
  };

  const pedirPinDeposito = async (amount: number | null) => {
    const validacion = validarCampoDeposito(amount);
    if (!validacion.esValido || !amount) {
      playSound("error");
      showToast(validacion.mensajePrincipal, "error");
      await mostrarDialogoError("Monto de depósito inválido", validacion.mensajePrincipal);
      return;
    }
    setDepositAmount(amount);
    setDepositPin("");
    setDepositStep("pin");
    playSound("beep");
  };

  const handleDeposit = async () => {
    const amount = depositAmount;
    const validacionMonto = validarCampoDeposito(amount);
    if (!validacionMonto.esValido || !amount) {
      playSound("error");
      await mostrarDialogoError("Monto inválido", validacionMonto.mensajePrincipal);
      return;
    }

    const validacionFormatoPin = validarCampoPin(depositPin);
    if (!validacionFormatoPin.esValido) {
      playSound("error");
      showToast(validacionFormatoPin.mensajePrincipal, "error");
      await mostrarDialogoError("PIN inválido", validacionFormatoPin.mensajePrincipal);
      return;
    }

    const validacionPin = validarPinLocalStorage(depositPin);
    if (!validacionPin.valido) {
      playSound("error");
      setDepositPin("");
      showToast(validacionPin.mensaje, "error");
      await mostrarDialogoError("PIN Incorrecto", validacionPin.mensaje);
      return;
    }

    setLoadingAction(true);
    try {
      const resultado = registrarTransaccionLocalStorage({
        tipo: "DEPOSITO",
        monto: amount,
        descripcion: "Depósito en efectivo en Cajero ATM",
      });

      playSound("success");
      setCuenta(resultado.usuario);
      setTransactions(resultado.transacciones);
      setActiveReceipt(resultado.transaccion);
      showToast(`¡Depósito exitoso de $${amount.toLocaleString("es-MX", { minimumFractionDigits: 2 })}!`, "success", 3000);
      reiniciarDeposito();
      const deseaPDF = await mostrarDialogoTransaccionPDF(
        "¡Depósito Exitoso!",
        `Se depositaron $${amount.toFixed(2)} correctamente.\nReferencia: ${resultado.transaccion.referencia}\nNuevo saldo disponible: $${resultado.usuario.saldo.toFixed(2)}`
      );
      if (deseaPDF) {
        generarComprobantePDF(resultado.transaccion, resultado.usuario);
      }
    } catch (err: unknown) {
      playSound("error");
      setDepositPin("");
      const msg = err instanceof Error ? err.message : "Error al depositar";
      showToast(msg, "error");
      await mostrarDialogoError("Error en Depósito", msg);
    } finally {
      setLoadingAction(false);
    }
  };

  // Retiro
  const reiniciarRetiro = () => {
    setShowPinPad(false);
    setRetiroOtra(false);
    setWithdrawAmount(null);
    setWithdrawPin("");
    setCustomAmount("");
  };

  const iniciarRetiro = async (amount: number | null) => {
    const validacion = validarCampoRetiro(amount, cuenta.saldo, cuenta.limiteRetiroDiario || 25000);
    if (!validacion.esValido || !amount) {
      playSound("error");
      showToast(validacion.mensajePrincipal, "error");
      await mostrarDialogoError("No se puede realizar el retiro", validacion.mensajePrincipal);
      return;
    }

    setWithdrawAmount(amount);
    setWithdrawPin("");
    setShowPinPad(true);
    playSound("beep");
  };

  const confirmarRetiroConPin = async () => {
    const validacionMonto = validarCampoRetiro(withdrawAmount, cuenta.saldo, cuenta.limiteRetiroDiario || 25000);
    if (!validacionMonto.esValido || !withdrawAmount) {
      playSound("error");
      await mostrarDialogoError("Monto inválido", validacionMonto.mensajePrincipal);
      return;
    }

    const validacionFormatoPin = validarCampoPin(withdrawPin);
    if (!validacionFormatoPin.esValido) {
      playSound("error");
      showToast(validacionFormatoPin.mensajePrincipal, "error");
      await mostrarDialogoError("PIN inválido", validacionFormatoPin.mensajePrincipal);
      return;
    }

    const validacionPin = validarPinLocalStorage(withdrawPin);
    if (!validacionPin.valido) {
      playSound("error");
      setWithdrawPin("");
      showToast(validacionPin.mensaje, "error");
      await mostrarDialogoError("PIN Incorrecto", validacionPin.mensaje);
      return;
    }

    setLoadingAction(true);
    try {
      const resultado = registrarTransaccionLocalStorage({
        tipo: "RETIRO",
        monto: withdrawAmount,
        descripcion: "Retiro de efectivo en Cajero ATM",
      });

      playSound("dispense");
      setCuenta(resultado.usuario);
      setTransactions(resultado.transacciones);
      setActiveReceipt(resultado.transaccion);
      showToast(`¡Retiro de $${withdrawAmount.toLocaleString("es-MX", { minimumFractionDigits: 2 })} exitoso! Tome su efectivo.`, "success", 3500);
      reiniciarRetiro();
      const deseaPDF = await mostrarDialogoTransaccionPDF(
        "¡Retiro Exitoso!",
        `Retiro por $${withdrawAmount.toFixed(2)} procesado.\nReferencia: ${resultado.transaccion.referencia}\nSaldo restante: $${resultado.usuario.saldo.toFixed(2)}`
      );
      if (deseaPDF) {
        generarComprobantePDF(resultado.transaccion, resultado.usuario);
      }
    } catch (err: unknown) {
      playSound("error");
      setWithdrawPin("");
      const msg = err instanceof Error ? err.message : "Error al procesar el retiro";
      showToast(msg, "error");
      await mostrarDialogoError("Error en Retiro", msg);
    } finally {
      setLoadingAction(false);
    }
  };

  // Pago de servicios validando con ValidateJS y confirmando con SweetAlert
  const handlePayService = async (serviceId: string | null, costo: number) => {
    const validacion = validarCampoPagoServicio(serviceId, costo, cuenta.saldo);
    if (!validacion.esValido || !serviceId) {
      playSound("error");
      showToast(validacion.mensajePrincipal, "error");
      await mostrarDialogoError("Validación de Pago de Servicio", validacion.mensajePrincipal);
      return;
    }

    const serv = servicios.find((s) => s.id === serviceId);
    if (!serv) return;

    const confirmado = await mostrarDialogoConfirmacion(
      `Confirmar pago de ${serv.nombre}`,
      `Institución: ${serv.institucion}\nNPE: ${serv.npe}\nMonto a debitar: $${costo.toFixed(2)}`,
      "Confirmar Pago"
    );
    if (!confirmado) return;

    setLoadingAction(true);
    try {
      const descripcion = `Pago ${serv.nombre} - ${serv.institucion} (NPE ${serv.npe})`;
      const resultado = registrarTransaccionLocalStorage({
        tipo: "PAGO_SERVICIO",
        monto: costo,
        descripcion: descripcion.slice(0, 150),
      });

      playSound("success");
      setCuenta(resultado.usuario);
      setTransactions(resultado.transacciones);
      setActiveReceipt(resultado.transaccion);
      showToast(`¡Pago exitoso de ${serv.nombre} por $${costo.toLocaleString("es-MX", { minimumFractionDigits: 2 })}!`, "success", 3000);
      setMontoServicio("");
      const deseaPDF = await mostrarDialogoTransaccionPDF(
        "¡Pago de Servicio Completado!",
        `Servicio: ${serv.nombre} (${serv.institucion})\nReferencia: ${resultado.transaccion.referencia}\nMonto pagado: $${costo.toFixed(2)}\nNuevo saldo: $${resultado.usuario.saldo.toFixed(2)}`
      );
      if (deseaPDF) {
        generarComprobantePDF(resultado.transaccion, resultado.usuario);
      }
    } catch (err: unknown) {
      playSound("error");
      const msg = err instanceof Error ? err.message : "Error al procesar el pago";
      showToast(msg, "error");
      await mostrarDialogoError("Error en Pago", msg);
    } finally {
      setLoadingAction(false);
    }
  };

  // Guardar cambios de la cuenta en LocalStorage validando con ValidateJS
  const handleGuardarDatosDB = async () => {
    const validacion = validarFormularioCuenta({
      nombre: editNombre,
      tipoCuenta: editTipo,
      saldo: editSaldo,
      pin: editPin,
    });

    if (!validacion.esValido) {
      playSound("error");
      showToast(validacion.mensajePrincipal, "error");
      await mostrarDialogoError("Error de Validación", validacion.mensajePrincipal);
      return;
    }

    const pin = editPin.trim();
    const saldoNum = parseFloat(editSaldo);

    try {
      const actualizado = guardarUsuarioLocalStorage({
        nombre: editNombre.trim() || cuenta.nombre,
        tipoCuenta: editTipo.trim() || cuenta.tipoCuenta,
        saldo: saldoNum,
        ...(pin ? { pin } : {}),
      });

      setCuenta(actualizado);
      setShowDbModal(false);
      playSound("success");
      showToast("¡Datos del usuario actualizados en LocalStorage!", "success");
      await mostrarDialogoExito(
        "Datos Guardados",
        "La información del usuario se actualizó correctamente en LocalStorage."
      );
    } catch (err: unknown) {
      playSound("error");
      const msg = err instanceof Error ? err.message : "Error al guardar en LocalStorage";
      showToast(msg, "error");
      await mostrarDialogoError("Error al Guardar", msg);
    }
  };

  // Restaurar valores iniciales de Ash Ketchum en LocalStorage
  const handleRestaurarDatosIniciales = async () => {
    const confirmar = await mostrarDialogoConfirmacion(
      "¿Restaurar datos iniciales?",
      "Se restablecerá la cuenta de Ash Ketchum (0987654321), PIN 1234 y saldo inicial de $500.00 en LocalStorage.",
      "Sí, restaurar"
    );
    if (!confirmar) return;

    const { usuario, transacciones, servicios: listaServicios } = restablecerDatosInicialesLocalStorage();
    setCuenta(usuario);
    setTransactions(transacciones);
    setServicios(listaServicios);
    setEditNombre(usuario.nombre);
    setEditTipo(usuario.tipoCuenta);
    setEditSaldo(usuario.saldo.toFixed(2));
    setEditPin("");
    setShowDbModal(false);
    playSound("success");
    showToast("Datos de Ash Ketchum ($500.00 | PIN 1234 | Cuenta 0987654321) restaurados en LocalStorage.", "success");
    await mostrarDialogoExito(
      "Datos Iniciales Restaurados",
      "Titular: Ash Ketchum\nCuenta: 0987654321\nPIN: 1234\nSaldo Inicial: $500.00"
    );
  };

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const getContainerStyle = () => {
    switch (screenSize) {
      case "normal":
        return {
          width: "min(95vw, calc(80vh * 4016 / 2920))",
          maxWidth: "1024px",
          aspectRatio: "4016 / 2920",
        };
      case "max":
        return {
          width: "min(99vw, calc(95vh * 4016 / 2920))",
          maxWidth: "1680px",
          aspectRatio: "4016 / 2920",
        };
      case "grande":
      default:
        return {
          width: "min(98vw, calc(90vh * 4016 / 2920))",
          maxWidth: "1440px",
          aspectRatio: "4016 / 2920",
        };
    }
  };

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center p-1 sm:p-2 md:p-3 bg-gradient-to-br from-slate-950 via-[#0d1527] to-[#1e0d16] select-none text-black">
      {/* Barra superior */}
      <div
        className="w-full flex items-center justify-between mb-1.5 px-2 text-xs text-slate-400 transition-all duration-300"
        style={{ maxWidth: getContainerStyle().maxWidth }}
      >
        <div className="flex items-center gap-2">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full animate-pulse ${
              dbStatus === "conectado" ? "bg-emerald-500" : dbStatus === "error" ? "bg-rose-500" : "bg-amber-400"
            }`}
          ></span>
          <span className="font-orbitron font-semibold tracking-wider text-slate-300">
            POKÉMON BANK ATM v3.0 • EN LÍNEA
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded-full border text-emerald-400 bg-emerald-950/70 border-emerald-700/60">
            ● LocalStorage: Activo ({cuenta.numeroCuenta})
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Botón de configuración de LocalStorage */}
          <button
            onClick={() => {
              playSound("beep");
              setEditNombre(cuenta.nombre);
              setEditTipo(cuenta.tipoCuenta);
              setEditSaldo(cuenta.saldo.toString());
              setEditPin("");
              setShowDbModal(true);
            }}
            className="flex items-center gap-1.5 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-700/60 text-indigo-300 hover:text-white px-2.5 py-1 rounded text-[10px] sm:text-xs font-orbitron font-semibold transition-all cursor-pointer shadow-xs"
            title="Configuración de LocalStorage y datos del usuario"
          >
            <span>💾</span>
            <span>LocalStorage & Datos</span>
          </button>

          {/* Tamaño de pantalla */}
          <div className="flex items-center gap-1 bg-slate-900/80 backdrop-blur px-2 py-0.5 rounded-lg border border-slate-700/60">
            <span className="text-[10px] sm:text-xs text-slate-400 font-semibold mr-1">Pantalla:</span>
            <button
              onClick={() => {
                playSound("beep");
                setScreenSize("normal");
              }}
              className={`px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-orbitron transition-all cursor-pointer ${
                screenSize === "normal"
                  ? "bg-sky-600 text-white font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Normal
            </button>
            <button
              onClick={() => {
                playSound("beep");
                setScreenSize("grande");
              }}
              className={`px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-orbitron transition-all cursor-pointer ${
                screenSize === "grande"
                  ? "bg-sky-600 text-white font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Grande
            </button>
            <button
              onClick={() => {
                playSound("beep");
                setScreenSize("max");
              }}
              className={`px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-orbitron transition-all cursor-pointer ${
                screenSize === "max"
                  ? "bg-sky-600 text-white font-bold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Máx
            </button>
            <button
              onClick={() => {
                playSound("beep");
                toggleFullscreen();
              }}
              className="ml-1 px-1.5 py-0.5 rounded text-[10px] sm:text-xs font-orbitron bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-all cursor-pointer"
              title="Pantalla Completa"
            >
              ⛶ Full
            </button>
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="hover:text-white transition-colors cursor-pointer flex items-center gap-1 text-[11px] sm:text-xs text-slate-400"
            title="Alternar Sonido"
          >
            <span>{soundEnabled ? "🔊 ON" : "🔇 OFF"}</span>
          </button>

          {activeScreen !== "main" && activeScreen !== "login" && (
            <button
              onClick={() => {
                playSound("beep");
                setActiveScreen("main");
                setShowPinPad(false);
              }}
              className="bg-red-600/90 hover:bg-red-600 text-white px-2.5 py-1 rounded font-orbitron font-bold text-[10px] tracking-wider transition-colors cursor-pointer"
            >
              ← MENÚ PRINCIPAL
            </button>
          )}

          {activeScreen !== "login" && (
            <button
              onClick={handleSalir}
              className="bg-slate-800 hover:bg-rose-700 border border-slate-600 text-slate-200 hover:text-white px-2.5 py-1 rounded font-orbitron font-bold text-[10px] tracking-wider transition-colors cursor-pointer"
              title="Cerrar sesión y salir del cajero"
            >
              🚪 SALIR
            </button>
          )}
        </div>
      </div>

      {/* Pokedex */}
      <div
        className="relative pokedex-glow transition-all duration-300 my-auto"
        style={getContainerStyle()}
      >
        {/* Pantalla */}
        <div
          className="absolute z-10 bg-white overflow-hidden flex flex-col"
          style={{
            left: "10.2%",
            top: "22.2%",
            width: "81.8%",
            height: "68.0%",
            borderRadius: "14px",
          }}
        >
          {/* Notificación */}
          {statusMessage && (
            <div
              className={`absolute top-2 left-4 right-4 z-50 px-4 py-2 rounded-xl font-orbitron text-xs sm:text-sm text-center shadow-xl border animate-bounce ${
                statusMessage.type === "success"
                  ? "bg-emerald-950/95 text-emerald-300 border-emerald-500"
                  : statusMessage.type === "error"
                  ? "bg-rose-950/95 text-rose-300 border-rose-500"
                  : "bg-slate-900/95 text-sky-300 border-sky-500"
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          {/* Pantalla de inicio de sesión por PIN */}
          {activeScreen === "login" && (
            <div className="w-full h-full flex flex-col items-center justify-between p-[3.5%] bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900">
              <div className="text-center">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-orbitron font-bold text-[10px] tracking-wider">
                  ACCESO AL CAJERO AUTOMÁTICO
                </span>
                <h1 className="font-orbitron font-black text-[clamp(14px,1.85vw,26px)] text-slate-900 mt-1">
                  BIENVENIDO A POKÉMON BANK
                </h1>
                <p className="text-[clamp(10px,1.1vw,14px)] text-slate-600">
                  Ingrese su PIN de 4 dígitos para acceder a su cuenta
                </p>
              </div>

              <div className="w-full max-w-xs bg-white rounded-2xl border-2 border-[#548092] p-3.5 shadow-sm text-center">
                <div className="flex justify-center gap-3 mb-2.5">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`w-8 h-9 border-2 rounded-lg flex items-center justify-center text-lg font-bold font-mono transition-all ${
                        loginPin.length > idx
                          ? "border-[#2f677d] bg-sky-50 text-sky-900"
                          : "border-slate-300 bg-slate-50 text-slate-300"
                      }`}
                    >
                      {loginPin.length > idx ? "•" : ""}
                    </div>
                  ))}
                </div>

                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={loginPin}
                  onChange={(e) => {
                    const soloDigitos = e.target.value.replace(/\D/g, "").slice(0, 4);
                    setLoginPin(soloDigitos);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleLoginPin();
                  }}
                  placeholder="PIN (Ej. 1234)"
                  aria-label="Ingrese su PIN de 4 dígitos"
                  className="w-44 text-center px-2.5 py-1 mb-2.5 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#2f677d]"
                />

                <div className="grid grid-cols-3 gap-1.5 max-w-[210px] mx-auto mb-2.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, "C", 0, "⌫"].map((keyVal) => (
                    <button
                      key={String(keyVal)}
                      type="button"
                      onClick={() => {
                        playSound("beep");
                        if (keyVal === "C") {
                          setLoginPin("");
                        } else if (keyVal === "⌫") {
                          setLoginPin(loginPin.slice(0, -1));
                        } else if (loginPin.length < 4) {
                          setLoginPin(loginPin + String(keyVal));
                        }
                      }}
                      className="py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-xs font-orbitron font-bold text-slate-800 transition-colors cursor-pointer border border-slate-200"
                    >
                      {keyVal}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleLoginPin}
                  className="w-full py-2 bg-[#00d84a] hover:bg-[#00c043] border border-[#0a8a35] text-black font-orbitron font-black text-xs rounded-xl transition-colors cursor-pointer shadow-xs"
                >
                  INGRESAR AL CAJERO
                </button>
              </div>

              <div className="text-[10px] font-mono text-slate-500 text-center">
                Titular registrado en LocalStorage: <strong className="text-slate-700">{cuenta.nombre}</strong> • Cuenta:{" "}
                <strong className="text-slate-700">{cuenta.numeroCuenta}</strong> • PIN inicial: <strong className="text-slate-700">1234</strong>
              </div>
            </div>
          )}

          {/* Menú principal */}
          {activeScreen === "main" && (
            <div className="w-full h-full flex flex-col justify-between p-[3.5%] sm:p-[4%]">
              {/* Foto y datos de la cuenta */}
              <div className="flex items-center gap-[4%] w-full">
                <div
                  className="w-[21%] aspect-square rounded-2xl border-[1px] border-dashed border-zinc-600/80 flex items-center justify-center p-[4%] bg-white flex-shrink-0 shadow-xs"
                >
                  <img
                    src={cuenta.fotoPerfil}
                    alt="Charizard"
                    className="w-full h-full object-contain pointer-events-none select-none"
                    draggable={false}
                  />
                </div>

                <div className="flex flex-col justify-center min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h1 className="font-orbitron font-black text-black leading-tight tracking-wider text-[clamp(13px,1.9vw,28px)] uppercase truncate">
                      {cuenta.nombre}
                    </h1>
                    <button
                      type="button"
                      onClick={handleSalir}
                      className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-orbitron font-bold text-[clamp(9px,1vw,13px)] cursor-pointer transition-colors shadow-xs flex-shrink-0"
                    >
                      Salir ➔
                    </button>
                  </div>
                  <p className="font-sans font-medium text-zinc-800 tracking-wide mt-[1%] text-[clamp(11px,1.4vw,20px)] uppercase">
                    {cuenta.tipoCuenta} • Saldo:{" "}
                    <strong className="font-orbitron text-emerald-700">
                      ${cuenta.saldo.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                    </strong>
                  </p>
                  <p className="font-sans font-normal text-zinc-800 tracking-wider mt-[0.5%] text-[clamp(11px,1.4vw,20px)]">
                    Cuenta: <strong>{cuenta.numeroCuenta}</strong>
                  </p>
                </div>
              </div>

              <div className="w-full pt-[0.5%]">
                <h2 className="font-orbitron font-extrabold text-black text-[clamp(12px,1.75vw,25px)]">
                  ¿Que servicio necesitar realizar?
                </h2>
              </div>

              {/* Botones del menú */}
              <div className="grid grid-cols-2 gap-x-[3.8%] gap-y-[3.5%] w-full pb-[1%]">
                {/* Depositar */}
                <button
                  onClick={() => {
                    playSound("beep");
                    reiniciarDeposito();
                    setActiveScreen("depositar");
                  }}
                  className="group flex items-center gap-[6%] px-[6%] py-[4.2%] rounded-xl sm:rounded-2xl border-2 border-[#548092] bg-white hover:border-[#2f677d] hover:bg-slate-50/90 active:scale-[0.98] transition-all cursor-pointer shadow-xs hover:shadow-md"
                >
                  <div className="w-[18%] max-w-[48px] aspect-[4/3] flex items-center justify-center flex-shrink-0">
                    <img
                      src="/ICONOS%20POKEMON%20BANK/PedirDinero.png"
                      alt="Depositar"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span className="font-orbitron font-black text-black tracking-wide text-[clamp(12px,1.7vw,24px)] leading-none">
                    Depositar
                  </span>
                </button>

                {/* Consultar saldo */}
                <button
                  onClick={() => {
                    playSound("beep");
                    setActiveScreen("consultar");
                    recargarTransacciones();
                  }}
                  className="group flex items-center gap-[6%] px-[6%] py-[4.2%] rounded-xl sm:rounded-2xl border-2 border-[#548092] bg-white hover:border-[#2f677d] hover:bg-slate-50/90 active:scale-[0.98] transition-all cursor-pointer shadow-xs hover:shadow-md"
                >
                  <div className="w-[18%] max-w-[48px] aspect-[4/3] flex items-center justify-center flex-shrink-0">
                    <img
                      src="/ICONOS%20POKEMON%20BANK/Monedero.png"
                      alt="Consultar saldo"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span className="font-orbitron font-black text-black tracking-wide text-[clamp(12px,1.7vw,24px)] leading-none">
                    Consultar saldo
                  </span>
                </button>

                {/* Retirar */}
                <button
                  onClick={() => {
                    playSound("beep");
                    reiniciarRetiro();
                    setActiveScreen("retirar");
                  }}
                  className="group flex items-center gap-[6%] px-[6%] py-[4.2%] rounded-xl sm:rounded-2xl border-2 border-[#548092] bg-white hover:border-[#2f677d] hover:bg-slate-50/90 active:scale-[0.98] transition-all cursor-pointer shadow-xs hover:shadow-md"
                >
                  <div className="w-[18%] max-w-[48px] aspect-[4/3] flex items-center justify-center flex-shrink-0">
                    <img
                      src="/ICONOS%20POKEMON%20BANK/RetirarDinero.png"
                      alt="Retirar"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span className="font-orbitron font-black text-black tracking-wide text-[clamp(12px,1.7vw,24px)] leading-none">
                    Retirar
                  </span>
                </button>

                {/* Pagar servicios */}
                <button
                  onClick={() => {
                    playSound("beep");
                    setActiveScreen("pagar");
                  }}
                  className="group flex items-center gap-[6%] px-[6%] py-[4.2%] rounded-xl sm:rounded-2xl border-2 border-[#548092] bg-white hover:border-[#2f677d] hover:bg-slate-50/90 active:scale-[0.98] transition-all cursor-pointer shadow-xs hover:shadow-md"
                >
                  <div className="w-[18%] max-w-[48px] aspect-[4/3] flex items-center justify-center flex-shrink-0">
                    <img
                      src="/ICONOS%20POKEMON%20BANK/PagarServicios.png"
                      alt="Pagar servicios"
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <span className="font-orbitron font-black text-black tracking-wide text-[clamp(12px,1.7vw,24px)] leading-none">
                    Pagar servicios
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Pantalla de depósito */}
          {activeScreen === "depositar" && (
            <div className="w-full h-full flex flex-col p-[6%] bg-white text-black">
              {depositStep === "monto" && (
                <>
                  <h2 className="font-orbitron font-black text-[clamp(12px,1.6vw,22px)] mt-[2%] mb-[4%]">
                    ¿Que cantidad quiere depositar?
                  </h2>

                  <div className="grid grid-flow-col grid-rows-4 grid-cols-2 gap-x-[12%] gap-y-[4%] flex-1 max-h-[55%]">
                    {[5, 10, 20, 40, 60, 100, 200].map((amt) => (
                      <button
                        key={amt}
                        onClick={() => {
                          playSound("beep");
                          setDepositAmount(amt);
                        }}
                        className={`px-[4%] rounded-lg border border-[#548092] text-left font-orbitron font-black text-[clamp(10px,1.15vw,16px)] transition-colors cursor-pointer ${
                          depositAmount === amt ? "bg-[#9ec5f8]" : "bg-white hover:bg-slate-50"
                        }`}
                      >
                        ${amt.toFixed(2)}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        playSound("beep");
                        setDepositAmount(null);
                        setCustomAmount("");
                        setDepositStep("otra");
                      }}
                      className="px-[4%] rounded-lg border border-[#548092] bg-white hover:bg-slate-50 text-left font-orbitron font-black text-[clamp(10px,1.15vw,16px)] transition-colors cursor-pointer"
                    >
                      Otra cantidad
                    </button>
                  </div>

                  <div className="flex justify-center gap-[4%] mt-auto">
                    <button
                      onClick={() => {
                        playSound("beep");
                        reiniciarDeposito();
                        setActiveScreen("main");
                      }}
                      className="px-[5%] py-[1.2%] rounded-lg bg-white hover:bg-slate-50 border border-[#548092] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] cursor-pointer transition-colors active:scale-95"
                    >
                      ← Menú principal
                    </button>
                    <button
                      onClick={() => pedirPinDeposito(depositAmount)}
                      className="flex items-center gap-2 px-[6%] py-[1.2%] rounded-lg bg-[#00d84a] hover:bg-[#00c043] border border-[#0a8a35] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] cursor-pointer transition-colors active:scale-95"
                    >
                      <img src="/ICONOS%20POKEMON%20BANK/DepositNegro.png" alt="" className="h-[1.4em] w-auto" />
                      Depositar
                    </button>
                  </div>
                </>
              )}

              {depositStep === "otra" && (
                <>
                  <div className="my-auto">
                    <h2 className="font-orbitron font-black text-[clamp(12px,1.6vw,22px)] mb-[2%]">
                      Digite la cantidad a depositar
                    </h2>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="$0.00"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") pedirPinDeposito(parseFloat(customAmount));
                      }}
                      autoFocus
                      className="w-[40%] px-[2%] py-[1%] rounded-lg border border-[#548092] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] focus:outline-none focus:ring-2 focus:ring-[#9ec5f8]"
                    />
                  </div>

                  <div className="flex justify-center gap-[4%] mb-[2%]">
                    <button
                      onClick={() => {
                        playSound("beep");
                        setCustomAmount("");
                        setDepositStep("monto");
                      }}
                      className="px-[5%] py-[1.2%] rounded-lg bg-white hover:bg-slate-50 border border-[#548092] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] cursor-pointer transition-colors active:scale-95"
                    >
                      ← Regresar
                    </button>
                    <button
                      onClick={() => pedirPinDeposito(parseFloat(customAmount))}
                      className="flex items-center gap-2 px-[6%] py-[1.2%] rounded-lg bg-[#00d84a] hover:bg-[#00c043] border border-[#0a8a35] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] cursor-pointer transition-colors active:scale-95"
                    >
                      <img src="/ICONOS%20POKEMON%20BANK/DepositNegro.png" alt="" className="h-[1.4em] w-auto" />
                      Depositar
                    </button>
                  </div>
                </>
              )}

              {depositStep === "pin" && (
                <TecladoPin
                  pin={depositPin}
                  setPin={setDepositPin}
                  etiquetaMonto="Monto a depositar"
                  monto={depositAmount ?? 0}
                  textoBoton="Confirmar Depósito"
                  textoCargando="Depositando..."
                  cargando={loadingAction}
                  color="emerald"
                  onTecla={() => playSound("beep")}
                  onAtras={() => setDepositStep("monto")}
                  onConfirmar={handleDeposit}
                />
              )}
            </div>
          )}

          {/* Pantalla de consulta */}
          {activeScreen === "consultar" && (
            <div className="w-full h-full flex flex-col justify-between p-[4%] bg-slate-50 text-slate-900">
              <div className="flex items-center justify-between border-b pb-2 border-slate-300">
                <span className="text-sky-700 font-bold font-orbitron text-sm sm:text-base">
                  ESTADO DE CUENTA & MOVIMIENTOS RECIENTES
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  {new Date().toLocaleDateString("es-MX")} • ATM-01
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 my-auto py-2">
                {/* Datos de la cuenta */}
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      Titular de la cuenta
                    </p>
                    <p className="font-orbitron font-extrabold text-xs sm:text-sm text-black leading-tight">
                      {cuenta.nombre}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-1">Cuenta: {cuenta.numeroCuenta}</p>
                    <p className="text-[11px] text-slate-600">Tipo: {cuenta.tipoCuenta}</p>
                    <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-orbitron font-bold bg-amber-100 text-amber-800">
                      {cuenta.nivelEntrenador}
                    </span>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100">
                    <p className="text-[10px] text-slate-500 font-semibold">Saldo Disponible en Cajero:</p>
                    <p className="font-orbitron font-black text-lg sm:text-xl text-sky-800">
                      ${cuenta.saldo.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                {/* Últimos movimientos */}
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex flex-col">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      Últimos Movimientos
                    </p>
                    <span className="text-[9px] text-slate-400 font-mono">
                      {transactions.length} registros
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-[140px]">
                    {transactions.length === 0 && (
                      <p className="text-[11px] text-slate-400 text-center py-3">Sin movimientos registrados</p>
                    )}
                    {transactions.slice(0, 5).map((tx) => (
                      <div
                        key={tx.id}
                        onClick={() => setActiveReceipt(tx)}
                        className="flex items-center justify-between text-[11px] border-b border-slate-100 pb-1 hover:bg-slate-50 p-1 rounded cursor-pointer transition-colors"
                        title="Click para ver comprobante"
                      >
                        <div className="truncate mr-2">
                          <p className="font-medium text-slate-800 truncate leading-tight">{tx.descripcion}</p>
                          <span className="text-[9px] text-slate-400">{tx.fecha} • {tx.referencia}</span>
                        </div>
                        <span
                          className={`font-orbitron font-bold whitespace-nowrap text-xs ${
                            tx.tipo === "DEPOSITO" ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {tx.tipo === "DEPOSITO" ? "+" : "-"}${tx.monto.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-200 text-xs">
                <button
                  onClick={() => setActiveScreen("main")}
                  className="font-orbitron text-xs text-slate-600 hover:text-black font-semibold cursor-pointer"
                >
                  ← Volver al Menú
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      playSound("beep");
                      recargarTransacciones();
                      setActiveScreen("historial");
                    }}
                    className="bg-[#d33f3f] hover:bg-[#b83232] text-white px-3 py-1 rounded font-orbitron font-bold text-[10px] tracking-wider transition-colors cursor-pointer"
                  >
                    📊 ESTADÍSTICAS
                  </button>
                  <button
                    onClick={() => {
                      playSound("success");
                      generarEstadoCuentaPDF(cuenta, transactions);
                      showToast("Estado de cuenta generado en PDF con jsPDF.", "success");
                    }}
                    className="bg-[#548092] hover:bg-[#38677a] text-white px-3 py-1 rounded font-orbitron font-bold text-[10px] tracking-wider transition-colors cursor-pointer"
                  >
                    📄 IMPRIMIR SALDO (PDF)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Pantalla de estadísticas */}
          {activeScreen === "historial" && (
            <div className="w-full h-full flex flex-col bg-white text-black">
              <div className="relative bg-[#d33f3f] border-b-[3px] border-black py-[1.8%] text-center flex-shrink-0">
                <button
                  onClick={() => {
                    playSound("beep");
                    setActiveScreen("consultar");
                  }}
                  className="absolute left-[2%] top-1/2 -translate-y-1/2 font-orbitron text-[clamp(9px,0.9vw,13px)] text-white/90 hover:text-white cursor-pointer"
                >
                  ← Volver
                </button>
                <h2 className="font-orbitron font-bold text-white tracking-wide text-[clamp(12px,1.6vw,22px)]">
                  Estadisticas de Transacciones
                </h2>
                <span className="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 w-[clamp(22px,3.2vw,44px)] aspect-square rounded-full bg-[#d9d9d9] border-[3px] border-black" />
              </div>

              <div className="grid grid-cols-[3fr_2fr] gap-[4%] px-[4%] pt-[5%] pb-[3%] flex-1 min-h-0">
                <div className="border-2 border-black rounded-xl p-[2%] flex min-h-0">
                  <GraficaTransacciones transacciones={transactions} />
                </div>

                <div className="overflow-y-auto pr-2 min-h-0 [scrollbar-width:thin] [scrollbar-color:#000_transparent]">
                  {transactions.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-4">Sin transacciones</p>
                  )}
                  {transactions.map((tx) => {
                    const monto = tx.saldoPosterior - tx.saldoAnterior;
                    return (
                      <div
                        key={tx.id}
                        onClick={() => setActiveReceipt(tx)}
                        title="Click para ver comprobante"
                        className="flex items-center justify-between gap-2 border-b-2 border-black py-[3%] cursor-pointer hover:bg-slate-50"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-[clamp(10px,1.05vw,15px)] leading-tight truncate">{tx.descripcion}</p>
                          <p className="text-[clamp(9px,0.95vw,13px)] text-slate-700">{tx.fecha}</p>
                        </div>
                        <span
                          className={`font-orbitron font-bold whitespace-nowrap text-[clamp(10px,1.05vw,15px)] [-webkit-text-stroke:0.4px_#000] ${
                            monto >= 0 ? "text-[#00e33a]" : "text-[#ff1a1a]"
                          }`}
                        >
                          $ {monto.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Pantalla de retiro */}
          {activeScreen === "retirar" && (
            <div className="w-full h-full flex flex-col p-[6%] bg-white text-black">
              {!showPinPad && !retiroOtra && (
                <>
                  <h2 className="font-orbitron font-black text-[clamp(12px,1.6vw,22px)] mt-[2%] mb-[4%]">
                    ¿Que cantidad quiere retirar?
                  </h2>

                  <div className="grid grid-flow-col grid-rows-4 grid-cols-2 gap-x-[12%] gap-y-[4%] flex-1 max-h-[55%]">
                    {[5, 10, 20, 40, 60, 100, 200].map((amt) => (
                      <button
                        key={amt}
                        onClick={() => {
                          playSound("beep");
                          setWithdrawAmount(amt);
                        }}
                        className={`px-[4%] rounded-lg border border-[#548092] text-left font-orbitron font-black text-[clamp(10px,1.15vw,16px)] transition-colors cursor-pointer ${
                          withdrawAmount === amt ? "bg-[#9ec5f8]" : "bg-white hover:bg-slate-50"
                        }`}
                      >
                        ${amt.toFixed(2)}
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        playSound("beep");
                        setWithdrawAmount(null);
                        setCustomAmount("");
                        setRetiroOtra(true);
                      }}
                      className="px-[4%] rounded-lg border border-[#548092] bg-white hover:bg-slate-50 text-left font-orbitron font-black text-[clamp(10px,1.15vw,16px)] transition-colors cursor-pointer"
                    >
                      Otra cantidad
                    </button>
                  </div>

                  <div className="flex justify-center mt-auto">
                    <button
                      onClick={() => iniciarRetiro(withdrawAmount)}
                      className="flex items-center gap-2 px-[6%] py-[1.2%] rounded-lg bg-[#00d84a] hover:bg-[#00c043] border border-[#0a8a35] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] cursor-pointer transition-colors active:scale-95"
                    >
                      <img src="/ICONOS%20POKEMON%20BANK/RetirarDineroNegro.png" alt="" className="h-[1.4em] w-auto" />
                      Retirar
                    </button>
                  </div>
                </>
              )}

              {!showPinPad && retiroOtra && (
                <>
                  <div className="my-auto">
                    <h2 className="font-orbitron font-black text-[clamp(12px,1.6vw,22px)] mb-[2%]">
                      Digite la cantidad a retirar
                    </h2>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="$0.00"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") iniciarRetiro(parseFloat(customAmount));
                      }}
                      autoFocus
                      className="w-[40%] px-[2%] py-[1%] rounded-lg border border-[#548092] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] focus:outline-none focus:ring-2 focus:ring-[#9ec5f8]"
                    />
                  </div>

                  <div className="flex justify-center gap-[4%] mb-[2%]">
                    <button
                      onClick={() => {
                        playSound("beep");
                        setCustomAmount("");
                        setRetiroOtra(false);
                      }}
                      className="px-[5%] py-[1.2%] rounded-lg bg-white hover:bg-slate-50 border border-[#548092] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] cursor-pointer transition-colors active:scale-95"
                    >
                      ← Regresar
                    </button>
                    <button
                      onClick={() => iniciarRetiro(parseFloat(customAmount))}
                      className="flex items-center gap-2 px-[6%] py-[1.2%] rounded-lg bg-[#00d84a] hover:bg-[#00c043] border border-[#0a8a35] font-orbitron font-black text-[clamp(10px,1.15vw,16px)] cursor-pointer transition-colors active:scale-95"
                    >
                      <img src="/ICONOS%20POKEMON%20BANK/RetirarDineroNegro.png" alt="" className="h-[1.4em] w-auto" />
                      Retirar
                    </button>
                  </div>
                </>
              )}

              {showPinPad && (
                <TecladoPin
                  pin={withdrawPin}
                  setPin={setWithdrawPin}
                  etiquetaMonto="Monto a retirar"
                  monto={withdrawAmount ?? 0}
                  textoBoton="Confirmar Retiro"
                  textoCargando="Dispensando..."
                  cargando={loadingAction}
                  color="amber"
                  onTecla={() => playSound("beep")}
                  onAtras={() => {
                    setShowPinPad(false);
                    setRetiroOtra(false);
                  }}
                  onConfirmar={confirmarRetiroConPin}
                />
              )}
            </div>
          )}

          {/* Pantalla de pago de servicios */}
          {activeScreen === "pagar" && (
            <div className="w-full h-full flex flex-col justify-between p-[4%] bg-slate-50 text-slate-900">
              <div className="flex items-center justify-between border-b pb-2 border-slate-300">
                <span className="text-indigo-700 font-bold font-orbitron text-sm sm:text-base">
                  PAGO DE SERVICIOS DE LA REGIÓN KANTO
                </span>
                <span className="text-xs font-orbitron text-slate-600">
                  Saldo: ${cuenta.saldo.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="my-auto py-1">
                {servicios.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 font-orbitron">Cargando servicios...</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {servicios.map((serv) => (
                      <div
                        key={serv.id}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer bg-white flex items-center gap-2 ${
                          selectedServiceId === serv.id
                            ? "border-indigo-600 ring-2 ring-indigo-200"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                        onClick={() => {
                          playSound("beep");
                          setSelectedServiceId(serv.id);
                        }}
                      >
                        <span className="text-xl">{serv.icono}</span>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs text-slate-800 leading-tight">{serv.nombre}</p>
                          <p className="text-[10px] text-slate-500">{serv.institucion}</p>
                          <p className="text-[10px] font-mono text-indigo-700 mt-0.5 truncate">NPE {serv.npe}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-center gap-2 max-w-sm mx-auto mt-3">
                  <input
                    type="number"
                    placeholder="Monto a pagar"
                    value={montoServicio}
                    onChange={(e) => setMontoServicio(e.target.value)}
                    disabled={loadingAction}
                    className="w-44 px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-lg font-orbitron focus:outline-none focus:border-indigo-600 bg-white"
                  />
                  <button
                    disabled={loadingAction}
                    onClick={() => {
                      handlePayService(selectedServiceId, parseFloat(montoServicio));
                    }}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-orbitron font-bold text-xs transition-colors cursor-pointer shadow-xs active:scale-95"
                  >
                    {loadingAction ? "..." : "Pagar"}
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <button
                  onClick={() => setActiveScreen("main")}
                  className="font-orbitron text-xs text-slate-600 hover:text-black font-semibold cursor-pointer"
                >
                  ← Volver al Menú
                </button>
                <span className="text-[10px] text-slate-400 font-mono">
                  Pagos procesados vía Silph Co. Network
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Marco de la pokedex */}
        <img
          src="/assets/POKEDEX.png"
          alt="Pokedex Frame"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none z-20"
          draggable={false}
        />

        {/* Logo */}
        <div
          className="absolute z-30 pointer-events-auto"
          style={{
            left: "34.08%",
            top: "1.75%",
            width: "25.68%",
          }}
        >
          <img
            src="/assets/POKEMON BANK PNG.png"
            alt="Pokémon Bank"
            className="w-full h-auto object-contain select-none drop-shadow-md cursor-pointer hover:scale-[1.02] transition-transform"
            draggable={false}
            onClick={() => {
              playSound("beep");
              if (activeScreen !== "login") {
                setActiveScreen("main");
              }
            }}
          />
        </div>
      </div>

      {/* Comprobante */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-amber-50 text-slate-900 rounded-xl w-full max-w-sm p-5 font-mono shadow-2xl border-2 border-amber-200 relative">
            <div className="text-center border-b-2 border-dashed border-slate-400 pb-3 mb-3">
              <h4 className="font-orbitron font-black text-sm tracking-wider text-slate-900">
                POKÉMON BANK ATM
              </h4>
              <p className="text-[10px] text-slate-600">SUCURSAL CIUDAD CELESTE #01</p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                {activeReceipt.fecha}
              </p>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Operación:</span>
                <span className="font-bold text-black">{ETIQUETA_TIPO[activeReceipt.tipo]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Descripción:</span>
                <span className="font-semibold text-right truncate max-w-[170px]">{activeReceipt.descripcion}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Referencia:</span>
                <span className="font-bold font-mono">{activeReceipt.referencia}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Titular:</span>
                <span className="truncate max-w-[170px]">{cuenta.nombre}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">No. Cuenta:</span>
                <span>{cuenta.numeroCuenta}</span>
              </div>

              <div className="border-t border-dashed border-slate-300 my-2 pt-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600">Monto:</span>
                  <span className="font-orbitron font-bold text-sm text-slate-900">
                    ${activeReceipt.monto.toLocaleString("es-MX", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 mt-0.5">
                  <span>Saldo Anterior:</span>
                  <span>${activeReceipt.saldoAnterior.toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-emerald-800 mt-0.5">
                  <span>Saldo Posterior:</span>
                  <span>${activeReceipt.saldoPosterior.toLocaleString("es-MX", { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            <div className="border-t-2 border-dashed border-slate-400 mt-4 pt-3 text-center">
              <p className="text-[10px] text-slate-500">
                ¡Gracias por utilizar la red de Cajeros Pokémon Bank!
              </p>
              <p className="text-[9px] font-mono text-slate-400 mt-1">
                AUT: {activeReceipt.referencia} • CAJERO POKEDEX-01
              </p>
            </div>

            <div className="flex justify-between gap-2 mt-4 pt-2 border-t border-slate-200">
              <button
                onClick={() => {
                  playSound("beep");
                  setActiveReceipt(null);
                }}
                className="flex-1 py-1.5 bg-slate-300 hover:bg-slate-400 text-slate-800 font-orbitron font-semibold text-xs rounded transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                onClick={() => {
                  playSound("success");
                  generarComprobantePDF(activeReceipt, cuenta);
                  showToast("Comprobante PDF descargado correctamente.", "success");
                }}
                className="flex-1 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-orbitron font-bold text-xs rounded transition-colors cursor-pointer"
              >
                📄 Descargar PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de la db */}
      {showDbModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-6 text-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">🗄️</span>
                <h3 className="font-orbitron font-bold text-sm text-white">
                  Base de Datos & Esquema Supabase
                </h3>
              </div>
              <button
                onClick={() => setShowDbModal(false)}
                className="text-slate-400 hover:text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-emerald-950/40 border border-emerald-700/50 rounded-xl p-3 mb-4 text-xs">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Supabase: {dbStatus}</span>
              </div>
              <p className="text-[11px] text-slate-300">
                Cuenta del cajero: <code className="text-emerald-300">cuentas.id_cuenta = {cuenta.numeroCuenta}</code>
              </p>
              <p className="text-[10px] text-slate-400 mt-1">
                Script SQL con todas las tablas guardado en: <code className="text-amber-300">supabase_pokemon_bank.sql</code>
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-orbitron font-semibold text-slate-300 mb-1">
                  Nombre del Titular (nombre_titular):
                </label>
                <input
                  type="text"
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-orbitron text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-orbitron font-semibold text-slate-300 mb-1">
                    Tipo de Cuenta (tipo_cuenta):
                  </label>
                  <input
                    type="text"
                    value={editTipo}
                    onChange={(e) => setEditTipo(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-orbitron font-semibold text-slate-300 mb-1">
                    Nuevo PIN (pin):
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="Vacío = no cambiar"
                    value={editPin}
                    onChange={(e) => setEditPin(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-mono text-amber-300 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-orbitron font-semibold text-slate-300 mb-1">
                  Número de Cuenta (id_cuenta):
                </label>
                <input
                  type="text"
                  value={cuenta.numeroCuenta}
                  readOnly
                  className="w-full px-3 py-1.5 bg-slate-800/50 border border-slate-700 rounded-lg text-xs font-mono text-slate-400 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[11px] font-orbitron font-semibold text-slate-300 mb-1">
                  Saldo en Cuenta (saldo_disponible):
                </label>
                <input
                  type="number"
                  value={editSaldo}
                  onChange={(e) => setEditSaldo(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs font-orbitron text-emerald-400 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800">
              <p className="text-[11px] font-semibold text-slate-300 mb-1.5">Tablas del ATM incluidas:</p>
              <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                <span className="bg-slate-800/80 px-2 py-1 rounded text-sky-300">✓ cuentas</span>
                <span className="bg-slate-800/80 px-2 py-1 rounded text-sky-300">✓ transacciones</span>
                <span className="bg-slate-800/80 px-2 py-1 rounded text-sky-300">✓ servicios</span>
                <span className="bg-slate-800/80 px-2 py-1 rounded text-sky-300">✓ auditoria_accesos</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2.5 mt-5 pt-3 border-t border-slate-800">
              <button
                onClick={handleRestaurarDatosIniciales}
                className="px-3 py-1.5 bg-amber-600/90 hover:bg-amber-600 text-white rounded-lg text-xs font-orbitron font-bold transition-colors cursor-pointer"
                title="Restaurar Ash Ketchum, PIN 1234, Cuenta 0987654321 y Saldo $500.00"
              >
                ↺ Restaurar Ash Ketchum ($500)
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowDbModal(false)}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-orbitron text-slate-400 hover:text-white cursor-pointer"
                >
                  Cerrar
                </button>
                <button
                  onClick={handleGuardarDatosDB}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-orbitron font-bold transition-colors cursor-pointer shadow-md"
                >
                  Guardar en LocalStorage
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pie de página */}
      <footer className="mt-3 text-center text-xs text-slate-500 font-sans">
        Pokémon Bank Terminal Interface • ATM 100% Funcional con Depósitos, Retiros, Consultas y Pagos
      </footer>
    </main>
  );
}
