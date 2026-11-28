import { jsPDF } from "jspdf";
import type { CuentaPokemon, TransaccionATM } from "./atm-service";

// Etiquetas legibles según el tipo de transacción
const NOMBRE_OPERACION: Record<TransaccionATM["tipo"], string> = {
  DEPOSITO: "DEPOSITO EN EFECTIVO",
  RETIRO: "RETIRO DE EFECTIVO",
  PAGO_SERVICIO: "PAGO DE SERVICIO",
};

// Genera y descarga el comprobante de una transacción en formato PDF utilizando jsPDF
export function generarComprobantePDF(
  transaccion: TransaccionATM,
  cuenta: CuentaPokemon
): void {
  // Formato tipo ticket bancario (80mm x 145mm)
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [80, 145],
  });

  // Fondo crema suave estilo comprobante de cajero
  doc.setFillColor(254, 252, 232);
  doc.rect(0, 0, 80, 145, "F");

  // Encabezado del banco
  doc.setFillColor(211, 63, 63);
  doc.rect(0, 0, 80, 18, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("courier", "bold");
  doc.setFontSize(11);
  doc.text("POKEMON BANK ATM", 40, 8, { align: "center" });

  doc.setFont("courier", "normal");
  doc.setFontSize(7);
  doc.text("SUCURSAL CIUDAD CELESTE - CAJERO #01", 40, 13, { align: "center" });

  // Datos generales del comprobante
  doc.setTextColor(30, 41, 59);
  doc.setFont("courier", "bold");
  doc.setFontSize(8.5);
  doc.text("COMPROBANTE DE TRANSACCION", 40, 25, { align: "center" });

  doc.setFont("courier", "normal");
  doc.setFontSize(7.5);
  doc.text(`Fecha/Hora: ${transaccion.fecha}`, 40, 30, { align: "center" });

  // Línea divisoria punteada
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(6, 34, 74, 34);

  // Información de la cuenta y operación
  let y = 40;
  const agregarFila = (etiqueta: string, valor: string, negrita = false) => {
    doc.setFont("courier", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(etiqueta, 6, y);

    doc.setFont("courier", negrita ? "bold" : "normal");
    doc.setTextColor(15, 23, 42);
    const textoRecortado = valor.length > 24 ? `${valor.slice(0, 22)}..` : valor;
    doc.text(textoRecortado, 74, y, { align: "right" });
    y += 6;
  };

  agregarFila("Titular:", cuenta.nombre, true);
  agregarFila("No. Cuenta:", cuenta.numeroCuenta, true);
  agregarFila("Tipo Cuenta:", cuenta.tipoCuenta);
  agregarFila("Referencia:", transaccion.referencia, true);
  agregarFila("Operacion:", NOMBRE_OPERACION[transaccion.tipo], true);
  agregarFila("Estado:", transaccion.estado);

  // Descripción del movimiento (puede ocupar hasta 2 líneas)
  doc.setFont("courier", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("Detalle:", 6, y);
  y += 4.5;
  doc.setTextColor(15, 23, 42);
  const lineasDetalle = doc.splitTextToSize(transaccion.descripcion, 68);
  doc.text(lineasDetalle.slice(0, 2), 6, y);
  y += lineasDetalle.slice(0, 2).length * 4 + 3;

  // Línea divisoria antes de los montos
  doc.line(6, y, 74, y);
  y += 6;

  // Desglose de montos y saldos
  agregarFila("Saldo Anterior:", `$${transaccion.saldoAnterior.toFixed(2)}`);
  agregarFila(
    "Monto Operacion:",
    `${transaccion.tipo === "DEPOSITO" ? "+" : "-"}$${transaccion.monto.toFixed(2)}`,
    true
  );

  // Caja resaltada para el saldo disponible posterior
  y += 1;
  doc.setFillColor(220, 252, 231);
  doc.setDrawColor(22, 163, 74);
  doc.roundedRect(6, y - 4, 68, 9, 1.5, 1.5, "FD");

  doc.setFont("courier", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(21, 128, 61);
  doc.text("Nuevo Saldo:", 9, y + 1.5);
  doc.text(`$${transaccion.saldoPosterior.toFixed(2)}`, 71, y + 1.5, { align: "right" });

  // Pie de página del comprobante
  y += 14;
  doc.setDrawColor(148, 163, 184);
  doc.line(6, y, 74, y);
  y += 5;

  doc.setFont("courier", "normal");
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  doc.text("Gracias por utilizar Pokemon Bank ATM", 40, y, { align: "center" });
  doc.text(`AUT: ${transaccion.referencia} | TERMINAL POKEDEX-01`, 40, y + 4, { align: "center" });

  // Descarga del archivo PDF
  const nombreArchivo = `comprobante-pokemon-bank-${transaccion.referencia}.pdf`;
  doc.save(nombreArchivo);
}

// Genera un comprobante PDF de consulta de estado de cuenta actual con jsPDF
export function generarEstadoCuentaPDF(
  cuenta: CuentaPokemon,
  transacciones: TransaccionATM[]
): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [80, 145],
  });

  doc.setFillColor(254, 252, 232);
  doc.rect(0, 0, 80, 145, "F");

  doc.setFillColor(47, 103, 125);
  doc.rect(0, 0, 80, 18, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("courier", "bold");
  doc.setFontSize(11);
  doc.text("POKEMON BANK ATM", 40, 8, { align: "center" });

  doc.setFont("courier", "normal");
  doc.setFontSize(7);
  doc.text("CONSULTA DE SALDO Y MOVIMIENTOS", 40, 13, { align: "center" });

  doc.setTextColor(15, 23, 42);
  doc.setFont("courier", "bold");
  doc.setFontSize(8.5);
  doc.text(`Titular: ${cuenta.nombre}`, 6, 26);
  doc.setFont("courier", "normal");
  doc.setFontSize(7.5);
  doc.text(`Cuenta: ${cuenta.numeroCuenta}`, 6, 31);
  doc.text(`Tipo: ${cuenta.tipoCuenta}`, 6, 36);

  doc.setFillColor(224, 242, 254);
  doc.roundedRect(6, 40, 68, 10, 1.5, 1.5, "F");
  doc.setFont("courier", "bold");
  doc.setFontSize(9);
  doc.setTextColor(3, 105, 161);
  doc.text(`SALDO: $${cuenta.saldo.toFixed(2)}`, 40, 46.5, { align: "center" });

  doc.setDrawColor(148, 163, 184);
  doc.line(6, 54, 74, 54);

  doc.setTextColor(30, 41, 59);
  doc.setFont("courier", "bold");
  doc.setFontSize(7.5);
  doc.text("ULTIMOS MOVIMIENTOS:", 6, 59);

  let y = 65;
  const ultimos = transacciones.slice(0, 8);
  if (ultimos.length === 0) {
    doc.setFont("courier", "normal");
    doc.text("Sin transacciones registradas.", 6, y);
  } else {
    ultimos.forEach((tx) => {
      doc.setFont("courier", "normal");
      doc.setFontSize(6.8);
      doc.setTextColor(51, 65, 85);
      const desc = tx.descripcion.length > 22 ? `${tx.descripcion.slice(0, 20)}..` : tx.descripcion;
      doc.text(`${tx.referencia} ${desc}`, 6, y);
      const signo = tx.tipo === "DEPOSITO" ? "+" : "-";
      doc.setFont("courier", "bold");
      doc.text(`${signo}$${tx.monto.toFixed(2)}`, 74, y, { align: "right" });
      y += 6;
    });
  }

  doc.save(`estado-cuenta-${cuenta.numeroCuenta}.pdf`);
}
