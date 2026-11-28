"use client";

import { useEffect, useRef } from "react";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler,
} from "chart.js";
import type { TransaccionATM } from "@/lib/atm-service";

// Registro de los elementos de Chart.js
Chart.register(
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler
);

interface PropsGrafica {
  transacciones: TransaccionATM[];
}

/**
 * Gráfico en Chart.js que muestra el dinero / movimiento de cada transacción
 * en el momento en que se realizó, con las fechas en el eje inferior.
 */
export default function GraficaTransaccionesChart({ transacciones }: PropsGrafica) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  // Ordenar de la más antigua a la más reciente para mostrar la evolución por fecha
  const datos = [...transacciones].slice(0, 8).reverse();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    if (datos.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fechas en el eje X inferior y montos/dinero de la transacción en cada punto
    const etiquetasFechas = datos.map((tx) => tx.fecha);
    const montosConSigno = datos.map((tx) =>
      Number((tx.saldoPosterior - tx.saldoAnterior).toFixed(2))
    );
    const saldosEnMomento = datos.map((tx) => Number(tx.saldoPosterior.toFixed(2)));
    const coloresPuntos = montosConSigno.map((m) => (m >= 0 ? "#00e33a" : "#ff1a1a"));

    // Plugin de Chart.js para dibujar el monto de la transacción ($ +200.00 / $ -60.00) en cada punto
    const pluginEtiquetasMonto = {
      id: "etiquetasMontoTransaccion",
      afterDatasetsDraw(chart: Chart) {
        const { ctx: c } = chart;
        const meta = chart.getDatasetMeta(0);
        c.save();
        c.font = "bold 10px Orbitron, sans-serif";
        c.textAlign = "center";

        meta.data.forEach((elemento, index) => {
          const monto = montosConSigno[index];
          const texto = `${monto >= 0 ? "+$" : "-$"}${Math.abs(monto).toFixed(2)}`;
          c.fillStyle = monto >= 0 ? "#059669" : "#dc2626";
          c.fillText(texto, elemento.x, elemento.y - 12);
        });

        c.restore();
      },
    };

    chartInstanceRef.current = new Chart(ctx, {
      type: "line",
      data: {
        labels: etiquetasFechas,
        datasets: [
          {
            label: "Dinero en cuenta ($)",
            data: saldosEnMomento,
            borderColor: "#0f172a",
            backgroundColor: "rgba(84, 128, 146, 0.18)",
            pointBackgroundColor: coloresPuntos,
            pointBorderColor: "#0f172a",
            pointBorderWidth: 2,
            pointRadius: 7,
            pointHoverRadius: 9,
            borderWidth: 2.5,
            tension: 0,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
          padding: {
            top: 22,
            right: 14,
            left: 6,
            bottom: 4,
          },
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            callbacks: {
              title(items) {
                const idx = items[0]?.dataIndex ?? 0;
                return `${datos[idx]?.descripcion ?? "Transacción"} (${datos[idx]?.fecha ?? ""})`;
              },
              label(item) {
                const idx = item.dataIndex;
                const monto = montosConSigno[idx];
                const saldo = saldosEnMomento[idx];
                const signo = monto >= 0 ? "+" : "-";
                return [
                  `Transacción: ${signo}$${Math.abs(monto).toFixed(2)}`,
                  `Saldo en ese momento: $${saldo.toFixed(2)}`,
                ];
              },
            },
          },
        },
        scales: {
          y: {
            ticks: {
              callback(value) {
                return `$${value}`;
              },
              font: {
                family: "Orbitron, sans-serif",
                size: 9,
              },
            },
          },
          x: {
            offset: true,
            ticks: {
              maxRotation: 25,
              minRotation: 0,
              font: {
                family: "Orbitron, sans-serif",
                size: 8.5,
              },
            },
          },
        },
      },
      plugins: [pluginEtiquetasMonto],
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [datos]);

  if (datos.length === 0) {
    return (
      <p className="m-auto text-xs text-slate-400 font-orbitron">
        Sin transacciones registradas
      </p>
    );
  }

  return (
    <div className="relative w-full h-full flex-1 min-h-[170px]">
      <canvas ref={canvasRef} aria-label="Gráfica de transacciones por fecha y monto" />
    </div>
  );
}
