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

function logCheckoutDebug(stage: string, checkout: EpaycoCheckoutConfig, extra?: Record<string, unknown>) {
  const safe = {
    stage,
    origin: window.location.origin,
    gateway: "EPAYCO",
    reference: checkout.invoice ?? null,
    key: maskKey(checkout.key),
    test: checkout.test,
    amount: checkout.amount,
    currency: checkout.currency,
    ...extra,
  };
  console.info("[ePayco checkout]", safe);
}

export function getEpaycoScriptStatus(): {
  scriptTagPresent: boolean;
  checkoutAvailable: boolean;
  windowEpaycoExists: boolean;
  windowEpaycoCheckoutExists: boolean;
} {
  const scriptTag = getScriptElement();
  const epayco = window.ePayco;
  const checkoutApi = epayco?.checkout;
  return {
    scriptTagPresent: Boolean(scriptTag),
    checkoutAvailable: Boolean(checkoutApi && typeof checkoutApi.configure === "function"),
    windowEpaycoExists: Boolean(epayco),
    windowEpaycoCheckoutExists: Boolean(checkoutApi),
  };
}

function installCreateTransactionMonitor(): () => { rejected: boolean; detail: string | null } {
  let rejected = false;
  let detail: string | null = null;

  const markRejected = (source: string, status: number, url: string) => {
    rejected = true;
    detail = `${source} ${status} ${url}`;
    const message =
      "ePayco rechazo la creacion de la transaccion (HTTP 403 en secure.epayco.co/create/transaction). El script checkout.js cargo, pero ePayco rechazo la solicitud. Revisa en Network la respuesta de ePayco, confirma key publica de sandbox con test=true y revisa payload/URLs (response/confirmation) sin cambiarlas por tu cuenta.";
    console.error("[ePayco checkout] (b) create/transaction rechazada", {
      source,
      status,
      url,
      origin: window.location.origin,
      hint: "Revisar respuesta en Network de secure.epayco.co/create/transaction; validar key publica sandbox + test=true + payload/URLs.",
    });
    sessionStorage.setItem("epaycoCheckoutError", message);
    window.dispatchEvent(new CustomEvent("epayco:create-transaction-rejected", { detail: { status, url } }));
  };

  const isTarget = (url: string) => url.includes("secure.epayco.co/create/transaction");

  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const response = await originalFetch(input, init);
    if (isTarget(url) && response.status === 403) {
      markRejected("fetch", response.status, url);
    }
    return response;
  };

  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method: string, url: string | URL, ...rest: any[]) {
    (this as any).__epaycoUrl = String(url);
    return originalOpen.apply(this, [method, url, ...(rest as [boolean, string?, string?])]);
  };
  XMLHttpRequest.prototype.send = function (...args: any[]) {
    this.addEventListener("loadend", () => {
      const url = String((this as any).__epaycoUrl ?? "");
      if (isTarget(url) && this.status === 403) {
        markRejected("xhr", this.status, url);
      }
    });
    return originalSend.apply(this, args as [Document | XMLHttpRequestBodyInit | null | undefined]);
  };

  return () => {
    window.fetch = originalFetch;
    XMLHttpRequest.prototype.open = originalOpen;
    XMLHttpRequest.prototype.send = originalSend;
    return { rejected, detail };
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
  if (!epayco || !checkoutApi || typeof checkoutApi.configure !== "function") {
    console.error("[ePayco checkout] (a) script no cargado / window.ePayco.checkout no disponible", {
      origin: window.location.origin,
      scriptUrl: EPAYCO_SCRIPT_URL,
      ...scriptStatus,
      hint:
        "Verifica en Network que https://checkout.epayco.co/checkout.js responda 200. Causas comunes: bloqueador de anuncios, CSP del frontend, red/VPN/firewall.",
    });
    throw new EpaycoOpenError(
      "SCRIPT_NOT_LOADED",
      `No se pudo cargar ePayco checkout.js (window.ePayco.checkout no disponible, origin=${window.location.origin}). Verifica en Network que https://checkout.epayco.co/checkout.js responda 200. Causas comunes: bloqueador de anuncios, CSP del frontend, red/VPN/firewall.`,
    );
  }

  logCheckoutDebug("before-configure", checkout);

  const handler = checkoutApi.configure({
    key: String(checkout.key),
    test: String(checkout.test) === "true",
  });

  console.info("[ePayco checkout] script cargado y handler configurado", {
    origin: window.location.origin,
    reference: checkout.invoice ?? null,
    key: maskKey(checkout.key),
    test: String(checkout.test) === "true",
  });

  const restoreMonitor = installCreateTransactionMonitor();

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

  logCheckoutDebug("before-open", checkout, {
    invoice: payload.invoice,
    amount: payload.amount,
    currency: payload.currency,
  });

  try {
    handler.open(payload);
  } catch (err: any) {
    restoreMonitor();
    console.error("[ePayco checkout] (c) error al abrir checkout", {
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

  window.setTimeout(() => {
    restoreMonitor();
  }, 15000);
}

export function isEpaycoGateway(gateway?: string | null): boolean {
  return String(gateway ?? "").toUpperCase() === "EPAYCO";
}

export function isFakeGateway(gateway?: string | null): boolean {
  return String(gateway ?? "").toUpperCase() === "FAKE";
}
