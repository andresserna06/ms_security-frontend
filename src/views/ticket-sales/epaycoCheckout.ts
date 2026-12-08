import { EpaycoCheckoutConfig } from "../../models/Ticket";

declare global {
  interface Window {
    ePayco?: {
      checkout: {
        configure: (options: { key?: string; test?: string | boolean }) => {
          open: (data: Record<string, unknown>) => void;
          close: () => void;
        };
      };
    };
  }
}

export const EPAYCO_SCRIPT_URL = "https://checkout.epayco.co/checkout.js";

export type EpaycoOpenErrorKind = "SCRIPT_NOT_LOADED" | "CHECKOUT_REJECTED" | "OTHER";

export class EpaycoOpenError extends Error {
  kind: EpaycoOpenErrorKind;
  detail?: string;

  constructor(kind: EpaycoOpenErrorKind, message: string, detail?: string) {
    super(message);
    this.name = "EpaycoOpenError";
    this.kind = kind;
    this.detail = detail;
  }
}

function getScriptElement(): HTMLScriptElement | null {
  return document.querySelector(`script[src="${EPAYCO_SCRIPT_URL}"]`) as HTMLScriptElement | null;
}

export function getEpaycoScriptStatus(): {
  scriptTagPresent: boolean;
  checkoutAvailable: boolean;
  windowEpaycoExists: boolean;
  windowEpaycoCheckoutExists: boolean;
  scriptTagsCount: number;
} {
  const epayco = window.ePayco;
  const checkoutApi = epayco?.checkout;
  const scriptTagsCount = document.querySelectorAll(`script[src*="checkout.epayco.co/checkout.js"]`).length;
  return {
    scriptTagPresent: Boolean(getScriptElement()),
    checkoutAvailable: Boolean(checkoutApi && typeof checkoutApi.configure === "function"),
    windowEpaycoExists: Boolean(epayco),
    windowEpaycoCheckoutExists: Boolean(checkoutApi),
    scriptTagsCount,
  };
}

export function openEpaycoCheckout(checkout: EpaycoCheckoutConfig): void {
  sessionStorage.removeItem("epaycoCheckoutError");

  if (!checkout || typeof checkout !== "object") {
    throw new EpaycoOpenError("OTHER", "La respuesta no trae payment.raw.checkout.");
  }
  if (!checkout.key) {
    throw new EpaycoOpenError(
      "OTHER",
      `La respuesta no trae payment.raw.checkout.key (reference=${checkout.invoice ?? "n/a"}).`,
    );
  }

  const scriptStatus = getEpaycoScriptStatus();
  const epayco = window.ePayco;
  const checkoutApi = epayco?.checkout;

  if (!epayco || !checkoutApi || typeof checkoutApi.configure !== "function") {
    console.error("[epayco] checkout.js not available", {
      origin: window.location.origin,
      scriptUrl: EPAYCO_SCRIPT_URL,
      scriptTagPresent: scriptStatus.scriptTagPresent,
      scriptTagsCount: scriptStatus.scriptTagsCount,
    });
    throw new EpaycoOpenError(
      "SCRIPT_NOT_LOADED",
      `No se pudo cargar ePayco checkout.js (window.ePayco.checkout no disponible, origin=${window.location.origin}). Verifica en Network que https://checkout.epayco.co/checkout.js responda 200. Causas comunes: bloqueador de anuncios, CSP del frontend, red/VPN/firewall.`,
    );
  }

  const handler = checkoutApi.configure({
    key: String(checkout.key),
    test: String(checkout.test) === "true",
  });

  const checkoutPayload = checkout as unknown as Record<string, unknown>;

  try {
    handler.open(checkoutPayload);
  } catch (err: any) {
    console.error("[epayco] checkout.open failed", {
      reference: checkout.invoice ?? null,
      message: err?.message ?? String(err),
    });
    throw new EpaycoOpenError(
      "OTHER",
      err?.message || "No se pudo abrir el checkout de ePayco (error distinto a carga de script).",
      err?.message,
    );
  }
}

export function isEpaycoGateway(gateway?: string | null): boolean {
  return String(gateway ?? "").toUpperCase() === "EPAYCO";
}

export function isFakeGateway(gateway?: string | null): boolean {
  return String(gateway ?? "").toUpperCase() === "FAKE";
}
