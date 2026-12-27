import "@testing-library/jest-dom";
import { TextEncoder, TextDecoder } from "util";
import { randomUUID } from "crypto";

Object.defineProperty(window, "TextEncoder", {
  configurable: true,
  value: TextEncoder,
});
Object.defineProperty(window, "TextDecoder", {
  configurable: true,
  value: TextDecoder,
});
if (!window.crypto)
  Object.defineProperty(window, "crypto", {
    configurable: true,
    value: { randomUUID },
  });
// JSDOM does not implement the native dialog APIs. Chromium/Firefox use the
// actual modal behavior in the browser.
if (window.HTMLDialogElement && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
} else if (!window.HTMLDialogElement) {
  Object.defineProperty(window.HTMLElement.prototype, "open", {
    configurable: true,
    get() {
      return this.hasAttribute("open");
    },
  });
  window.HTMLElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  window.HTMLElement.prototype.close = function () {
    this.removeAttribute("open");
  };
}
