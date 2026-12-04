// Misiones: configuración sobre los generadores de bloque. pasos [] = todos los pasos del ejercicio generado.
import { GENERADORES } from './ejercicios.js';

const M = (id, bloque, zona, titulo, variante, pasos, circuito, lab, xp, esExamen = false) =>
  ({ id, bloque, zona, titulo, variante, pasos, circuito, lab, xp, esExamen });
const B1 = ['ns', 'np', 'n', 'peso', 'Imax'];

export const MISIONES = [
  M('1.1', 'b1', 1, 'Potencia media', null, ['Pmed'], 'nodo', 'banco', 10),
  M('1.2', 'b1', 1, 'Capacidad de la batería', 'directo', ['Pmed', 'C_Ah'], 'pack', 'banco', 15),
  M('1.3', 'b1', 1, 'Montaje del banco', null, B1, 'celda_sc', 'banco', 20),
  M('1.4', 'b1', 1, 'Energía y capacidad total', null, ['E_J', 'C_T'], 'banco_sc', 'banco', 15),
  M('1.5', 'b1', 1, 'Celdas y corriente máxima', null, B1, 'celda_sc', 'banco', 20),
  M('1.6', 'b1', 1, 'Examen de almacenamiento', null, [], 'banco_sc', 'banco', 40, true),
  M('2.1', 'b2', 2, 'Potencias del convertidor', 'convertidor', ['Pout', 'Pin'], 'convertidor', 'panel', 15),
  M('2.2', 'b2', 2, 'Panel con resistencia', 'resistencia', ['v', 'i'], 'panel_carga', 'panel', 20),
  M('2.3', 'b2', 2, 'Panel con carga de corriente', 'carga_corriente', ['v', 'i'], 'panel_carga', 'panel', 20),
  M('2.4', 'b2', 2, 'Panel con batería', 'bateria', ['v', 'i', 'modo'], 'panel_carga', 'panel', 25),
  M('2.5', 'b2', 2, 'Panel con convertidor', 'convertidor', ['Pout', 'Pin', 'v_fc', 'i_fc', 'i_ft', 'v_ft'], 'convertidor', 'panel', 30),
  M('2.6', 'b2', 2, 'Examen de panel', null, [], 'panel_carga', 'panel', 40, true),
  M('3.1', 'b3', 3, 'Tensiones armónicas', 'cuasicuadrada', ['V1', 'Vk'], 'inversor_red', 'inversor', 15),
  M('3.2', 'b3', 3, 'Corrientes y potencia', 'cuasicuadrada', ['I1', 'Ik', 'P'], 'inversor_red', 'inversor', 20),
  M('3.3', 'b3', 3, 'Factores de potencia', 'cuasicuadrada', ['FP_inv', 'FP_red'], 'inversor_red', 'inversor', 20),
  // 'phi' solo existe en la variante inverso_phi, no en cuadrada.
  M('3.4', 'b3', 3, 'Onda cuadrada completa', 'cuadrada', ['V1', 'Vk', 'I1', 'Ik', 'P', 'FP_inv', 'FP_red'], 'inversor_red', 'inversor', 30),
  M('3.5', 'b3', 3, 'Examen de inversor', null, [], 'inversor_red', 'inversor', 40, true),
];

export const misionPorId = (id) => MISIONES.find((m) => m.id === id);

export function generarReto(id, seed) {
  const m = misionPorId(id);
  if (!m) throw new Error(`Misión desconocida: ${id}`);
  const ej = GENERADORES[m.bloque](seed, m.variante ? { variante: m.variante } : undefined);
  return { ej, pasos: m.pasos.length ? m.pasos : ej.pasos.map((p) => p.id) };
}

// Desbloqueo: en campaña cada misión exige haber puntuado la anterior de su zona; en bloques y suelto todo está abierto.
export function misionAbierta(id, estado, modo = 'campana') {
  if (modo !== 'campana') return true;
  const m = misionPorId(id);
  if (!m) return false;
  const zona = MISIONES.filter((x) => x.zona === m.zona);
  const i = zona.indexOf(m);
  return i === 0 || (estado?.misiones?.[zona[i - 1].id]?.estrellas || 0) > 0;
}
