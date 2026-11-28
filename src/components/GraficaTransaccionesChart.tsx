"use client";

import { useEffect, useRef, useState } from "react";
import {
  Chart,
  BarController,
  DoughnutController,
  BarElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Title,
} from "chart.js";
import type { TransaccionATM } from "@/lib/atm-service";

// Registro de los controladores y elementos necesarios de Chart.js
Chart.register(
  BarController,
  DoughnutController,
  BarElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Title
);

interface PropsGrafica {
  transacciones: TransaccionATM[];
}

/**
 * Componente que renderiza un gráfico interactivo con Chart.js
 * para mostrar el número de transacciones realizadas por cada tipo
 * (Depósitos, Retiros y Pagos de Servicios).
 */
export default function GraficaTransaccionesChart({ transacciones }: PropsGrafica) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);
  const [tipoGrafico, setTipoGrafico] = useState<"bar" | "doughnut">("bar");

  // Conteo del número de transacciones realizadas según cada categoría
  const totalDepositos = transacciones.filter((tx) => tx.tipo === "DEPOSITO").length;
  const totalRetiros = transacciones.filter((tx) => tx.tipo === "RETIRO").length;
  const totalPagos = transacciones.filter((tx) => tx.tipo === "PAGO_SERVICIO").length;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Destruir instancia previa de Chart.js antes de volver a dibujar
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    chartInstanceRef.current = new Chart(ctx, {
      type: tipoGrafico,
      data: {
        labels: ["Depósitos", "Retiros", "Pago de Servicios"],
        datasets: [
          {
            label: "N.° de Transacciones",
            data: [totalDepositos, totalRetiros, totalPagos],
            backgroundColor: [
              "rgba(16, 185, 129, 0.82)", // Verde para depósitos
              "rgba(245, 158, 11, 0.82)", // Ámbar para retiros
              "rgba(79, 70, 229, 0.82)",  // Índigo para pago de servicios
            ],
            borderColor: [
              "rgb(5, 150, 105)",
              "rgb(217, 119, 6)",
              "rgb(67, 56, 202)",
            ],
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: tipoGrafico === "doughnut",
            position: "bottom",
            labels: {
              font: {
                family: "Orbitron, sans-serif",
                size: 10,
              },
            },
          },
          title: {
            display: true,
            text: "Número de transacciones por tipo (Chart.js)",
            color: "#0f172a",
            font: {
              family: "Orbitron, sans-serif",
              size: 11,
              weight: "bold",
            },
          },
        },
        scales:
          tipoGrafico === "bar"
            ? {
                y: {
                  beginAtZero: true,
                  ticks: {
                    stepSize: 1,
                    precision: 0,
                  },
                },
              }
            : undefined,
      },
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [totalDepositos, totalRetiros, totalPagos, tipoGrafico]);

  return (
    <div className="w-full h-full flex flex-col justify-between">
      {/* Encabezado con resumen por tipo y selector de visualización */}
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

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTipoGrafico("bar")}
            className={`px-2 py-0.5 rounded text-[9px] font-orbitron font-bold cursor-pointer border transition-colors ${
              tipoGrafico === "bar"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
            }`}
          >
            Barras
          </button>
          <button
            type="button"
            onClick={() => setTipoGrafico("doughnut")}
            className={`px-2 py-0.5 rounded text-[9px] font-orbitron font-bold cursor-pointer border transition-colors ${
              tipoGrafico === "doughnut"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200"
            }`}
          >
            Dona
          </button>
        </div>
      </div>

      {/* Lienzo de Chart.js */}
      <div className="relative flex-1 min-h-[150px] w-full">
        <canvas ref={canvasRef} aria-label="Gráfico de número de transacciones por tipo" />
      </div>
    </div>
  );
}
