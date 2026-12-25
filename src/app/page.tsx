"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import { FEATURES } from "@/lib/features";
import ProximamenteBadge from "@/components/ProximamenteBadge";
import RegistroForm from "@/components/RegistroForm";
import SubscriptionCheckoutModal from "@/components/SubscriptionCheckoutModal";
import { LEGAL } from "@/lib/legal";

const convos = [
  {
    n: "Linki Secretary",
    m: [
      { type: "in", text: "Me escribieron preguntando si tengo hora para manicura mañana en la tarde. ¿Qué le respondo?" },
      { type: "out", text: 'Mañana martes tienes libre 15:30 y 18:30 con Valentina. Te sugiero: "¡Hola! Sí, tengo 15:30 o 18:30. La manicura rusa cuesta $18.000. Reserva aquí en 3 simples pasos: agendalink.cl/valentina"' },
      { type: "in", text: "Perfecto, cópialo." },
    ],
  },
  {
    n: "Linki Marketing",
    m: [
      { type: "out", text: "📊 Detecté 23 clientes que no vienen hace más de 60 días." },
      { type: "out", text: 'Te propongo enviarles: "¡Te echamos de menos! 15% en tu próxima visita esta semana" 💙' },
      { type: "in", text: "Dale, genera los enlaces" },
      { type: "out", text: "Campañas listas en tu panel con enlaces a WhatsApp para enviar en 1 clic. 🚀" },
    ],
  },
  {
    n: "Linki Business",
    m: [
      { type: "in", text: "¿Cómo me fue este mes?" },
      { type: "out", text: "Registraste más ventas que el mes pasado y tu servicio estrella fue Color completo. 📈" },
      { type: "out", text: "Ojo: los martes en la mañana tienes 40% de horas libres. Una promo ese bloque podría llenarlo." },
      { type: "in", text: "Buena idea, armemos la promo" },
    ],
  },
];

const faqs = [
  {
    q: "¿Mis clientes necesitan descargar una app o crear cuenta?",
    a: "No. Entran a tu link desde redes sociales, WhatsApp o un QR, eligen servicio, día y hora, y envían su solicitud en menos de un minuto. Sin registro ni descargas.",
  },
  {
    q: "¿Necesito saber de tecnología para configurarlo?",
    a: "No. El panel te guía en 5 pasos: personalizar tu landing, cargar servicios, vincular WhatsApp, instalar la app en tu celular y compartir tu link. Se hace en una tarde.",
  },
  {
    q: "¿Qué pasa si ya uso otro sistema de agendamiento? ¿Hacen la migración?",
    a: "Sí. Nuestro equipo realiza la migración completa desde tu sistema actual (servicios, precios, profesionales, horarios y base de clientes) en menos de 24 horas, para que hagas el cambio sin perder información ni detener tus reservas. Solo escríbenos por WhatsApp al +56 9 8596 7325 o a hola@agendalink.cl.",
  },
  {
    q: "¿Cómo funcionan los recordatorios por WhatsApp?",
    a: "Desde tu panel de administración, envías un recordatorio personalizado a cada cliente por WhatsApp con un solo clic. Es 100% gratuito, sin límites ni costos adicionales por mensaje.",
  },
  {
    q: "¿Qué hacen los asistentes Linki IA y dónde atienden?",
    a: "Operan directamente dentro de tu panel de administración: Linki Secretary responde consultas sobre tus precios y servicios para ayudarte a atender y guiar a tus clientes a reservar, Linki Marketing analiza clientes inactivos para generar mensajes y enlaces de reactivación por WhatsApp en 1 clic, y Linki Business analiza tus ventas y métricas para darte consejos comerciales estratégicos.",
  },
  {
    q: "¿Puedo cobrar al momento de la reserva?",
    a: "Pagos online con Mercado Pago (tarjetas de débito con Redcompra/Webpay, crédito y saldo Mercado Pago) o pago directo en el local.",
  },
  {
    q: "¿Puedo cambiar de plan o cancelar?",
    a: "Sí. Puedes subir o bajar de plan a medida que tu equipo crece, y cancelar cuando quieras sin permanencia. Con el plan anual obtienes 2 meses gratis ($99.900 al año IVA incluido para el plan Individual).",
  },
  {
    q: "¿Cómo puedo contactar a soporte o resolver dudas?",
    a: "Escríbenos directamente a hola@agendalink.cl o a nuestro WhatsApp +56 9 8596 7325. Respondemos todas tus dudas comerciales y técnicas de inmediato.",
  },
];

