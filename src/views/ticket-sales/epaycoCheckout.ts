export type EpaycoOpenErrorKind = "OPEN_FAILED";

export class EpaycoOpenError extends Error {
  kind: EpaycoOpenErrorKind;

  constructor(kind: EpaycoOpenErrorKind, message: string) {
    super(message);
    this.name = "EpaycoOpenError";
    this.kind = kind;
  }
}

let checkoutOpenInFlight = false;
let lastOpenAt = 0;

function isMsecureCheckoutUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "msecure.epayco.co") return /^\/v1\/transaction\/payment\.html$/i.test(url.pathname);
    // Fallback: permitir solo checkout ePayco por https si el backend cambia de subdominio.
    return host.endsWith(".epayco.co") && url.pathname.toLowerCase().includes("/payment");
  } catch {
    return false;
  }
}

export function openEpaycoCheckoutUrl(checkoutUrl?: string | null, reference?: string): void {
  const url = String(checkoutUrl ?? "").trim();
  if (!url) {
    throw new EpaycoOpenError("OPEN_FAILED", "La respuesta no trae la URL del checkout de ePayco (payment.checkoutUrl).");
  }
  if (!isMsecureCheckoutUrl(url)) {
    throw new EpaycoOpenError("OPEN_FAILED", "La URL de checkout recibida no es válida para ePayco.");
  }

  const now = Date.now();
  if (checkoutOpenInFlight || now - lastOpenAt < 1500) {
    console.warn("[epayco] open ignored: checkout already opened/in flight", { reference: reference ?? null, checkoutUrl: url });
    return;
  }

  checkoutOpenInFlight = true;
  try {
    console.info("[epayco] opening checkout url", { reference: reference ?? null, checkoutUrl: url });
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) {
      throw new EpaycoOpenError(
        "OPEN_FAILED",
        "El navegador bloqueó la ventana de ePayco. Habilita las ventanas emergentes y usa 'Reintentar abrir pago'.",
      );
    }
    lastOpenAt = Date.now();
    console.info("[epayco] checkout window opened", { reference: reference ?? null, checkoutUrl: url });
  } catch (err: any) {
    if (err instanceof EpaycoOpenError) throw err;
    console.error("[epayco] checkout open threw", { reference: reference ?? null, message: err?.message ?? String(err) });
    throw new EpaycoOpenError("OPEN_FAILED", err?.message || "No se pudo abrir el checkout de ePayco. Puedes reintentar abrir el pago.");
  } finally {
    checkoutOpenInFlight = false;
  }
}

export function isEpaycoGateway(gateway?: string | null): boolean {
  return String(gateway ?? "").toUpperCase() === "EPAYCO";
}
