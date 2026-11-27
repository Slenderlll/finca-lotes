import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { olvidarTipoCambio } from '../hooks/useTipoCambio.js';

// jsdom no implementa los métodos de <dialog>; basta con abrirlo y cerrarlo
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  olvidarTipoCambio();
  vi.restoreAllMocks();
});