export default function HomePage() {
  const [scrolled, setScrolled] = useState(false);
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">("monthly");
  const [activeAgent, setActiveAgent] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [finalSlug, setFinalSlug] = useState("");

  // Modales
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [registerModalPlan, setRegisterModalPlan] = useState<string | undefined>(undefined);
  const [registerModalSlug, setRegisterModalSlug] = useState<string | undefined>(undefined);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<"INDIVIDUAL" | "EQUIPO" | "NEGOCIO">("INDIVIDUAL");

  // Prevent accidental dismissal when dragging/selecting text inside modals
  const registerBackdropMouseDown = useRef(false);

  // Focus reference for accessibility
  const triggerRef = useRef<HTMLElement | null>(null);


  // Scroll listener
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Intersection Observer for .rv elements
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!containerRef.current) return;
    const elements = containerRef.current.querySelectorAll(`.${styles.rv}`);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add(styles.rvIn);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    elements.forEach((el, i) => {
      (el as HTMLElement).style.transitionDelay = `${(i % 4) * 70}ms`;
      io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  // Auto cycle agent chat
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveAgent((prev) => (prev + 1) % convos.length);
    }, 7000);
    return () => clearTimeout(timer);
  }, [activeAgent]);

  // Escape key handler for accessible modal closing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (registerModalOpen) {
          setRegisterModalOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [registerModalOpen]);

  // Open register modal with optional prefill
  const openRegister = (plan?: string, initialSlug?: string) => {
    setRegisterModalPlan(plan);
    setRegisterModalSlug(initialSlug);
    setRegisterModalOpen(true);
  };

  const openCheckout = (plan: "INDIVIDUAL" | "EQUIPO" | "NEGOCIO") => {
    setCheckoutPlan(plan);
    setCheckoutModalOpen(true);
  };

  const closeCheckoutModal = () => {
    setCheckoutModalOpen(false);
    triggerRef.current?.focus();
  };

  const closeRegisterModal = () => {
    setRegisterModalOpen(false);
    triggerRef.current?.focus();
  };


  return (
    <div className={styles.landingPage} ref={containerRef}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            name: "AgendaLink",
            applicationCategory: "BusinessApplication",
            operatingSystem: "All",
            offers: {
              "@type": "AggregateOffer",
              priceCurrency: "CLP",
              lowPrice: "9990",
              highPrice: "48990",
              offerCount: "3",
            },
            description:
              "Plataforma de reservas, gestión de citas y asistentes IA para negocios y profesionales independientes en Chile.",
            url: "https://agendalink.cl",
          }),
        }}
      />
      {/* ===== NAV ===== */}
      <nav className={`${styles.nav} ${scrolled ? styles.navScrolled : ""}`}>
        <div className={styles.wrap}>
          <Link href="/" className={styles.logoLink}>
            <img src="/logo-horizontal-blanco.png" alt="AgendaLink" className={styles.logoImg} />
          </Link>
          <div className={styles.navLinks}>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#funcionalidades">Funcionalidades</a>
            <a href="#linki">Linki IA</a>
            <a href="#precios">Precios</a>
            <a href="#faq">Preguntas</a>
          </div>
          <div className={styles.navCta}>
            <Link
              href="/login"
              className={styles.loginBtn}
              aria-label="Iniciar sesión"
            >
              <span className={styles.loginTextDesktop}>Iniciar sesión</span>
              <span className={styles.loginTextMobile}>Entrar</span>
            </Link>
            <button
              className={`${styles.btn} ${styles.btnPrimary}`}
              onClick={(e) => {
                triggerRef.current = e.currentTarget;
                openRegister();
              }}
            >
              Crear mi link gratis
            </button>
          </div>
        </div>
      </nav>

      {/* ===== HERO ===== */}
      <header className={styles.hero}>
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div className={styles.rv}>
            <div className={styles.pill}>
              <span>NUEVO</span> Tu agenda online en un solo link
            </div>
            <h1 className={styles.heroH1}>
              Tu negocio agenda&nbsp;solo.
              <br />
              <span className={styles.gradText}>Tú solo atiendes.</span>
            </h1>
            <p className={styles.lead}>
              Tus clientes eligen servicio, día y hora y te envían su solicitud de reserva. Tú la ves en tu panel. Todo desde un solo link que usan en menos de un minuto, sin descargar nada.
            </p>
            <div className={styles.heroCtas}>
              <button
                className={`${styles.btn} ${styles.btnPrimary}`}
                onClick={(e) => {
                  triggerRef.current = e.currentTarget;
                  openRegister();
                }}
              >
                Crear mi link ahora
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 5l7 7-7 7" />
                </svg>
              </button>
              <a href="#como-funciona" className={`${styles.btn} ${styles.btnGhost}`}>
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Ver cómo funciona
              </a>
            </div>
            <div className={styles.heroProof}>
              <div>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12l5 5L20 7" />
                </svg>
                Listo en 5 pasos
              </div>
              <div>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12l5 5L20 7" />
                </svg>
                Migración en &lt; 24 h
              </div>
              <div>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12l5 5L20 7" />
                </svg>
                Todo Chile
              </div>
            </div>
          </div>

          <div className={`${styles.stage} ${styles.rv}`}>
            <div className={styles.phone}>
              <div className={styles.screen}>
                <div className={styles.notch} />
                <div className={styles.scrHead}>
                  <div className={styles.avatar}>VS</div>
                  <h4>Valentina Studio <span style={{ fontSize: "10px", fontWeight: "700", background: "#e0f2fe", color: "#0369a1", padding: "2px 6px", borderRadius: "6px", marginLeft: "6px", textTransform: "uppercase" }}>Demo</span></h4>
                  <small>Disponible hoy</small>
                </div>
                <div className={styles.scrBody}>
                  <div className={styles.cardS}>
                    <div className={styles.lbl}>1 · Elige servicio</div>
                    <div className={`${styles.svc} ${styles.svcSel}`}>
                      <div>
                        <b>Corte + brushing</b>
                        <em>60 min</em>
                      </div>
                      <span className={styles.pr}>$18.000</span>
                    </div>
                    <div className={styles.svc}>
                      <div>
                        <b>Color completo</b>
                        <em>120 min</em>
                      </div>
                      <span className={styles.pr}>$45.000</span>
                    </div>
                  </div>
                  <div className={styles.cardS}>
                    <div className={styles.lbl}>2 · Día y hora</div>
                    <div className={styles.days}>
                      <div>
                        Lun<b>12</b>
                      </div>
                      <div className={styles.dayOn}>
                        Mar<b>13</b>
                      </div>
                      <div>
                        Mié<b>14</b>
                      </div>
                      <div>
                        Jue<b>15</b>
                      </div>
                      <div>
                        Vie<b>16</b>
                      </div>
                    </div>
                    <div className={styles.slots}>
                      <span className={styles.slotOff}>10:00</span>
                      <span className={styles.slotOn}>11:30</span>
                      <span>13:00</span>
                      <span>15:30</span>
                      <span className={styles.slotOff}>17:00</span>
                      <span>18:30</span>
                    </div>
                  </div>
                  <div className={styles.bookBtn}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ verticalAlign: "-2px", marginRight: "6px" }}
                    >
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    Agenda tu Cita Online →
                  </div>
                </div>
              </div>
            </div>

            <div className={`${styles.float} ${styles.f1}`}>
              <div className={styles.ic}>
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" />
                </svg>
              </div>
              <div>
                <b>Nueva solicitud</b>
                <small>Camila · Mar 13, 11:30</small>
              </div>
            </div>

            <div className={`${styles.float} ${styles.f2}`}>
              <div className={styles.ic}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                </svg>
              </div>
              <div>
                {FEATURES.pagosOnline ? (
                  <>
                    <b>+$18.000 pagado</b>
                    <small>Mercado Pago (tarjetas y Redcompra)</small>
                  </>
                ) : (
                  <>
                    <b>Cliente nuevo</b>
                    <small>Camila se sumó a tu base</small>
                  </>
                )}
              </div>
            </div>

            <div className={`${styles.float} ${styles.f3}`}>
              <div className={styles.ic}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M12 3l1.9 5.8L20 10l-5 3.6 1.9 6L12 16l-4.9 3.6 1.9-6L4 10l6.1-1.2z" />
                </svg>
              </div>
              <div>
                <b>Recordatorio WhatsApp</b>
                <small>Enviado desde tu panel en 1 clic</small>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ===== RUBROS MARQUEE ===== */}
      <div className={styles.rubros}>
        <p>Hecho para negocios que viven de su agenda</p>
        <div className={styles.marqueeOuter}>
          <div className={styles.track}>
            <span>✂️ Barberías</span>
            <span>💇 Peluquerías</span>
            <span>💅 Manicure</span>
            <span>✨ Centros de estética</span>
            <span>🖋️ Tatuajes</span>
            <span>🦴 Kinesiología</span>
            <span>🧠 Psicología</span>
            <span>🥗 Nutrición</span>
            <span>🏋️ Entrenadores</span>
            <span>📸 Fotografía</span>
            <span>🐾 Peluquería canina</span>
            <span>🎨 Estudios creativos</span>
            <span>💆 Masajes y spa</span>
            <span>🦷 Consultas</span>
            <span>✂️ Barberías</span>
            <span>💇 Peluquerías</span>
            <span>💅 Manicure</span>
            <span>✨ Centros de estética</span>
            <span>🖋️ Tatuajes</span>
            <span>🦴 Kinesiología</span>
            <span>🧠 Psicología</span>
            <span>🥗 Nutrición</span>
            <span>🏋️ Entrenadores</span>
            <span>📸 Fotografía</span>
            <span>🐾 Peluquería canina</span>
            <span>🎨 Estudios creativos</span>
            <span>💆 Masajes y spa</span>
            <span>🦷 Consultas</span>
          </div>
        </div>
      </div>

      {/* ===== STATS ===== */}
      <div className={`${styles.wrap} ${styles.stats}`}>
        <div className={`${styles.stat} ${styles.rv}`}>
          <b>&lt; 1 min</b>
          <span>para que tu cliente reserve en 3 pasos, sin crear cuenta</span>
        </div>
        <div className={`${styles.stat} ${styles.rv}`}>
          <b>24/7</b>
          <span>tu agenda abierta, aunque estés atendiendo o durmiendo</span>
        </div>
        <div className={`${styles.stat} ${styles.rv}`}>
          <b>Hasta 3</b>
          <span>asistentes con IA incluidos según tu plan</span>
        </div>
        <div className={`${styles.stat} ${styles.rv}`}>
          <b>0</b>
          <span>apps que tu cliente tenga que descargar</span>
        </div>
      </div>

      {/* ===== BANNER DESTACADO: MIGRACIÓN EN MENOS DE 24 HORAS ===== */}
      <section className={styles.migrationSec} id="migracion" aria-label="Migración desde otro sistema de agendamiento">
        <div className={styles.wrap}>
          <div className={`${styles.migrationBanner} ${styles.rv}`}>
            <div className={styles.migrationContent}>
              <div className={styles.migrationBadge}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17 2l4 4-4 4" />
                  <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                  <path d="M7 22l-4-4 4-4" />
                  <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                </svg>
                Migración asistida · Sin fricción
              </div>
              <h2>
                ¿Ya usas otro sistema de agendamiento?{" "}
                <span className={styles.gradText}>Te migramos en menos de 24 horas.</span>
              </h2>
              <p>
                Nuestro equipo traspasa todo tu negocio desde tu plataforma actual a AgendaLink para que hagas el cambio sin perder datos, sin trabajo manual y sin detener tus reservas.
              </p>
              <div className={styles.migrationChips}>
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                  Servicios y precios
                </span>
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                  Profesionales y horarios
                </span>
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                  Base de clientes
                </span>
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                  Cero interrupciones
                </span>
              </div>
            </div>

            <div className={styles.migrationCard}>
              <div className={styles.migrationTimeStat}>
                <strong>&lt; 24 h</strong>
                <span>Tu negocio migrado y operativo</span>
              </div>
              <a
                href={`https://wa.me/56985967325?text=${encodeURIComponent(
                  "Hola AgendaLink, ya uso otro sistema de agendamiento y quiero coordinar la migración en menos de 24 horas."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.migrationWaBtn}
              >
                Solicitar migración
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 5l7 7-7 7" />
                </svg>
              </a>
              <span className={styles.migrationSubLink}>
                O escríbenos a <a href="mailto:hola@agendalink.cl">hola@agendalink.cl</a>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ===== PROBLEMA / SOLUCIÓN ===== */}
      <section className={styles.section}>
        <div className={`${styles.wrap} ${styles.center} ${styles.rv}`}>
          <span className={styles.eyebrow}>El problema</span>
          <h2 className={styles.h2}>
            Deja de agendar por WhatsApp
            <br />
            a las 11 de la noche.
          </h2>
          <p className={styles.lead}>
            Cada mensaje de &quot;¿tienes hora mañana?&quot; es tiempo que no estás cobrando. AgendaLink se encarga de eso.
          </p>
        </div>
        <div className={`${styles.wrap} ${styles.vs}`}>
          <div className={`${styles.vsCol} ${styles.vsBad} ${styles.rv}`}>
            <h3>
              Sin AgendaLink <span className={styles.tag} style={{ background: "#fee2e2", color: "#dc2626" }}>Hoy</span>
            </h3>
            <ul>
              <li>
                <i>✕</i>Respondes mensajes todo el día para cuadrar una hora
              </li>
              <li>
                <i>✕</i>Clientes que no llegan y nadie les recordó
              </li>
              <li>
                <i>✕</i>La agenda en un cuaderno, la caja en otro y los clientes en tu memoria
              </li>
              <li>
                <i>✕</i>No sabes cuánto vendiste en el mes hasta que sacas la cuenta
              </li>
              <li>
                <i>✕</i>Clientes que vinieron una vez y nunca más volvieron
              </li>
            </ul>
          </div>
          <div className={`${styles.vsCol} ${styles.vsGood} ${styles.rv}`}>
            <h3>
              Con AgendaLink <span className={styles.tag} style={{ background: "var(--blue)", color: "#fff" }}>Desde hoy</span>
            </h3>
            <ul>
              <li>
                <i>✓</i>Tus clientes eligen servicio, día y hora solos desde tu link
              </li>
              <li>
                <i>✓</i>Recordatorios por WhatsApp en 1 clic que bajan las inasistencias{" "}
                {!FEATURES.whatsappAutomatico && <ProximamenteBadge style={{ marginLeft: 6 }} />}
              </li>
              <li>
                <i>✓</i>Calendario, solicitudes de reserva, ventas y clientes en un solo panel
              </li>
              <li>
                <i>✓</i>Ves tus ventas y caja del día en tiempo real, desde el celular
              </li>
              <li>
                <i>✓</i>Linki Marketing reactiva a los clientes que dejaron de venir{" "}
                {!FEATURES.linkiIA && <ProximamenteBadge style={{ marginLeft: 6 }} />}
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ===== CÓMO FUNCIONA ===== */}
      <section className={`${styles.section} ${styles.stepsSec}`} id="como-funciona">
        <div className={`${styles.wrap} ${styles.center} ${styles.rv}`}>
          <span className={styles.eyebrow}>Cómo funciona</span>
          <h2 className={styles.h2}>Tu negocio online en una tarde.</h2>
          <p className={styles.lead}>
            Sin programadores ni diseñadores. El panel te guía paso a paso hasta dejar tu AgendaLink al 100%.
          </p>
        </div>
        <div className={`${styles.wrap} ${styles.steps}`}>
          <div className={`${styles.step} ${styles.rv}`}>
            <span className={styles.time}>~10 min</span>
            <div className={styles.num}>1</div>
            <h3>Crea tu página</h3>
            <p>Sube tu logo, fotos, historia, dirección y horario. Tu landing queda lista con vista previa en vivo mientras editas.</p>
          </div>
          <div className={`${styles.step} ${styles.rv}`}>
            <span className={styles.time}>~10 min</span>
            <div className={styles.num}>2</div>
            <h3>Carga tus servicios</h3>
            <p>
              Agrega servicios, precios y duración. Conecta tu WhatsApp para atender consultas y enviar recordatorios en 1 clic.
            </p>
          </div>
          <div className={`${styles.step} ${styles.rv}`}>
            <span className={styles.time}>~5 min</span>
            <div className={styles.num}>3</div>
            <h3>Comparte tu link</h3>
            <p>Ponlo en tu bio de Instagram o TikTok, en WhatsApp o imprime tu código QR. Desde ahí, las solicitudes llegan solas.</p>
          </div>
        </div>
      </section>

      {/* ===== FUNCIONALIDADES (BENTO) ===== */}
      <section className={styles.section} id="funcionalidades">
        <div className={`${styles.wrap} ${styles.center} ${styles.rv}`}>
          <span className={styles.eyebrow}>Todo incluido</span>
          <h2 className={styles.h2}>
            Una sola herramienta.
            <br />
            Todo tu negocio.
          </h2>
          <p className={styles.lead}>
            Deja de pagar y saltar entre cinco apps distintas. Agenda, clientes y panel en un mismo lugar.
          </p>
        </div>
        <div className={`${styles.wrap} ${styles.bento}`}>
          <div className={`${styles.b} ${styles.b4} ${styles.bWide} ${styles.rv}`}>
            <div className={styles.ico}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="3" y="4" width="18" height="17" rx="3" />
                <path d="M3 9h18M8 2v4M16 2v4" />
              </svg>
            </div>
            <h3>Calendario inteligente</h3>
            <p>Vista por día y semana, bloqueo de horas, varios profesionales y cero choques de horario.</p>
            <div className={styles.miniCal}>
              <span />
              <span className={styles.mh}>Pía</span>
              <span className={styles.mh}>Tomás</span>
              <span className={styles.mh}>Javi</span>
              <span className={styles.mh}>Fran</span>
              <span className={styles.mt}>10:00</span>
              <div className={`${styles.ev} ${styles.evA}`}>Corte · Diego</div>
              <div className={styles.mc} />
              <div className={`${styles.ev} ${styles.evC}`}>Barba · Leo</div>
              <div className={styles.mc} />
              <span className={styles.mt}>11:00</span>
              <div className={styles.mc} />
              <div className={`${styles.ev} ${styles.evB}`}>Color · Ana</div>
              <div className={styles.mc} />
              <div className={`${styles.ev} ${styles.evD}`}>Uñas · Sofi</div>
              <span className={styles.mt}>12:00</span>
              <div className={`${styles.ev} ${styles.evA}`}>Brushing · Mía</div>
              <div className={styles.mc} />
              <div className={styles.mc} />
              <div className={`${styles.ev} ${styles.evC}`}>Corte · Raúl</div>
            </div>
          </div>

          <div className={`${styles.b} ${styles.b2} ${styles.bDark} ${styles.rv}`}>
            <div className={styles.ico}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
            </div>
            <h3>Ventas y caja</h3>
            <p>Lo que entra hoy, esta semana y este mes. Ventas registradas sin planillas.</p>
            <div className={styles.money}>
              $486.000<small>↑ hoy</small>
            </div>
            <div className={styles.bars}>
              <i style={{ height: "40%" }} />
              <i style={{ height: "62%" }} />
              <i style={{ height: "48%" }} />
              <i style={{ height: "80%" }} />
              <i style={{ height: "66%" }} />
              <i style={{ height: "92%" }} />
              <i style={{ height: "100%" }} />
            </div>
          </div>

          <div className={`${styles.b} ${styles.b2} ${styles.rv}`}>
            <div className={styles.ico}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="2" y="5" width="20" height="14" rx="3" />
                <path d="M2 10h20M6 15h4" />
              </svg>
            </div>
            <h3>
              Pagos online {!FEATURES.pagosOnline && <ProximamenteBadge style={{ marginLeft: 8 }} />}
            </h3>
            <p>
              Pagos online con Mercado Pago (tarjetas de débito, crédito y Redcompra) o pago en el local.
            </p>
          </div>

          <div className={`${styles.b} ${styles.b2} ${styles.rv}`}>
            <div className={styles.ico}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="9" cy="8" r="4" />
                <path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 100-6M22 21c0-3-2-5-5-5.5" />
              </svg>
            </div>
            <h3>Base de clientes</h3>
            <p>Historial, frecuencia y datos de cada cliente. Sabes quién viene seguido y quién dejó de venir.</p>
          </div>

          <div className={`${styles.b} ${styles.b2} ${styles.rv}`}>
            <div className={styles.ico}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H8a2.5 2.5 0 110-5c3 0 4 5 4 5zM12 7h4a2.5 2.5 0 100-5c-3 0-4 5-4 5z" />
              </svg>
            </div>
            <h3>
              Gift cards y fidelización {!FEATURES.giftCards && <ProximamenteBadge style={{ marginLeft: 8 }} />}
            </h3>
            <p>Vende tarjetas de regalo y premia a tus clientes frecuentes para que vuelvan.</p>
          </div>

          <div className={`${styles.b} ${styles.b3} ${styles.rv}`}>
            <div className={styles.ico}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <path d="M3 9h18M9 21V9" />
              </svg>
            </div>
            <h3>Tu propia landing page</h3>
            <p>Una página profesional con tu marca, historia, fotos, ventajas y contacto. Mejor que un sitio web que nadie actualiza.</p>
            <div className={styles.chips}>
              <span>Logo y colores</span>
              <span>Sobre nosotros</span>
              <span>¿Por qué elegirnos?</span>
              <span>Ubicación y horario</span>
            </div>
          </div>

          <div className={`${styles.b} ${styles.b3} ${styles.rv}`} style={{ paddingRight: "120px" }}>
            <div className={styles.ico}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <path d="M14 14h3v3M21 14v7h-4M14 18v3" />
              </svg>
            </div>
            <h3>QR e impresos automáticos</h3>
            <p>Se generan solos: QR para tu mesón, vitrina o tarjetas, y enlaces listos para tu bio de redes sociales y WhatsApp.</p>
            <div className={styles.qrMock} />
          </div>

          <div className={`${styles.b} ${styles.bWide} ${styles.rv}`} style={{ gridColumn: "1/-1", display: "flex", gap: "28px", alignItems: "center", flexWrap: "wrap" }}>
            <div className={styles.ico} style={{ margin: 0 }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="6" y="2" width="12" height="20" rx="3" />
                <path d="M11 18h2" />
              </svg>
            </div>
            <div style={{ flex: 1, minWidth: "240px" }}>
              <h3>App en tu celular, sin tiendas</h3>
              <p>Instala AgendaLink en la pantalla de inicio y gestiona solicitudes, caja y clientes desde donde estés.</p>
            </div>
            <button
              className={`${styles.btn} ${styles.btnLight}`}
              onClick={(e) => {
                triggerRef.current = e.currentTarget;
                openRegister();
              }}
            >
              Probar ahora →
            </button>
          </div>
        </div>
      </section>

      {/* ===== LINKI IA ===== */}
      <section className={`${styles.section} ${styles.ai}`} id="linki">
        <div className={`${styles.wrap} ${styles.center} ${styles.rv}`}>
          <span className={styles.eyebrow}>
            Asistentes Linki IA {!FEATURES.linkiIA && <ProximamenteBadge style={{ marginLeft: 8 }} />}
          </span>
          <h2 className={styles.h2}>
            Un equipo con inteligencia artificial,
            <br />
            <span className={styles.gradText}>
              {FEATURES.linkiIA ? "según tu plan." : "Muy pronto en tu plan."}
            </span>
          </h2>
          <p className={styles.lead}>
            Tres asistentes inteligentes integrados en tu panel de administración: te ayudan a responder consultas, reactivar clientes y tomar mejores decisiones.
          </p>
        </div>
        <div className={`${styles.wrap} ${styles.aiGrid}`}>
          <div className={`${styles.agents} ${styles.rv}`} role="tablist" aria-label="Asistentes Linki IA">
            <button
              id="linki-tab-0"
              type="button"
              role="tab"
              aria-selected={activeAgent === 0}
              aria-controls="linki-chat-panel"
              className={`${styles.agent} ${activeAgent === 0 ? styles.agentOn : ""}`}
              onClick={() => setActiveAgent(0)}
            >
              <div className={styles.ico} style={{ background: "rgba(37,211,102,.15)", color: "#4ade80" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" />
                </svg>
              </div>
              <div>
                <h3>Linki Secretary</h3>
                <p>En tu panel: responde dudas sobre tus servicios, precios y horarios reales, y te asiste para guiar a tus clientes a reservar.</p>
              </div>
            </button>

            <button
              id="linki-tab-1"
              type="button"
              role="tab"
              aria-selected={activeAgent === 1}
              aria-controls="linki-chat-panel"
              className={`${styles.agent} ${activeAgent === 1 ? styles.agentOn : ""}`}
              onClick={() => setActiveAgent(1)}
            >
              <div className={styles.ico} style={{ background: "rgba(124,58,237,.2)", color: "#c4b5fd" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
                </svg>
              </div>
              <div>
                <h3>Linki Marketing</h3>
                <p>En tu panel: detecta clientes que dejaron de venir y propone campañas con enlaces a WhatsApp para reactivarlos en 1 clic.</p>
              </div>
            </button>

            <button
              id="linki-tab-2"
              type="button"
              role="tab"
              aria-selected={activeAgent === 2}
              aria-controls="linki-chat-panel"
              className={`${styles.agent} ${activeAgent === 2 ? styles.agentOn : ""}`}
              onClick={() => setActiveAgent(2)}
            >
              <div className={styles.ico} style={{ background: "rgba(34,211,238,.15)", color: "var(--cyan)" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z" />
                </svg>
              </div>
              <div>
                <h3>Linki Business</h3>
                <p>En tu panel: analiza tus ventas, métricas y horarios valle para entregarte recomendaciones estratégicas.</p>
              </div>
            </button>
          </div>

          <div id="linki-chat-panel" role="tabpanel" aria-labelledby={`linki-tab-${activeAgent}`} className={`${styles.chat} ${styles.rv}`}>
            <div className={styles.chatTop}>
              <div className={styles.av}>L</div>
              <div>
                <b>{convos[activeAgent].n}</b>
                <small>● asistente en tu panel</small>
              </div>
            </div>
            <div className={styles.msgs}>
              {convos[activeAgent].m.map((msg, idx) => (
                <div
                  key={`${activeAgent}-${idx}`}
                  className={`${styles.msg} ${msg.type === "in" ? styles.msgIn : styles.msgOut}`}
                  style={{ animationDelay: `${idx * 0.4}s` }}
                >
                  {msg.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== PANEL ===== */}
      <section className={styles.section}>
        <div className={`${styles.wrap} ${styles.center} ${styles.rv}`}>
          <span className={styles.eyebrow}>Tu panel</span>
          <h2 className={styles.h2}>Todo tu negocio, en una pantalla.</h2>
          <p className={styles.lead}>
            Solicitudes, ocupación, clientes nuevos y ventas de la semana. Claro, rápido y pensado para usarlo entre un cliente y otro.
          </p>
        </div>
        <div className={styles.wrap}>
          <div className={`${styles.dashWrap} ${styles.rv}`}>
            <div className={styles.browser}>
              <div className={styles.bbar}>
                <i />
                <i />
                <i />
                <span>agendalink.cl/admin/valentina</span>
              </div>
              <div className={styles.dash}>
                <aside>
                  <img src="/logo-horizontal.png" alt="AgendaLink" className={styles.sidebarLogo} />
                  <h6>OPERACIÓN</h6>
                  <a className={styles.dashOn}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 20v-6M12 20V4M18 20v-10" />
                    </svg>
                    Dashboard Resumen
                  </a>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="17" rx="2" />
                      <path d="M3 9h18M8 2v4M16 2v4" />
                    </svg>
                    Vista Calendario
                  </a>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="5" y="3" width="14" height="18" rx="2" />
                      <path d="M9 3v2h6V3M9 11h6M9 15h6" />
                    </svg>
                    Lista de Solicitudes
                  </a>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                    </svg>
                    Ventas y Caja
                  </a>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="9" cy="8" r="4" />
                      <path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 100-6M22 21c0-3-2-5-5-5.5" />
                    </svg>
                    Base de Clientes
                  </a>
                  <h6>
                    ASISTENTES LINKI IA {!FEATURES.linkiIA && <ProximamenteBadge style={{ marginLeft: 6 }} />}
                  </h6>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                    </svg>
                    Linki Secretary
                  </a>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />
                    </svg>
                    Linki Marketing
                  </a>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2v6M9 8h6l-1 6h-4zM12 14v8" />
                    </svg>
                    Linki Business
                  </a>
                  <h6>CONFIGURACIÓN</h6>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <path d="M3 9h18M9 21V9" />
                    </svg>
                    Personalizar Landing
                  </a>
                  <a>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
                    </svg>
                    Ajustes de Negocio
                  </a>
                </aside>
                <main>
                  <div className={styles.dh}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <h4 style={{ margin: 0 }}>Valentina Studio</h4>
                        <span style={{ fontSize: "11px", fontWeight: "700", background: "#e2e8f0", color: "#475569", padding: "2px 8px", borderRadius: "6px", textTransform: "uppercase" }}>Negocio Demo</span>
                      </div>
                      <p>
                        Panel de Administración · Plan Premium · hasta 5 profesionales <span className={styles.ok}>Activo</span>
                      </p>
                    </div>
                    <div className={styles.dhR}>
                      <span className={styles.vlink}>Ver link público ↗</span>
                      <span className={styles.gear}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="3" />
                          <path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
                        </svg>
                      </span>
                      <span className={styles.dashAv}>VS</span>
                    </div>
                  </div>

                  <div className={styles.onb}>
                    <div className={styles.onbH}>
                      <div>
                        <b>Primeros Pasos para lanzar tu Negocio</b>
                        <small>Completa estos 5 pasos esenciales para dejar tu AgendaLink lista al 100%.</small>
                      </div>
                      <div className={styles.onbP}>
                        60% completado{" "}
                        <span>
                          <i />
                        </span>
                      </div>
                    </div>
                    <div className={styles.osteps}>
                      <div className={`${styles.os} ${styles.osDone}`}>
                        <small>PASO 1</small>
                        <span className={styles.ck} />
                        <b>Personalizar Landing Page</b>
                        <em>Imágenes, historia y contacto.</em>
                      </div>
                      <div className={`${styles.os} ${styles.osDone}`}>
                        <small>PASO 2</small>
                        <span className={styles.ck} />
                        <b>Catálogo de Servicios</b>
                        <em>Agrega tus servicios y precios.</em>
                      </div>
                      <div className={`${styles.os} ${styles.osDone}`}>
                        <small>PASO 3</small>
                        <span className={styles.ck} />
                        <b>Vincular WhatsApp</b>
                        <em>Atención directa y recordatorios en 1 clic.</em>
                      </div>
                      <div className={styles.os}>
                        <small>PASO 4</small>
                        <span className={styles.ck} />
                        <b>Instalar App en el Celular</b>
                        <em>Descargar a pantalla de inicio</em>
                      </div>
                      <div className={styles.os}>
                        <small>PASO 5</small>
                        <span className={styles.ck} />
                        <b>Compartir con Clientes</b>
                        <em>Comparte tu link en redes sociales y WhatsApp.</em>
                      </div>
                    </div>
                  </div>

                  <div className={styles.per}>PERIODO DE TIEMPO</div>
                  <div className={styles.selPeriod}>
                    Esta semana <span>⌄</span>
                  </div>

                  <div className={styles.kp}>
                    <div className={`${styles.k} ${styles.kBlk}`}>
                      <small>Total de solicitudes</small>
                      <b>48</b>
                      <em>Ver detalles</em>
                    </div>
                    <div className={styles.k}>
                      <small>Factor de ocupación</small>
                      <b>82%</b>
                      <em>
                        <i>↑12%</i> vs periodo anterior
                      </em>
                    </div>
                    <div className={styles.k}>
                      <small>Nuevos clientes</small>
                      <b>9</b>
                      <em>
                        <i>↑28%</i> vs periodo anterior
                      </em>
                    </div>
                    <div className={styles.k}>
                      <small>Ventas registradas</small>
                      <b>$1.284.000</b>
                      <em>
                        <i>↑18%</i> vs periodo anterior
                      </em>
                    </div>
                  </div>

                  <div className={styles.today}>
                    <div className={styles.todayH}>
                      Ver detalle de solicitudes de hoy (3)<span>▾</span>
                    </div>
                    <div className={styles.tr}>
                      <span className={styles.h}>11:30</span>
                      <span className={styles.n}>
                        Camila Rojas<small>Corte + brushing · Pía</small>
                      </span>
                      <span className={styles.st}>Confirmada</span>
                    </div>
                    <div className={styles.tr}>
                      <span className={styles.h}>12:00</span>
                      <span className={styles.n}>
                        Diego Fuentes<small>Barba · Tomás</small>
                      </span>
                      <span className={`${styles.st} ${styles.stB}`}>Confirmada</span>
                    </div>
                    <div className={styles.tr}>
                      <span className={styles.h}>13:00</span>
                      <span className={styles.n}>
                        Sofía Muñoz<small>Manicure · Fran</small>
                      </span>
                      <span className={`${styles.st} ${styles.stP}`}>Pendiente</span>
                    </div>
                  </div>

                  <div className={styles.cards3}>
                    <div className={styles.c3}>
                      <div className={styles.c3H}>
                        <span>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                          </svg>
                        </span>
                        <b>
                          Pagos en línea {!FEATURES.pagosOnline && <ProximamenteBadge style={{ marginLeft: 6 }} />}
                        </b>
                      </div>
                      <p>Estado de tus transacciones y métodos de pago en el periodo.</p>
                      <div className={styles.mbBars}>
                        <i style={{ height: "45%" }} />
                        <i style={{ height: "70%" }} />
                        <i style={{ height: "52%" }} />
                        <i style={{ height: "88%" }} />
                        <i style={{ height: "64%" }} />
                        <i style={{ height: "100%" }} />
                        <i style={{ height: "78%" }} />
                      </div>
                    </div>

                    <div className={styles.c3}>
                      <div className={styles.c3H}>
                        <span>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 12A9 9 0 1112 3v9z" />
                            <path d="M12 3a9 9 0 019 9h-9z" />
                          </svg>
                        </span>
                        <b>Factor de ocupación</b>
                      </div>
                      <p>Uso de capacidad operativa (profesionales) esta semana.</p>
                      <div className={styles.dnChart}>
                        <svg viewBox="0 0 42 42">
                          <circle cx="21" cy="21" r="15.9" fill="none" stroke="#eef1f6" strokeWidth="6" />
                          <circle cx="21" cy="21" r="15.9" fill="none" stroke="#2563eb" strokeWidth="6" strokeDasharray="82 18" strokeDashoffset="25" />
                        </svg>
                        <div className={styles.lgList}>
                          <span>
                            <i className={styles.lgDot} style={{ background: "#2563eb" }} /> Ocupado 82%
                          </span>
                          <span>
                            <i className={styles.lgDot} style={{ background: "#e2e8f0" }} /> Libre 18%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className={styles.c3}>
                      <div className={styles.c3H}>
                        <span>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="9" />
                            <circle cx="12" cy="12" r="4" />
                          </svg>
                        </span>
                        <b>Origen de las reservas</b>
                      </div>
                      <p>Desde dónde llegan tus clientes.</p>
                      <div className={styles.dnChart}>
                        <svg viewBox="0 0 42 42">
                          <circle cx="21" cy="21" r="15.9" fill="none" stroke="#eef1f6" strokeWidth="6" />
                          <circle cx="21" cy="21" r="15.9" fill="none" stroke="#2563eb" strokeWidth="6" strokeDasharray="55 45" strokeDashoffset="25" />
                          <circle cx="21" cy="21" r="15.9" fill="none" stroke="#22d3ee" strokeWidth="6" strokeDasharray="30 70" strokeDashoffset="-30" />
                          <circle cx="21" cy="21" r="15.9" fill="none" stroke="#7c3aed" strokeWidth="6" strokeDasharray="15 85" strokeDashoffset="-60" />
                        </svg>
                        <div className={styles.lgList}>
                          <span>
                            <i className={styles.lgDot} style={{ background: "#2563eb" }} /> Reservas en línea
                          </span>
                          <span>
                            <i className={styles.lgDot} style={{ background: "#22d3ee" }} /> Redes sociales / Bio
                          </span>
                          <span>
                            <i className={styles.lgDot} style={{ background: "#7c3aed" }} /> Manual
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </main>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== PRECIOS ===== */}
      <section className={`${styles.section} ${styles.pricing}`} id="precios">
        <div className={`${styles.wrap} ${styles.center} ${styles.rv}`}>
          <span className={styles.eyebrow}>Precios</span>
          <h2 className={styles.h2}>
            Menos que lo que pierdes
            <br />
            con un cliente que no llega.
          </h2>
          <p className={styles.lead}>
            Comienza con 14 días de prueba gratis sin tarjeta. Elige el plan ideal para el tamaño de tu equipo.
          </p>
          <div className={styles.toggle}>
            <button
              type="button"
              className={billingPeriod === "monthly" ? styles.toggleOn : ""}
              onClick={() => setBillingPeriod("monthly")}
            >
              Mensual
            </button>
            <button
              type="button"
              className={billingPeriod === "yearly" ? styles.toggleOn : ""}
              onClick={() => setBillingPeriod("yearly")}
            >
              Anual <span className={styles.save}>(Obtén 2 meses Gratis)</span>
            </button>
          </div>
        </div>

        <div className={`${styles.wrap} ${styles.plans}`}>
          {/* Individual */}
          <div className={`${styles.plan} ${styles.rv}`}>
            <h3>Individual</h3>
            <p className={styles.who}>Para independientes que necesitan un aliado para controlar y hacer crecer su negocio.</p>
            <div className={styles.price}>
              {billingPeriod === "monthly" ? "$9.990" : "$8.325"}
              <small> CLP/mes (IVA incluido)</small>
            </div>
            <p className={styles.priceNote}>
              {billingPeriod === "yearly" ? "$99.900 al año IVA incl. (ahorras 2 meses)" : "Neto: $8.395 + IVA · Boleta o factura con desglose"}
            </p>
            <div className={styles.planPill}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: "6px" }}>
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              1 profesional
            </div>
            <div className={styles.planActions}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPayPlan}`}
                onClick={(e) => {
                  triggerRef.current = e.currentTarget;
                  openCheckout("INDIVIDUAL");
                }}
              >
                Pagar {billingPeriod === "monthly" ? "$9.990 CLP/mes" : "$99.900 CLP/año"} →
              </button>
              <button
                type="button"
                className={styles.btnTrialSecondary}
                aria-label="Probar 14 días gratis del plan Individual"
                onClick={(e) => {
                  triggerRef.current = e.currentTarget;
                  openRegister("individual");
                }}
              >
                O prueba 14 días gratis
              </button>
            </div>
            <ul style={{ marginTop: 24 }}>
              <li>1 profesional</li>
              <li>Link y landing personalizada</li>
              <li>Solicitudes de reserva ilimitadas</li>
              <li>Recordatorios por WhatsApp en 1 clic</li>
              <li>Linki Secretary (asistente en tu panel)</li>
              <li>Pagos online con Mercado Pago o en el local</li>
              <li>QR y material listo para imprimir</li>
            </ul>
          </div>

          {/* Básico */}
          <div className={`${styles.plan} ${styles.rv}`}>
            <h3>Básico</h3>
            <p className={styles.who}>Para negocios que buscan organizarse, controlar su administración y hacer crecer sus ventas.</p>
            <div className={styles.price}>
              {billingPeriod === "monthly" ? "$28.990" : "$24.158"}
              <small> CLP/mes (IVA incluido)</small>
            </div>
            <p className={styles.priceNote}>
              {billingPeriod === "yearly" ? "$289.900 al año IVA incl. (ahorras 2 meses)" : "Neto: $24.361 + IVA · Boleta o factura con desglose"}
            </p>
            <div className={styles.planPill}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: "6px" }}>
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              2 profesionales
            </div>
            <div className={styles.planActions}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPayPlan}`}
                onClick={(e) => {
                  triggerRef.current = e.currentTarget;
                  openCheckout("EQUIPO");
                }}
              >
                Pagar {billingPeriod === "monthly" ? "$28.990 CLP/mes" : "$289.900 CLP/año"} →
              </button>
              <button
                type="button"
                className={styles.btnTrialSecondary}
                aria-label="Probar 14 días gratis del plan Básico"
                onClick={(e) => {
                  triggerRef.current = e.currentTarget;
                  openRegister("basico");
                }}
              >
                O prueba 14 días gratis
              </button>
            </div>
            <ul style={{ marginTop: 24 }}>
              <li>Hasta 2 profesionales</li>
              <li>Todo lo del plan Individual</li>
              <li>Calendario compartido por profesional</li>
              <li>Ventas y caja en tiempo real</li>
              <li>Base de clientes e historial</li>
              <li>Linki Secretary y Marketing (asistentes en tu panel)</li>
            </ul>
          </div>

          {/* Premium */}
          <div className={`${styles.plan} ${styles.planPremium} ${styles.rv}`}>
            <div className={styles.planHeaderRow}>
              <h3 style={{ margin: 0 }}>Premium</h3>
              <span className={styles.badgePopular}>Recomendado</span>
            </div>
            <p className={styles.who}>Para negocios con equipo que buscan control total y seguimiento personalizado de clientes.</p>
            <div className={styles.price}>
              {billingPeriod === "monthly" ? "$48.990" : "$40.825"}
              <small> CLP/mes (IVA incluido)</small>
            </div>
            <p className={styles.priceNote}>
              {billingPeriod === "yearly" ? "$489.900 al año IVA incl. (ahorras 2 meses)" : "Neto: $41.168 + IVA · Boleta o factura con desglose"}
            </p>
            <div className={styles.planPill}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: "6px" }}>
                <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
                <path d="M9 22v-4h6v4" />
                <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
              </svg>
              5 profesionales
            </div>
            <div className={styles.planActions}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPayPlan}`}
                onClick={(e) => {
                  triggerRef.current = e.currentTarget;
                  openCheckout("NEGOCIO");
                }}
              >
                Pagar {billingPeriod === "monthly" ? "$48.990 CLP/mes" : "$489.900 CLP/año"} →
              </button>
              <button
                type="button"
                className={styles.btnTrialSecondary}
                aria-label="Probar 14 días gratis del plan Premium"
                onClick={(e) => {
                  triggerRef.current = e.currentTarget;
                  openRegister("premium");
                }}
              >
                O prueba 14 días gratis
              </button>
            </div>
            <ul style={{ marginTop: 24 }}>
              <li>Hasta 5 profesionales</li>
              <li>Todo lo del plan Básico</li>
              <li>Seguimiento de clientes</li>
              <li>Reportes avanzados de ventas y métricas</li>
              <li>Múltiples turnos y bloqueos simultáneos</li>
              <li>Suite completa: Secretary, Marketing y Business IA (en tu panel)</li>
              <li>Soporte prioritario dedicado</li>
            </ul>
          </div>
        </div>
        <p className={styles.plansFoot}>
          Precios en pesos chilenos con IVA incluido. Emitimos boleta o factura electrónica con desglose de IVA (19%). Cancela o cambia de plan cuando quieras.
          <br />
          <strong>¿Vienes de otro sistema de agendamiento?</strong> Hacemos tu migración completa en menos de 24 horas.
        </p>
      </section>

      {/* ===== FAQ ===== */}
      <section className={styles.section} id="faq">
        <div className={`${styles.wrap} ${styles.center} ${styles.rv}`}>
          <span className={styles.eyebrow}>Preguntas frecuentes</span>
          <h2 className={styles.h2}>Resolvamos tus dudas.</h2>
        </div>
        <div className={`${styles.wrap} ${styles.faq} ${styles.rv}`}>
          {faqs.map((item, idx) => (
            <div key={idx} className={`${styles.q} ${openFaq === idx ? styles.qOpen : ""}`}>
              <button
                type="button"
                aria-expanded={openFaq === idx}
                aria-controls={`faq-answer-${idx}`}
                onClick={() => setOpenFaq((prev) => (prev === idx ? null : idx))}
              >
                {item.q}
                <span>+</span>
              </button>
              <div id={`faq-answer-${idx}`} className={styles.a}>
                <p>{item.a}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== FINAL CTA ===== */}
      <div className={styles.final}>
        <div className={styles.wrap}>
          <div className={`${styles.finalBox} ${styles.rv}`}>
            <h2>
              Tu próxima solicitud puede llegar <span className={styles.gradText}>mientras lees esto.</span>
            </h2>
            <p className={styles.lead}>Elige el nombre de tu link y empieza a recibir solicitudes de reserva hoy.</p>
            <form
              className={styles.linkDemo}
              onSubmit={(e) => {
                e.preventDefault();
                triggerRef.current = e.currentTarget;
                openRegister(undefined, finalSlug);
              }}
            >
              <span className={styles.base}>agendalink.cl/</span>
              <input
                name="slug"
                placeholder="tunegocio"
                autoComplete="off"
                aria-label="Nombre de tu link"
                value={finalSlug}
                onChange={(e) => setFinalSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              />
              <button className={`${styles.btn} ${styles.btnPrimary}`} type="submit">
                Crear mi link
              </button>
            </form>
            <small>Listo en 5 pasos · Cancela cuando quieras · Contacto: <a href="mailto:hola@agendalink.cl" style={{ color: "inherit", textDecoration: "underline" }}>hola@agendalink.cl</a></small>
          </div>
        </div>
      </div>

      {/* ===== FOOTER ===== */}
      <footer className={styles.footer}>
        <div className={styles.wrap}>
          <div className={styles.foot}>
            <div>
              <Link href="/" className={styles.logoLink}>
                <img src="/logo-horizontal-blanco.png" alt="AgendaLink" className={styles.logoImg} />
              </Link>
              <p>Un link. Todo resuelto. Agenda, clientes y panel para negocios de servicios en Chile.</p>
              <div style={{ display: "flex", gap: "10px", marginTop: "16px", alignItems: "center" }}>
                <a
                  href="https://www.instagram.com/agendalink.cl/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram @agendalink.cl"
                  title="Instagram @agendalink.cl"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.08)",
                    color: "#fff",
                    textDecoration: "none",
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                  </svg>
                </a>
                <a
                  href="https://wa.me/56985967325"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  title="WhatsApp +56 9 8596 7325"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.08)",
                    color: "#fff",
                    textDecoration: "none",
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                  </svg>
                </a>
                <a
                  href="mailto:hola@agendalink.cl"
                  aria-label="Correo hola@agendalink.cl"
                  title="Correo hola@agendalink.cl"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.08)",
                    color: "#fff",
                    textDecoration: "none",
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
                  </svg>
                </a>
              </div>
            </div>
            <div>
              <h6>Producto</h6>
              <a href="#funcionalidades">Funcionalidades</a>
              <a href="#linki">Linki IA</a>
              <a href="#precios">Precios</a>
            </div>
            <div>
              <h6>Cuenta</h6>
              <Link href="/login">Iniciar sesión</Link>
              <Link
                href="/registro"
                onClick={(e) => {
                  e.preventDefault();
                  triggerRef.current = e.currentTarget;
                  openRegister();
                }}
              >
                Registrar negocio
              </Link>
            </div>
            <div>
              <h6>Ayuda</h6>
              <a href="#faq">Preguntas frecuentes</a>
              <a href="mailto:hola@agendalink.cl">hola@agendalink.cl</a>
              <a href="https://wa.me/56985967325" target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
              <a href="https://www.instagram.com/agendalink.cl/" target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            </div>
            <div>
              <h6>Legal</h6>
              <Link href="/terminos">Términos del Servicio</Link>
              <Link href="/privacidad">Política de Privacidad</Link>
              <Link href="/legal">Resguardo Legal e IA</Link>
            </div>
          </div>
          <div className={styles.footB}>
            <span>© {new Date().getFullYear()} AgendaLink. Todos los derechos reservados.</span>
            <span>
              Un producto de <strong>{LEGAL.marcaMatriz}</strong>
            </span>
          </div>
        </div>
      </footer>

      {/* ===== MODAL DE REGISTRO UNIFICADO ===== */}
      {registerModalOpen && (
        <div
          className={styles.modalOverlay}
          onMouseDown={(e) => {
            registerBackdropMouseDown.current = e.target === e.currentTarget;
          }}
          onMouseUp={(e) => {
            if (e.target === e.currentTarget && registerBackdropMouseDown.current) {
              closeRegisterModal();
            }
            registerBackdropMouseDown.current = false;
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="registro-title"
        >
          <div
            className={`${styles.modalBox} ${styles.modalBoxWide}`}
            onMouseDown={(e) => {
              registerBackdropMouseDown.current = false;
              e.stopPropagation();
            }}
            onMouseUp={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className={styles.modalCloseBtn}
              onClick={closeRegisterModal}
              aria-label="Cerrar"
            >
              ✕
            </button>

            <RegistroForm
              isModal
              initialPlan={registerModalPlan}
              initialSlug={registerModalSlug}
              onClose={closeRegisterModal}
            />
          </div>
        </div>
      )}

      {/* ===== MODAL DE CHECKOUT SUSCRIPCIÓN ===== */}
      <SubscriptionCheckoutModal
        isOpen={checkoutModalOpen}
        onClose={closeCheckoutModal}
        plan={checkoutPlan}
        billingPeriod={billingPeriod}
      />
    </div>
  );
}
