import { useEffect, useRef, useState } from "react";
import {
  Cake,
  CalendarHeart,
  Church,
  ExternalLink,
  Gift,
  Heart,
  Image as ImageIcon,
  MapPin,
  Music,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import "../boda.css";
import { BodaFairyOverlay } from "../components/BodaFairyOverlay";
import { BodaPhotoFrame } from "../components/BodaPhotoFrame";
import { CountdownTimer } from "../components/CountdownTimer";
import { SealedEnvelope3D } from "../components/SealedEnvelope3D";
import { WeddingWorld25D } from "../components/WeddingWorld25D";
import {
  BODA_AFFECTIONATE_NOTE,
  BODA_ARTISTS,
  BODA_MEDIA,
  BODA_PARENTS_AND_SPONSORS,
  BODA_VENUES,
} from "../config/bodaMedia";
import { decodeInviteFromUrl } from "../utils/inviteCodec";

export function BodaExperiencePage() {
  const invite = decodeInviteFromUrl(
    window.location.pathname,
    window.location.search
  );

  const [isOpened, setIsOpened] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [heroSrc, setHeroSrc] = useState(BODA_MEDIA.photos.portada);
  const [salonSrc, setSalonSrc] = useState(BODA_MEDIA.photos.salon);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `Helen & Hardy — Invitación de Boda`;

    const iconLink = document.querySelector(
      'link[rel="icon"]'
    ) as HTMLLinkElement | null;
    const prevHref = iconLink?.href ?? "/icon-192.png";
    const heartSvg = encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 56C32 56 6 39 6 21C6 12 13 6 21 6C26 6 30 9 32 13C34 9 38 6 43 6C51 6 58 12 58 21C58 39 32 56 32 56Z" fill="#B63E2E" stroke="#E5C17B" stroke-width="3"/></svg>`
    );
    if (iconLink) {
      iconLink.type = "image/svg+xml";
      iconLink.href = `data:image/svg+xml,${heartSvg}`;
    }

    return () => {
      document.title = prevTitle;
      if (iconLink) {
        iconLink.type = "image/png";
        iconLink.href = prevHref;
      }
      if (fadeIntervalRef.current) window.clearInterval(fadeIntervalRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleStartMusic = () => {
    try {
      if (!audioRef.current) {
        const audio = new Audio(BODA_MEDIA.audio.titanic);
        audio.loop = true;
        audio.volume = 0;
        audioRef.current = audio;
      }
      const audio = audioRef.current;
      void audio
        .play()
        .then(() => {
          if (fadeIntervalRef.current) {
            window.clearInterval(fadeIntervalRef.current);
          }
          let vol = 0;
          fadeIntervalRef.current = window.setInterval(() => {
            vol = Math.min(0.65, vol + 0.05);
            if (audioRef.current) {
              audioRef.current.volume = vol;
            }
            if (vol >= 0.65 && fadeIntervalRef.current) {
              window.clearInterval(fadeIntervalRef.current);
              fadeIntervalRef.current = null;
            }
          }, 110);
        })
        .catch(() => {
          // Audio file may not be placed yet
        });
    } catch {
      // Ignore audio errors
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
    }
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="font-boda-sans relative min-h-[100dvh] w-full overflow-hidden bg-[#ECE4D6] text-[#4B2E2B]">
      {/* Warm Cream Stationery Backdrop */}
      <WeddingWorld25D />

      {/* Swaying Botanicals & Golden Fairy Dust */}
      {isOpened && <BodaFairyOverlay />}

      {/* Opening 3D Sealed Envelope (zero buttons) */}
      {!isOpened && (
        <SealedEnvelope3D
          guestName={invite.name}
          onStartMusic={handleStartMusic}
          onOpened={() => setIsOpened(true)}
        />
      )}

      {/* Subtle Floating Mute Button */}
      {isOpened && (
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? "Activar música" : "Silenciar música"}
          className="fixed top-3.5 right-3.5 z-40 flex h-9 w-9 items-center justify-center rounded-full border border-[#C5A267]/70 bg-[#FAF5EC]/95 text-[#4B2E2B] shadow-md backdrop-blur-md transition active:scale-90"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>
      )}

      {/* Scrollable Mobile-First Editorial Card */}
      <div
        className={`relative z-10 h-[100dvh] w-full overflow-y-auto scroll-smooth transition-opacity duration-1000 ${
          isOpened ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="relative mx-auto min-h-full w-full max-w-[440px] bg-[#FAF5EC] shadow-[0_0_50px_rgba(75,46,43,0.12)]">
          {/* 1. FULL-BLEED ROMANTIC HERO PHOTO MELTING INTO PAPER (Save Our Date style) */}
          <section className="relative text-center">
            <div className="relative h-[54dvh] min-h-[340px] max-h-[470px] w-full overflow-hidden">
              <img
                src={heroSrc}
                alt="Helen & Hardy"
                onError={() => {
                  if (heroSrc !== "/boda/hero-default.jpg") {
                    setHeroSrc("/boda/hero-default.jpg");
                  }
                }}
                className="h-full w-full object-cover object-[50%_22%]"
              />
              {/* Top subtle guest pill */}
              <div className="absolute inset-x-0 top-4 z-10 flex justify-center px-4">
                <span className="font-boda-serif rounded-full border border-white/40 bg-black/30 px-3.5 py-1 text-[10px] font-bold tracking-[0.18em] text-[#FAF5EC] uppercase backdrop-blur-md">
                  Para {invite.name}
                </span>
              </div>

              {/* Smooth bottom fade into #FAF5EC cream paper */}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-44"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(250,245,236,0) 0%, rgba(250,245,236,0.68) 62%, #FAF5EC 100%)",
                }}
              />

              {/* Golden Heart + Cursive Headline */}
              <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex flex-col items-center px-4">
                <svg
                  viewBox="0 0 64 56"
                  className="mb-0.5 h-10 w-11 drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)]"
                >
                  <path
                    d="M32 50 C32 50 6 34 6 17 C6 8 13 3 21 3 C26 3 30 6 32 10 C34 6 38 3 43 3 C51 3 58 8 58 17 C58 34 32 50 32 50 Z"
                    fill="none"
                    stroke="#E5C17B"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>
                <h2 className="font-boda-script text-[2.75rem] leading-none text-white drop-shadow-[0_2px_10px_rgba(45,24,20,0.65)] sm:text-[3.1rem]">
                  ¡Nos Casamos!
                </h2>
              </div>
            </div>

            {/* Names, Date, Burgundy Ribbon & Inline Countdown */}
            <div className="relative z-10 space-y-3 px-6 pt-1 pb-6 sm:px-8">
              <h1 className="font-boda-serif text-[1.75rem] font-bold tracking-[0.14em] text-[#4B2E2B] uppercase sm:text-[2rem]">
                Helen <span className="font-boda-script text-2xl text-[#8E6F45] lowercase">&amp;</span> Hardy
              </h1>

              <p className="font-boda-serif text-lg font-semibold tracking-[0.22em] text-[#6B5446]">
                05 . 12 . 26
              </p>

              {/* Deep Burgundy Ribbon Pill */}
              <div className="mx-auto inline-flex items-center gap-2.5 rounded-md border border-[#C5A267]/55 bg-gradient-to-r from-[#4B1D24] via-[#5F252E] to-[#4B1D24] px-5 py-1.5 text-[10.5px] font-bold tracking-[0.22em] text-[#FAF5EC] uppercase shadow-[0_6px_16px_rgba(75,29,36,0.3)]">
                <span>Sábado</span>
                <span className="text-[#E6CA8B]">✦</span>
                <span>10:30 AM</span>
              </div>

              <div className="pt-1">
                <CountdownTimer variant="minimal" />
              </div>

              {invite.note && (
                <p className="font-boda-sans mx-auto max-w-xs pt-2 text-[11.5px] leading-relaxed text-[#6B5446] italic">
                  “{BODA_AFFECTIONATE_NOTE}”
                </p>
              )}

              <p className="font-boda-sans pt-1 text-[10.5px] font-medium tracking-[0.12em] text-[#7D634A] uppercase">
                Con la bendición de Dios y el amor de nuestros padres
              </p>

              {/* 3-Column Quick Navigation Row */}
              <div className="grid grid-cols-3 divide-x divide-[#D8C3A0] border-y border-[#D8C3A0] py-3">
                <button
                  type="button"
                  onClick={() => scrollToSection("detalles")}
                  className="flex flex-col items-center gap-1 px-2 text-[#4B2E2B] transition hover:text-[#8E6F45]"
                >
                  <MapPin className="h-4 w-4 text-[#8E6F45]" />
                  <span className="font-boda-serif text-[9.5px] font-bold tracking-[0.14em] uppercase">
                    Detalles
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("padres")}
                  className="flex flex-col items-center gap-1 px-2 text-[#4B2E2B] transition hover:text-[#8E6F45]"
                >
                  <CalendarHeart className="h-4 w-4 text-[#8E6F45]" />
                  <span className="font-boda-serif text-[9.5px] font-bold tracking-[0.14em] uppercase">
                    Padres
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("cartelera")}
                  className="flex flex-col items-center gap-1 px-2 text-[#4B2E2B] transition hover:text-[#8E6F45]"
                >
                  <ImageIcon className="h-4 w-4 text-[#8E6F45]" />
                  <span className="font-boda-serif text-[9.5px] font-bold tracking-[0.14em] uppercase">
                    Cartelera
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Main Editorial Content */}
          <main className="relative z-10 space-y-12 pb-12">
            {/* Transparent Watercolor Autumn Garland Divider */}
            <div className="px-4 pt-1 sm:px-6">
              <img
                src="/boda/autumn-garland.png"
                alt=""
                className="boda-float pointer-events-none mx-auto w-76 drop-shadow-[0_4px_12px_rgba(90,45,20,0.12)] sm:w-84"
              />
            </div>

            {/* 2. NUESTROS PADRES (Novio y Novia) */}
            <section id="padres" className="relative space-y-5 px-6 pt-2 text-center sm:px-8">
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#C25E28]">
                  <span className="h-px w-8 bg-[#E3B277]" />
                  <Heart className="h-3.5 w-3.5" />
                  <span className="h-px w-8 bg-[#E3B277]" />
                </div>
                <h2 className="font-boda-script mt-1 text-[2.3rem] leading-tight text-[#4B2E2B]">
                  Nuestros Padres
                </h2>
                <p className="font-boda-serif text-[9.5px] font-bold tracking-[0.2em] text-[#B64926] uppercase">
                  Con su amor y bendición
                </p>
              </div>

              <div className="space-y-4">
                {BODA_PARENTS_AND_SPONSORS.slice(0, 2).map((item) => (
                  <div
                    key={item.title}
                    className="relative rounded-2xl border border-[#E3B277]/80 bg-gradient-to-b from-[#FFFDF8] to-[#F9EFE0] px-4 pt-5 pb-3.5 shadow-[0_6px_18px_rgba(125,65,30,0.08)]"
                  >
                    <div className="absolute -top-3.5 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border border-[#D9722E]/70 bg-[#FAF5EC] text-[#C25E28] shadow-xs">
                      <Heart className="h-3.5 w-3.5" />
                    </div>
                    <p className="font-boda-serif text-[9.5px] font-bold tracking-[0.2em] text-[#B64926] uppercase">
                      {item.title}
                    </p>
                    <p className="font-boda-sans mt-1 text-xs font-semibold leading-relaxed text-[#4B2E2B]">
                      {item.names}
                    </p>
                  </div>
                ))}
              </div>

              <BodaPhotoFrame
                src={BODA_MEDIA.photos.foto1}
                alt="Nuestros momentos"
                aspectClass="aspect-[16/10]"
              />
            </section>

            {/* 3. PADRINOS DE RELIGIÓN Y CIVIL */}
            <section className="relative space-y-5 px-6 text-center sm:px-8">
              <img
                src="/boda/emblem-rings.png"
                alt="Anillos de Boda"
                className="boda-pendulum pointer-events-none mx-auto -mb-2 w-28 drop-shadow-[0_6px_14px_rgba(90,45,20,0.14)]"
              />
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#C25E28]">
                  <span className="h-px w-8 bg-[#E3B277]" />
                  <Sparkles className="h-3.5 w-3.5" />
                  <span className="h-px w-8 bg-[#E3B277]" />
                </div>
                <h2 className="font-boda-script mt-1 text-[2.2rem] leading-tight text-[#4B2E2B]">
                  Padrinos de Honor
                </h2>
                <p className="font-boda-serif text-[9.5px] font-bold tracking-[0.2em] text-[#B64926] uppercase">
                  Religión y Civil
                </p>
              </div>

              <div className="space-y-4">
                {BODA_PARENTS_AND_SPONSORS.slice(2, 4).map((item, idx) => {
                  const Icon = idx === 0 ? Church : Sparkles;
                  return (
                    <div
                      key={item.title}
                      className="relative rounded-2xl border border-[#E3B277]/80 bg-gradient-to-b from-[#FFFDF8] to-[#F9EFE0] px-4 pt-5 pb-3.5 shadow-[0_6px_18px_rgba(125,65,30,0.08)]"
                    >
                      <div className="absolute -top-3.5 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border border-[#D9722E]/70 bg-[#FAF5EC] text-[#C25E28] shadow-xs">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <p className="font-boda-serif text-[9.5px] font-bold tracking-[0.2em] text-[#B64926] uppercase">
                        {item.title}
                      </p>
                      <p className="font-boda-sans mt-1 text-xs font-semibold leading-relaxed text-[#4B2E2B]">
                        {item.names}
                      </p>
                    </div>
                  );
                })}
              </div>

              <BodaPhotoFrame
                src={BODA_MEDIA.photos.foto2}
                alt="Nuestra historia"
                aspectClass="aspect-[16/10]"
              />
            </section>

            {/* 4. PADRINOS DE TORTA Y CONTEO */}
            <section className="relative space-y-5 px-6 text-center sm:px-8">
              <img
                src="/boda/emblem-cake.png"
                alt="Torta de Boda"
                className="boda-float pointer-events-none mx-auto -mb-2 w-28 drop-shadow-[0_6px_14px_rgba(90,45,20,0.14)]"
              />
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 text-[#C25E28]">
                  <span className="h-px w-8 bg-[#E3B277]" />
                  <Gift className="h-3.5 w-3.5" />
                  <span className="h-px w-8 bg-[#E3B277]" />
                </div>
                <h2 className="font-boda-script mt-1 text-[2.2rem] leading-tight text-[#4B2E2B]">
                  Padrinos Especiales
                </h2>
                <p className="font-boda-serif text-[9.5px] font-bold tracking-[0.2em] text-[#B64926] uppercase">
                  Torta y Conteo
                </p>
              </div>

              <div className="space-y-4">
                {BODA_PARENTS_AND_SPONSORS.slice(4, 6).map((item, idx) => {
                  const Icon = idx === 0 ? Cake : Gift;
                  return (
                    <div
                      key={item.title}
                      className="relative rounded-2xl border border-[#E3B277]/80 bg-gradient-to-b from-[#FFFDF8] to-[#F9EFE0] px-4 pt-5 pb-3.5 shadow-[0_6px_18px_rgba(125,65,30,0.08)]"
                    >
                      <div className="absolute -top-3.5 left-1/2 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border border-[#D9722E]/70 bg-[#FAF5EC] text-[#C25E28] shadow-xs">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <p className="font-boda-serif text-[9.5px] font-bold tracking-[0.2em] text-[#B64926] uppercase">
                        {item.title}
                      </p>
                      <p className="font-boda-sans mt-1 text-xs font-semibold leading-relaxed text-[#4B2E2B]">
                        {item.names}
                      </p>
                    </div>
                  );
                })}
              </div>

              <BodaPhotoFrame
                src={BODA_MEDIA.photos.foto3}
                alt="Camino al altar"
                aspectClass="aspect-[16/10]"
              />
            </section>

            {/* 5. CEREMONIA RELIGIOSA */}
            <section id="detalles" className="relative overflow-hidden py-4 text-center">
              <div className="relative z-10 space-y-3 px-6 sm:px-8">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#D9722E]/70 bg-[#F9EFE0] text-[#C25E28] shadow-xs">
                  <Church className="h-4 w-4" />
                </div>
                <p className="font-boda-serif text-[10px] font-bold tracking-[0.24em] text-[#B64926] uppercase">
                  Ceremonia Religiosa
                </p>
                <h2 className="font-boda-script text-[2.4rem] leading-none text-[#4B2E2B]">
                  La Ceremonia
                </h2>
                <p className="font-boda-serif text-xs font-bold tracking-[0.16em] text-[#4B2E2B] uppercase">
                  Sábado 5 de Diciembre • 10:30 AM
                </p>
                <p className="font-boda-sans text-xs font-bold text-[#4B2E2B]">
                  {BODA_VENUES.church.name}
                </p>
                <p className="font-boda-sans mx-auto max-w-xs text-[11px] leading-relaxed text-[#6B5446]">
                  {BODA_VENUES.church.address}
                </p>
                <div className="pt-1">
                  <a
                    href={BODA_VENUES.church.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#8E6F45]/60 bg-[#FAF5EC]/90 px-5 py-2 text-[10.5px] font-bold tracking-[0.16em] text-[#4B2E2B] uppercase transition hover:bg-[#F0E6D6]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#8E6F45]" />
                    <span>Ver en Google Maps</span>
                    <ExternalLink className="h-3 w-3 text-[#8E6F45]" />
                  </a>
                </div>
              </div>
            </section>

            {/* 5. GRAN RECEPCIÓN SOCIAL (Foto full-bleed fundida en crema) */}
            <section className="text-center">
              <div className="relative h-64 w-full overflow-hidden">
                <img
                  src={salonSrc}
                  alt={BODA_VENUES.reception.name}
                  onError={() => {
                    if (salonSrc !== "/boda/reception-default.jpg") {
                      setSalonSrc("/boda/reception-default.jpg");
                    }
                  }}
                  className="h-full w-full object-cover object-[50%_22%]"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-16"
                  style={{
                    background:
                      "linear-gradient(180deg, #FAF5EC 0%, rgba(250,245,236,0) 100%)",
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(250,245,236,0) 0%, rgba(250,245,236,0.8) 68%, #FAF5EC 100%)",
                  }}
                />
              </div>

              <div className="-mt-8 relative z-10 space-y-2.5 px-6 sm:px-8">
                <p className="font-boda-serif text-[10px] font-bold tracking-[0.24em] text-[#8E6F45] uppercase">
                  🥂 Gran Recepción Social
                </p>
                <h2 className="font-boda-script text-[2.4rem] leading-none text-[#4B2E2B]">
                  La Recepción
                </h2>
                <p className="font-boda-serif text-xs font-bold tracking-[0.12em] text-[#4B2E2B] uppercase">
                  {BODA_VENUES.reception.name}
                </p>
                <p className="font-boda-sans text-[11px] font-semibold text-[#8E6F45]">
                  {BODA_VENUES.reception.dateTime}
                </p>
                <p className="font-boda-sans mx-auto max-w-xs text-[11px] leading-relaxed text-[#6B5446]">
                  {BODA_VENUES.reception.address}
                </p>
                <div className="pt-1">
                  <a
                    href={BODA_VENUES.reception.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#8E6F45]/60 bg-[#FAF5EC]/90 px-5 py-2 text-[10.5px] font-bold tracking-[0.16em] text-[#4B2E2B] uppercase transition hover:bg-[#F0E6D6]"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#8E6F45]" />
                    <span>Ubicación GPS del Salón</span>
                    <ExternalLink className="h-3 w-3 text-[#8E6F45]" />
                  </a>
                </div>
              </div>
            </section>

            {/* 6. CONTEO DE REGALOS (Foto editorial de regalo fundida en crema) */}
            <section className="text-center">
              <div className="relative h-60 w-full overflow-hidden">
                <img
                  src="/boda/gifts-default.jpg"
                  alt="Conteo de Regalos"
                  className="h-full w-full object-cover object-[50%_22%]"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-16"
                  style={{
                    background:
                      "linear-gradient(180deg, #FAF5EC 0%, rgba(250,245,236,0) 100%)",
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(250,245,236,0) 0%, rgba(250,245,236,0.82) 68%, #FAF5EC 100%)",
                  }}
                />
              </div>

              <div className="-mt-8 relative z-10 space-y-2 px-6 sm:px-8">
                <p className="font-boda-serif text-[10px] font-bold tracking-[0.24em] text-[#8E6F45] uppercase">
                  🎁 Domingo 6 de Diciembre
                </p>
                <h2 className="font-boda-script text-[2.4rem] leading-none text-[#4B2E2B]">
                  {BODA_VENUES.giftsCount.name}
                </h2>
                <p className="font-boda-serif text-xs font-bold tracking-[0.12em] text-[#4B2E2B] uppercase">
                  Hrs. 14:00 (2:00 PM)
                </p>
                <p className="font-boda-sans text-[11px] text-[#6B5446]">
                  {BODA_VENUES.giftsCount.address}
                </p>
              </div>
            </section>

            {/* 7. GRAN CARTELERA ESTELAR (Portadas en tarjetas de gala) */}
            <section
              id="cartelera"
              className="mx-5 space-y-4 rounded-3xl border border-[#C5A267]/80 bg-gradient-to-b from-[#3B2527] via-[#261618] to-[#180E10] p-4 text-[#FAF5EC] shadow-[0_18px_42px_rgba(45,20,22,0.35)] sm:mx-7"
            >
              <div className="text-center">
                <p className="font-boda-serif text-[9.5px] font-bold tracking-[0.28em] text-[#E6CA8B] uppercase">
                  Noche de Gala
                </p>
                <h2 className="font-boda-serif boda-gold-text mt-1 text-base font-extrabold tracking-[0.14em] uppercase">
                  ✨ Gran Cartelera Estelar ✨
                </h2>
                <div className="mx-auto mt-2 h-px w-28 bg-gradient-to-r from-transparent via-[#E6CA8B]/70 to-transparent" />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                {BODA_ARTISTS.map((artist) => (
                  <div
                    key={artist.order}
                    className={`group relative overflow-hidden rounded-2xl border bg-black/40 shadow-lg transition duration-300 ${
                      artist.featured
                        ? "col-span-2 border-[#F5D68E] shadow-[0_0_24px_rgba(230,202,139,0.28)]"
                        : "border-[#C5A267]/45 hover:border-[#E6CA8B]"
                    }`}
                  >
                    <div
                      className={`relative w-full overflow-hidden ${
                        artist.featured ? "aspect-[16/9]" : "aspect-[4/4.4]"
                      }`}
                    >
                      {artist.image ? (
                        <img
                          src={artist.image}
                          alt={artist.name}
                          loading="lazy"
                          className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#2C1B1D]">
                          <Music className="h-8 w-8 text-[#E6CA8B]/60" />
                        </div>
                      )}

                      {/* Top order badge */}
                      <span className="font-boda-serif absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full border border-[#E6CA8B]/70 bg-black/65 text-[10px] font-bold text-[#F5D68E] backdrop-blur-xs">
                        {artist.order}
                      </span>

                      {/* Smooth dark gradient for crisp artist name */}
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
                        style={{
                          background:
                            "linear-gradient(180deg, rgba(16,8,10,0) 0%, rgba(16,8,10,0.78) 55%, rgba(16,8,10,0.96) 100%)",
                        }}
                      />

                      <div className="absolute inset-x-0 bottom-0 p-2.5 text-left">
                        {artist.subtitle && (
                          <p className="font-boda-serif text-[8.5px] font-bold tracking-[0.16em] text-[#E6CA8B] uppercase">
                            {artist.subtitle}
                          </p>
                        )}
                        <p
                          className={`font-boda-serif leading-tight font-bold ${
                            artist.featured
                              ? "text-sm text-[#FCE8B2]"
                              : "text-[11px] text-[#FAF5EC]"
                          }`}
                        >
                          {artist.name}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 8. CIERRE EMOTIVO CON FOTO FUNDIDA + FRASE ROMÁNTICA + CORAZÓN DE FLORES */}
            <section className="space-y-6 text-center">
              <div>
                <div className="relative h-72 w-full overflow-hidden">
                  <img
                    src={BODA_MEDIA.photos.cierre}
                    alt="Helen & Hardy"
                    className="h-full w-full object-cover object-[50%_20%]"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-16"
                    style={{
                      background:
                        "linear-gradient(180deg, #FAF5EC 0%, rgba(250,245,236,0) 100%)",
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(250,245,236,0) 0%, rgba(250,245,236,0.82) 68%, #FAF5EC 100%)",
                    }}
                  />
                </div>

                <div className="-mt-8 relative z-10 space-y-2 px-6 sm:px-8">
                  <p className="font-boda-serif text-[10px] font-bold tracking-[0.24em] text-[#B64926] uppercase">
                    Nuestra Promesa
                  </p>
                  <h2 className="font-boda-script text-[2.4rem] leading-none text-[#4B2E2B]">
                    Para Siempre
                  </h2>
                  <p className="font-boda-sans mx-auto max-w-xs pt-1 text-xs leading-relaxed text-[#6B5446] italic">
                    “Donde hay amor, hay vida; gracias por ser parte de nuestra
                    historia y acompañarnos en el comienzo de nuestro para
                    siempre.”
                  </p>
                </div>
              </div>

              <div className="mx-6 border-t border-[#D8C3A0] pt-6 text-center sm:mx-8">
                <img
                  src="/boda/floral-heart.png"
                  alt="Corazón de flores"
                  className="boda-float pointer-events-none mx-auto mb-3 w-48 drop-shadow-[0_6px_14px_rgba(90,45,20,0.14)]"
                />
                <p className="font-boda-script text-[1.8rem] leading-snug text-[#4B2E2B]">
                  ¡Helen y Hardy los esperan para vivir este sueño hecho
                  realidad, no falten!
                </p>
                <p className="font-boda-serif mt-2 text-[10px] font-bold tracking-[0.24em] text-[#8E6F45] uppercase">
                  5 de Diciembre • 2026
                </p>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
