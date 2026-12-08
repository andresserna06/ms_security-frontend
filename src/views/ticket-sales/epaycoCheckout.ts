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

function maskKey(key?: string): string {
  const value = String(key ?? "");
  if (!value) return "(vacia)";
  const tail = value.slice(-4);
  return `len=${value.length} ****${tail}`;
}

function getScriptElement(): HTMLScriptElement | null {
  return document.querySelector(`script[src="${EPAYCO_SCRIPT_URL}"]`) as HTMLScriptElement | null;
}

function dbg(event: string, data?: Record<string, unknown>) {
  const payload = { ts: new Date().toISOString(), event, ...(data ?? {}) };
  console.info("[EPAYCO-DBG]", payload);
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
      `La respuesta no trae payment.raw.checkout.key (reference=${String(checkout.invoice ?? "n/a")}).`,
    );
  }

  const scriptStatus = getEpaycoScriptStatus();
  const epayco = window.ePayco;
  const checkoutApi = epayco?.checkout;
  const onTokenReceivedType = typeof (checkoutApi as any)?.onTokenReceived;

  dbg("checkout:before-open-check", {
    origin: window.location.origin,
    typeofWindowEpayco: typeof window.ePayco,
    typeofCheckoutConfigure: typeof checkoutApi?.configure,
    typeofOnTokenReceived: onTokenReceivedType,
    checkoutJsScriptTags: scriptStatus.scriptTagsCount,
    ...scriptStatus,
  });

  if (!epayco || !checkoutApi || typeof checkoutApi.configure !== "function") {
    console.error("[EPAYCO-DBG] (a) script no cargado / window.ePayco.checkout no disponible", {
      origin: window.location.origin,
      scriptUrl: EPAYCO_SCRIPT_URL,
      ...scriptStatus,
    });
    throw new EpaycoOpenError(
      "SCRIPT_NOT_LOADED",
      `No se pudo cargar ePayco checkout.js (window.ePayco.checkout no disponible, origin=${window.location.origin}). Verifica en Network que https://checkout.epayco.co/checkout.js responda 200. Causas comunes: bloqueador de anuncios, CSP del frontend, red/VPN/firewall.`,
    );
  }

  dbg("checkout:before-configure", {
    origin: window.location.origin,
    reference: checkout.invoice ?? null,
    test: String(checkout.test) === "true",
    amount: checkout.amount ?? null,
    currency: checkout.currency ?? null,
    key: maskKey(checkout.key),
  });

  const handler = checkoutApi.configure({
    key: String(checkout.key),
    test: String(checkout.test) === "true",
  });

  dbg("checkout:after-configure", {
    origin: window.location.origin,
    reference: checkout.invoice ?? null,
    hasHandler: Boolean(handler),
    typeofHandlerOpen: typeof handler?.open,
  });

  const payload = {
    name: checkout.name,
    description: checkout.description,
    invoice: checkout.invoice,
    currency: checkout.currency,
    amount: checkout.amount,
    tax_base: checkout.tax_base,
    tax: checkout.tax,
    country: checkout.country,
    lang: checkout.lang,
    external: checkout.external,
    response: checkout.response,
    confirmation: checkout.confirmation,
    extra1: checkout.extra1,
    extra2: checkout.extra2,
    extra3: checkout.extra3,
  };

  dbg("checkout:before-open", {
    origin: window.location.origin,
    reference: checkout.invoice ?? null,
    amount: checkout.amount ?? null,
    currency: checkout.currency ?? null,
    external: checkout.external ?? null,
  });

  try {
    handler.open(payload);
    dbg("checkout:after-open", {
      origin: window.location.origin,
      reference: checkout.invoice ?? null,
    });
  } catch (err: any) {
    console.error("[EPAYCO-DBG] (c) error al abrir checkout", {
      origin: window.location.origin,
      reference: checkout.invoice ?? null,
      message: err?.message ?? String(err),
      key: maskKey(checkout.key),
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
