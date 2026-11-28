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

// Registro de los controladores y elementos de Chart.js para el gráfico de Ojiva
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
 * Componente que renderiza un Diagrama de Ojiva (frecuencia acumulada y por tipo)
 * utilizando Chart.js para mostrar las transacciones realizadas por cada tipo
 * (Depósitos, Retiros y Pagos de Servicios).
 */
export default function GraficaTransaccionesChart({ transacciones }: PropsGrafica) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  // Conteo del número de transacciones realizadas según cada tipo
  const totalDepositos = transacciones.filter((tx) => tx.tipo === "DEPOSITO").length;
  const totalRetiros = transacciones.filter((tx) => tx.tipo === "RETIRO").length;
  const totalPagos = transacciones.filter((tx) => tx.tipo === "PAGO_SERVICIO").length;

  // Frecuencia acumulada para el diagrama de Ojiva (parte desde 0 y acumula cada clase/tipo)
  const acumDepositos = totalDepositos;
  const acumRetiros = acumDepositos + totalRetiros;
  const acumPagos = acumRetiros + totalPagos;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Destruir instancia previa de Chart.js antes de actualizar
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    chartInstanceRef.current = new Chart(ctx, {
      type: "line",
      data: {
        labels: ["Inicio", "Depósitos", "Retiros", "Pago de Servicios"],
        datasets: [
          {
            label: "Ojiva (Frecuencia Acumulada)",
            data: [0, acumDepositos, acumRetiros, acumPagos],
            borderColor: "#d33f3f",
            backgroundColor: "rgba(211, 63, 63, 0.16)",
            pointBackgroundColor: ["#64748b", "#10b981", "#f59e0b", "#4f46e5"],
            pointBorderColor: "#0f172a",
            pointBorderWidth: 2,
            pointRadius: 6,
            pointHoverRadius: 8,
            borderWidth: 3,
            tension: 0.25,
            fill: true,
          },
          {
            label: "Frecuencia por Tipo",
            data: [0, totalDepositos, totalRetiros, totalPagos],
            borderColor: "#2f677d",
            backgroundColor: "rgba(47, 103, 125, 0.1)",
            pointBackgroundColor: "#2f677d",
            pointBorderColor: "#0f172a",
            pointBorderWidth: 1.5,
            pointRadius: 4.5,
            borderDash: [5, 4],
            borderWidth: 2,
            tension: 0.15,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: {
              boxWidth: 12,
              font: {
                family: "Orbitron, sans-serif",
                size: 9,
              },
            },
          },
          title: {
            display: true,
            text: "Diagrama de Ojiva - Transacciones por Tipo",
            color: "#0f172a",
            font: {
              family: "Orbitron, sans-serif",
              size: 11,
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
              text: "N.° Acumulado",
              font: {
                family: "Orbitron, sans-serif",
                size: 9,
              },
            },
          },
          x: {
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
  }, [totalDepositos, totalRetiros, totalPagos, acumDepositos, acumRetiros, acumPagos]);

  return (
    <div className="w-full h-full flex flex-col justify-between">
      {/* Resumen de frecuencias por tipo y total acumulado */}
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

        <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-orbitron font-bold">
          Total Acumulado: {acumPagos}
        </span>
      </div>

      {/* Lienzo del diagrama de Ojiva en Chart.js */}
      <div className="relative flex-1 min-h-[150px] w-full">
        <canvas ref={canvasRef} aria-label="Diagrama de ojiva de transacciones por tipo" />
      </div>
    </div>
  );
}
