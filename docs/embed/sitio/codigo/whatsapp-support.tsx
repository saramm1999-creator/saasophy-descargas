import { useLocation } from "wouter";
import { usePublicFooterVisible } from "@/hooks/use-public-footer-visible";

/** Public visitors reach SaaSophy's office by WhatsApp (Clara's number, not Sara's). Students in the campus keep email. */
export const SUPPORT_EMAIL = "sara@saasophy.online";
export const CONTACT_PATH = "/contacto";
export const WHATSAPP_NUMBER = "13073136499";

export function supportEmailUrl(pathname: string) {
  const productId = /^\/productos\/([a-z0-9-]+)\/?$/i.exec(pathname)?.[1];
  const subject = pathname.startsWith("/soluciones-a-medida") || pathname.startsWith("/automatizaciones")
    ? "Quiero automatizar un proceso"
    : productId ? `Duda sobre ${productId}`
      : pathname === "/programa" || pathname.startsWith("/inscripcion") ? "Duda sobre Automatiza y Vende"
        : pathname.startsWith("/compra/") ? "Ayuda con mi compra"
          : pathname === "/app" || pathname.startsWith("/app/") ? "Ayuda con mi curso o mi cuenta"
            : "Consulta para Saasophy";
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

const esCurso = (pathname: string) => pathname === "/programa" || pathname.startsWith("/programa/") || pathname.startsWith("/inscripcion") || pathname.startsWith("/curso");

/** WhatsApp link with a first message that depends on the page the visitor comes from. */
export function whatsappPublicUrl(pathname: string) {
  const texto = esCurso(pathname) ? "Hola, quiero información del curso Automatiza y Vende" : "Hola, vengo de la web de SaaSophy";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(texto)}`;
}

/** Kept for existing imports (footer, legal pages): they still open an email to Sara. */
export const WHATSAPP_SUPPORT_URL = supportEmailUrl("/");
export const whatsappSupportUrl = supportEmailUrl;

const ICONO_WHATSAPP = "M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.43 9.44-9.43 2.52 0 4.89.98 6.67 2.77a9.37 9.37 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.44 9.43m8.03-17.46A11.27 11.27 0 0 0 12.05.72C5.8.72.7 5.8.7 12.07c0 2 .52 3.95 1.52 5.67L.6 23.28l5.67-1.49a11.3 11.3 0 0 0 5.78 1.47h.01c6.25 0 11.34-5.09 11.34-11.35 0-3.03-1.18-5.88-3.32-8.02";

export function WhatsAppSupport() {
  const [location] = useLocation();
  const footerVisible = usePublicFooterVisible(location);
  const inProgramWorkspace = location.startsWith("/app/programa/");
  const inSeoWorkbench = location.startsWith("/app/machines/seo-geo-machine");
  // The course has its own published help. Do not cover its mobile actions.
  if (/^\/admin(?:\/|$)/.test(location) || /^\/app\/mensajes\/?$/.test(location) || location === "/inscripcion" || location === "/app/programas"
    || /^\/app\/cursos(?:\/|$)/.test(location) || location === CONTACT_PATH) return null;
  const inCampus = location === "/app" || location.startsWith("/app/");
  const base = `fixed right-4 z-50 min-h-12 items-center justify-center gap-2 rounded-full border-2 border-white px-4 font-bold shadow-[0_6px_20px_rgba(0,0,0,0.24)] transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-4 md:bottom-24 md:right-6 ${footerVisible ? "hidden" : inSeoWorkbench ? "hidden md:inline-flex" : "inline-flex"} ${inProgramWorkspace ? "bottom-[168px]" : "bottom-[92px]"}`;
  if (inCampus) {
    // Students write directly from their email.
    return <a href={supportEmailUrl(location)} aria-label={`Escribir a ${SUPPORT_EMAIL}`} title={SUPPORT_EMAIL}
      className={`public-email-support ${base} bg-primary text-primary-foreground focus-visible:ring-primary/35`}>
      <span aria-hidden="true" className="text-xl leading-none">✉️</span>
      <span className={inSeoWorkbench ? "hidden" : "hidden sm:inline"}>Escríbenos</span>
    </a>;
  }
  return <a href={whatsappPublicUrl(location)} target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp" title="WhatsApp"
    className={`public-whatsapp-support ${base} bg-[#25D366] text-white focus-visible:ring-[#25D366]/40`}
    style={{ backgroundColor: "#25D366", color: "#fff" }}>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d={ICONO_WHATSAPP} /></svg>
    <span className="hidden sm:inline">WhatsApp</span>
  </a>;
}
