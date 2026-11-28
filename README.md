# Pokémon Bank ATM - Proyecto de Cátedra (Fase 2)

Aplicación web de Cajero Automático (**Pokémon Bank**) desarrollada con Next.js, TypeScript y Tailwind CSS, cumpliendo todos los requerimientos de la **Fase 2**:

## Datos Iniciales del Usuario (LocalStorage)

- **Nombre:** `Ash Ketchum`
- **PIN:** `1234`
- **Cuenta:** `0987654321`
- **Saldo inicial:** `$500.00`

## Características Implementadas

1. **Inicio de Sesión por PIN y LocalStorage (`src/lib/storage-atm.ts`):**
   - Solicita el ingreso del PIN (`1234`) para acceder al cajero automático.
   - Muestra el nombre del titular (`Ash Ketchum`), número de cuenta (`0987654321`) y saldo disponible (`$500.00`), con opción de seleccionar la transacción a efectuar o **Salir**.
   - Persistencia completa de datos del usuario y registro de todas las transacciones en `LocalStorage` en formato JSON.
2. **Validaciones de Campos (`src/lib/validaciones-atm.ts`):**
   - Uso de **ValidateJS** (`validate.js`) para validar todos los campos de entrada (PIN de 4 dígitos, montos de depósito, montos de retiro, pago de servicios y configuración de cuenta).
3. **Interactividad con el Usuario (`src/lib/validaciones-atm.ts`):**
   - Uso de **SweetAlert** (`sweetalert`) para todos los diálogos interactivos de confirmación, éxito y validación (sin utilizar `alert()` ni `prompt()`).
4. **Comprobante de Transacciones en PDF (`src/lib/comprobante-pdf.ts`):**
   - Uso de **jsPDF** (`jspdf`) para generar y descargar comprobantes en formato PDF después de cada transacción y desde el estado de cuenta.
5. **Gráfico de Transacciones por Tipo (`src/components/GraficaTransaccionesChart.tsx`):**
   - Uso de **Chart.js** (`chart.js`) para visualizar el número de transacciones realizadas por cada tipo (`Depósitos`, `Retiros` y `Pago de Servicios`).

## Ejecución del Proyecto

```bash
pnpm install
pnpm dev
```
