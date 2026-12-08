import { EpaycoCheckoutConfig } from "../../models/Ticket";

declare global {
  interface Window {
    ePayco?: {
      checkout: {
        configure: (options: { key: string; test: string | boolean }) => {
          open: (data: Record<string, unknown>) => void;
          close?: () => void;
        };
      };
    };
  }
}

export const EPAYCO_SCRIPT_URL = "https://checkout.epayco.co/checkout.js";

export type EpaycoOpenErrorKind = "SCRIPT_NOT_LOADED" | "OPEN_FAILED";

export class EpaycoOpenError extends Error {
  kind: EpaycoOpenErrorKind;

  constructor(kind: EpaycoOpenErrorKind, message: string) {
    super(message);
    this.name = "EpaycoOpenError";
    this.kind = kind;
  }
}

let epaycoScriptPromise: Promise<void> | null = null;

function getCheckoutApi() {
  const checkout = window.ePayco?.checkout;
  if (checkout && typeof checkout.configure === "function") return checkout;
  return null;
}

export function isEpaycoScriptReady(): boolean {
  return Boolean(getCheckoutApi());
}

export function loadEpaycoScript(): Promise<void> {
  if (getCheckoutApi()) return Promise.resolve();
  if (epaycoScriptPromise) return epaycoScriptPromise;

  epaycoScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(
      `script[src="${EPAYCO_SCRIPT_URL}"]`,
    ) as HTMLScriptElement | null;

    if (existing) {
      existing.addEventListener(
        "load",
        () => {
          if (getCheckoutApi()) resolve();
          else {
            epaycoScriptPromise = null;
            reject(
              new EpaycoOpenError(
                "SCRIPT_NOT_LOADED",
                "El script de ePayco cargó pero window.ePayco.checkout no está disponible. Reintenta y revisa bloqueadores/CSP.",
              ),
            );
          }
        },
        { once: true },
      );
      existing.addEventListener(
        "error",
        () => {
          epaycoScriptPromise = null;
          reject(
            new EpaycoOpenError(
              "SCRIPT_NOT_LOADED",
              "No se pudo cargar el checkout de ePayco. Verifica tu conexión y que no haya un bloqueador de anuncios o una política CSP impidiendo https://checkout.epayco.co/checkout.js.",
            ),
          );
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = EPAYCO_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (getCheckoutApi()) {
        resolve();
      } else {
        epaycoScriptPromise = null;
        reject(
          new EpaycoOpenError(
            "SCRIPT_NOT_LOADED",
            "El script de ePayco cargó pero window.ePayco.checkout no está disponible. Reintenta y revisa bloqueadores/CSP.",
          ),
        );
      }
    };
    script.onerror = () => {
      epaycoScriptPromise = null;
      reject(
        new EpaycoOpenError(
          "SCRIPT_NOT_LOADED",
          "No se pudo cargar el checkout de ePayco. Verifica tu conexión y que no haya un bloqueador de anuncios o una política CSP impidiendo https://checkout.epayco.co/checkout.js.",
        ),
      );
    };
    document.body.appendChild(script);
  });

  return epaycoScriptPromise;
}

export async function openEpaycoCheckout(
  checkout: EpaycoCheckoutConfig,
  reference?: string,
): Promise<void> {
  if (!checkout || typeof checkout !== "object") {
    throw new EpaycoOpenError("OPEN_FAILED", "La respuesta no trae payment.raw.checkout.");
  }
  if (!checkout.key) {
    throw new EpaycoOpenError("OPEN_FAILED", "La configuración de ePayco no trae la llave (key).");
  }

  await loadEpaycoScript();

  const checkoutApi = getCheckoutApi();
  if (!checkoutApi) {
    epaycoScriptPromise = null;
    throw new EpaycoOpenError(
      "SCRIPT_NOT_LOADED",
      "ePayco no está disponible en esta página. Reintenta y revisa bloqueadores de anuncios o CSP.",
    );
  }

  try {
    const handler = checkoutApi.configure({
      key: String(checkout.key),
      test: String(checkout.test) === "true",
    });
    console.info("[epayco] opening checkout", {
      keyPresent: String(checkout.key ?? "").trim().length > 0,
      amount: checkout.amount ?? null,
      amountIsNumber: typeof checkout.amount === "number" && Number.isFinite(checkout.amount),
      invoice: checkout.invoice ?? null,
      reference: reference ?? null,
      invoiceMatchesReference:
        reference !== undefined ? String(checkout.invoice ?? "") === String(reference) : null,
      response: checkout.response ?? null,
      confirmation: checkout.confirmation ?? null,
      test: checkout.test ?? null,
    });
    handler.open(checkout as unknown as Record<string, unknown>);
  } catch (err: any) {
    throw new EpaycoOpenError(
      "OPEN_FAILED",
      err?.message || "No se pudo abrir el checkout de ePayco. Puedes reintentar abrir el pago.",
    );
  }
}

export function isEpaycoGateway(gateway?: string | null): boolean {
  return String(gateway ?? "").toUpperCase() === "EPAYCO";
}
