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
  Legend,
  Title,
  Filler,
} from "chart.js";
import type { TransaccionATM } from "@/lib/atm-service";

// Registro de los controladores y elementos de Chart.js para el Polígono de Frecuencias
Chart.register(
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Title,
  Filler
);

interface PropsGrafica {
  transacciones: TransaccionATM[];
}

/**
 * Componente que renderiza un Polígono de Frecuencias con Chart.js
 * para mostrar el número de transacciones realizadas por cada tipo
 * (Depósitos, Retiros y Pago de Servicios).
 */
export default function GraficaTransaccionesChart({ transacciones }: PropsGrafica) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  // Conteo de frecuencia (número de transacciones realizadas por cada tipo)
  const totalDepositos = transacciones.filter((tx) => tx.tipo === "DEPOSITO").length;
  const totalRetiros = transacciones.filter((tx) => tx.tipo === "RETIRO").length;
  const totalPagos = transacciones.filter((tx) => tx.tipo === "PAGO_SERVICIO").length;
  const totalTransacciones = totalDepositos + totalRetiros + totalPagos;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Destruir instancia previa de Chart.js antes de actualizar el polígono
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    chartInstanceRef.current = new Chart(ctx, {
      type: "line",
      data: {
        labels: ["Depósitos", "Retiros", "Pago de Servicios"],
        datasets: [
          {
            label: "Frecuencia de Transacciones",
            data: [totalDepositos, totalRetiros, totalPagos],
            borderColor: "#0f172a",
            backgroundColor: "rgba(84, 128, 146, 0.25)",
            pointBackgroundColor: [
              "#10b981", // Verde - Depósitos
              "#f59e0b", // Ámbar - Retiros
              "#4f46e5", // Índigo - Pago de Servicios
            ],
            pointBorderColor: "#0f172a",
            pointBorderWidth: 2,
            pointRadius: 7,
            pointHoverRadius: 9,
            borderWidth: 2.5,
            // Segmentos rectos entre cada punto de frecuencia (polígono de frecuencias)
            tension: 0,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
          title: {
            display: true,
            text: "Polígono de Frecuencias - Transacciones por Tipo",
            color: "#0f172a",
            font: {
              family: "Orbitron, sans-serif",
              size: 10.5,
              weight: "bold",
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              precision: 0,
            },
            title: {
              display: true,
              text: "Frecuencia (N.°)",
              font: {
                family: "Orbitron, sans-serif",
                size: 9,
              },
            },
          },
          x: {
            offset: true,
            ticks: {
              font: {
                family: "Orbitron, sans-serif",
                size: 9,
              },
            },
          },
        },
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [totalDepositos, totalRetiros, totalPagos]);

  return (
    <div className="w-full h-full flex flex-col justify-between">
      {/* Resumen de frecuencias por tipo y total */}
      <div className="flex items-center justify-between gap-1 mb-1.5 flex-wrap">
        <div className="flex items-center gap-1.5 text-[10px] font-orbitron font-bold">
          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
            Depósitos: {totalDepositos}
          </span>
          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
            Retiros: {totalRetiros}
          </span>
          <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-300">
            Servicios: {totalPagos}
          </span>
        </div>

        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 text-[10px] font-orbitron font-bold">
          Total: {totalTransacciones}
        </span>
      </div>

      {/* Lienzo del Polígono de Frecuencias en Chart.js */}
      <div className="relative flex-1 min-h-[150px] w-full">
        <canvas ref={canvasRef} aria-label="Polígono de frecuencias de transacciones por tipo" />
      </div>
    </div>
  );
}
