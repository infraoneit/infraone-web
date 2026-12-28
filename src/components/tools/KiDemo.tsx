'use client';

/**
 * KI-Telefonassistent-Demo (AUFTRAG-092, überarbeitet AUFTRAG-095).
 *
 * Bühne: links Eingabe und Aktion, rechts (mobil darunter) ein lebendes
 * Telefon. Ablauf als Zustandsautomat (lib/demo/zustand.ts):
 * eingabe → scan → bereit → wartend → waehlt → verbunden → beendet | fehler.
 * Genau EIN Primär-Button je Zustand; Übergänge aus dem Status-Polling.
 *
 * Kundeninhalte (Karte, Anruf) tragen die Farben des Kunden, nie
 * InfraOne-Grün (Portmann-Prinzip). Buttons/CTA bleiben im Marken-Grün.
 *
 * OneCall-Ablauf: URL + Turnstile «onecall_scan» → EINE Anfrage POST /api/demo/scan {url, turnstile},
 * die den Vollscan direkt liefert. Danach laufen /api/demo/profil und die Logo-Arbeit parallel und ohne künstliche Pausen.
 * Nummer, Sprache und Einwilligung sind schon während des Scans eingebbar. Der Anruf startet nur mit Nummer,
 * ausdrücklicher Einwilligung, frischem Turnstile «onecall_call» und fertigen Daten (ablauf.ts), nie allein durch die URL.
 * Mit Build-Schalter NEXT_PUBLIC_ONECALL_REGISTRATION=1 führt nach dem Anruf (und im Konsolenbereich) «Kostenlos registrieren»
 * ohne Kundendaten im Link zum Portal; ohne Schalter (Standard) ist «Angebot anfragen» (#anfrage) die Haupthandlung.
 *
 * [09.11.2026] Warum: AUFTRAG-123 ruhige Bühne — auf dem Handy (Kompaktmodus) ein Gedanke pro Moment: das Telefon erzählt
 * gross; braucht es eine Handlung, liegt unten EIN Blatt (eine Frage, eine Haupthandlung) und das Telefon skaliert sich
 * per Transform darüber (nie angeschnitten, unter 0,36 ausgeblendet — AUFTRAG-123b). «bereit» erst als Kurzblatt, dann das
 * Formular. Desktop unverändert.
 *
 * [09.11.2026] Warum: AUFTRAG-123b Feinschliff — Schwelle 0,36 statt 0,32 (keine Briefmarke), 409-Haupthandlung ohne
 * Globus (einzeilig), kürzerer Such-Platzhalter, Ende/Fehler mit EINER Haupthandlung und einem Textlink darunter.
 *
 * [09.11.2026] Warum: AUFTRAG-123c «Zeigen oder fragen» — entweder erzählt das Telefon (lesbar) und ein kurzes Blatt liegt
 * darunter, oder es ist kein Platz für ein lesbares Telefon (sichtbare Breite < 110 px statt Skala < 0,36): dann füllt das Blatt
 * die ganze Bühne (kein leerer Streifen darüber). Ende im Füllmodus ohne Zeilenbegrenzung, 409-Meldung mobil kurz.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUp, BookOpen, Check, Clock, Globe, Languages, Loader2, Phone, PhoneCall, RotateCcw, X } from 'lucide-react';
import styles from './KiDemo.module.css';
import { Telefon, SPRACH_WAHL, ANRUF_VON, fehlerGrundText, sprachName, zusammenfassungText, type KartenAnzeige, type SchrittAnzeige } from './ki-demo/Telefon';
import { useTurnstile } from './ki-demo/useTurnstile';
import {
    anrufErlaubt,
    anrufNutzlast,
    istSicherheitsFehler,
    KONTAKT_HREF,
    PROFIL_ZEIT_MS,
    REGISTRIEREN_HREF,
    REGISTRIEREN_TEXT,
    SCAN_ZEIT_MS,
    scanAnfrage,
    SICHERHEIT_TEXT,
    TURNSTILE_AKTION,
} from './ki-demo/ablauf';
import { ANFRAGE_FIRMA_SCHLUESSEL, ANFRAGE_HREF, ANFRAGE_ID } from '@/lib/ki-anfrage';
// Registrierung nur mit Build-Schalter NEXT_PUBLIC_ONECALL_REGISTRATION=1; sonst bleibt «Angebot anfragen» (#anfrage) die Haupthandlung
import { REGISTRIERUNG_AKTIV } from '@/lib/onecall-registrierung';
import { bereinigeAdresse } from '@/lib/demo/eingabe';
import {
    brauchtDunklenGrund,
    dominanteFarbe,
    helligkeit,
    lesbarAuf,
    logoPixel,
    logoSichtbar,
    logoVerlust,
    NEUTRAL_PRIMAER,
    textAuf,
    verlustAuf,
    waehlePlakette,
    type PlakettenArt,
} from '@/lib/demo/farben';
import { bestimmeMarkenfarbe, FARB_GEWICHT_LOGO, type FarbSignal } from '@/lib/demo/markenfarbe';
import { formatiereNummer, pruefeRueckrufNummer } from '@/lib/demo/nummer';
import { begruessungFuer, kannZeilen, rollenZeile, standardAufEnglisch, STANDARD_FAEHIGKEITEN_EN } from '@/lib/demo/begruessung';
import { bindeScan, istAktuell, LEERE_SITZUNG, logosDesScans, neueSitzung, profilPasst, type Sitzung } from '@/lib/demo/sitzung';
import type { PrimaerButton } from '@/lib/demo/zustand';
import {
    ansage,
    dauerAnzeige,
    fehlerMeldung,
    fehlerTitel,
    GRUND_KEINE_RUECKMELDUNG,
    abfrageFertig,
    istEndStatus,
    NACHREICHEN_MAX_MS,
    naechsterZustand,
    primaerButton,
    STATUS_MAX_MS,
    STATUS_TAKT_MS,
    zustandAusStatus,
    type Zustand,
} from '@/lib/demo/zustand';
import { Wissensblick } from './ki-demo/Wissensblick';
import { type AuftragStatus, type Profil, type Sprache, type Stimme } from '@/lib/demo/typen';

/* ------------------------------------------------------------------ */
/* Texte                                                               */
/* ------------------------------------------------------------------ */

const NACH_GESPRAECH =
    'Der kurze Scan ist ein erster Einblick. Fehlende Antworten ergänzen Sie im Kundenportal. Auf Wunsch passen wir Wissen und Gesprächsführung für Sie an.';

/** Clientseitige Kurzmeldungen (Server liefert eigene Klartexte). */
const HINWEIS = {
    url: 'Bitte geben Sie eine gültige Website-Adresse ein, z. B. muster-ag.ch.',
    netz: 'Die Verbindung hat nicht geklappt. Bitte versuchen Sie es gleich nochmals.',
    nummer: 'Bitte geben Sie eine gültige Schweizer oder Liechtensteiner Telefonnummer ein.',
    sonderdienst: 'An Mehrwert- und Sondernummern können wir nicht anrufen.',
    einwilligung: 'Bitte bestätigen Sie, dass Sie den Testanruf erhalten möchten.',
    sicherheit: 'Die Sicherheitsprüfung war nicht erfolgreich. Bitte versuchen Sie es nochmals.',
    wartetAufDaten: 'Wir rufen Sie an, sobald Ihr Assistent bereit ist.',
};

const GRUEN_LEERLAUF = '#4CAF50';

/** Statuszeile, solange der Anruf auf die fertigen Daten wartet */
const BEREIT_ANRUF_FOLGT = 'Anruf startet, sobald Ihr Assistent bereit ist';

/*
 * [08.11.2026] Warum: AUFTRAG-120 (Z2) — auf dem Handy «checkte niemand», was nach dem Scan zu tun ist. Die
 * Aktionskarte sagt mobil in einer Zeile über der Überschrift, wo der Besucher steht. Texte wortgleich aus dem Auftrag.
 * [09.11.2026] Warum: AUFTRAG-121 (K3/K4) — wortgleich K3.3/K3.4: «Testanruf läuft» / «Testanruf beendet» (ohne
 * «… im Telefon unten»: seit AUFTRAG-122 liegt das Telefon mobil als Bühne hinter der Karte, nicht darunter).
 */
const SCHRITT_FUEHRUNG = {
    nummer: 'Nummer eingeben, Testanruf starten',
    laeuft: 'Testanruf läuft',
    beendet: 'Testanruf beendet',
};

/*
 * [09.11.2026] Warum: AUFTRAG-123 (Z5, Texte T4a/T4b/T5/T6 wortgleich vom Manager) — mobil zeigt «bereit» zuerst nur ein
 * Kurzblatt («{Name} ist bereit» / «{Name} soll mich anrufen»); Antippen klappt das Formular aus («Wohin darf {Name}
 * anrufen?»), unter der Sprachwahl nur bei Schweizerdeutsch der Erprobungs-Hinweis. Rückfall ohne Namen wie im Auftrag.
 */
const BEREIT_TEXT = {
    formTitel: (name: string) => (name ? `Wohin darf ${name} anrufen?` : 'Wohin dürfen wir anrufen?'),
    erprobung: 'Schweizerdeutsch ist noch in Erprobung.',
};

/*
 * [09.11.2026] Warum: AUFTRAG-123 (Z2.2/Z2.3) — Luft zwischen Telefon und Blatt (px) und kleinste Skala: darunter blendet das
 * Telefon aus (keine Briefmarke). Z3: Schatten des Blatts nach oben (dunkel kräftiger).
 * [09.11.2026] Warum: AUFTRAG-123b (N1) — Schwelle 0,36 statt 0,32: bei 0,327 (Formular 393×727) und 0,341 (430×739) war das
 * Telefon nur noch ≈ 90 × 190 px gross (Briefmarke, A-123 O3). Firmen-Schritt (390×664: 0,383) und Kurzblätter bleiben sichtbar.
 * [09.11.2026] Warum: AUFTRAG-123c (N7) — Pixel-Schwelle statt Skala: Das Telefon blendet aus, wenn seine SICHTBARE Breite
 * (Grundbreite × Skala) unter 110 px fällt. Unter ≈ 110 px ist der Bildschirminhalt unlesbar (Briefmarke), egal bei welcher Skala;
 * die relative Schwelle liess je nach Grundbreite 91 px sichtbar und 96 px ausgeblendet (A-123b O-b4). Ersetzt TELEFON_MIN_SKALA.
 * AUFTRAG-123c (N6): Füllmodus des Blatts wächst/schrumpft mit derselben Kurve und Dauer wie das Telefon (CSS .telefonHuelle).
 */
const TELEFON_LUFT = 12;
const TELEFON_MIN_BREITE = 110;
const BLATT_KURVE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const BLATT_DAUER = 450;
/** AUFTRAG-123c (N6): animiert wird ein Füll-Wechsel nur so kurz nach einer Eingabe (sonst Layout-Shift ausserhalb des 500-ms-Fensters) */
const BLATT_EINGABE_MS = 50;
const BLATT_SCHATTEN = 'shadow-[0_-12px_40px_-16px_rgba(10,18,10,0.35)] dark:shadow-[0_-12px_40px_-12px_rgba(0,0,0,0.8)]';
const BLATT_TITEL = 'text-[1.375rem] font-bold leading-tight tracking-tight text-text-primary focus:outline-none';
/** [09.11.2026] Warum: AUFTRAG-123b (N4) — Textlink unter der Haupthandlung (zentriert, Trefferfläche 44 px; wie im Firmen-Blatt) */
const BLATT_LINK = 'mx-auto mt-1 flex min-h-[44px] w-fit items-center justify-center px-3 text-sm font-semibold text-text-primary underline underline-offset-2 hover:no-underline';

/** AUFTRAG-120/121: Kompaktmodus nur unterhalb von lg (1024 px); am Desktop bleibt alles wie A-100 */
const MOBIL = '(max-width: 1023px)';
const istMobilJetzt = () => typeof window !== 'undefined' && window.matchMedia(MOBIL).matches;
function mobilAbonnieren(melden: () => void) {
    const mq = window.matchMedia(MOBIL);
    mq.addEventListener('change', melden);
    return () => mq.removeEventListener('change', melden);
}

/** Schritte des Scans im Telefon: Website, Logo, Farbe, Telefon, Öffnungszeiten, Wissen, Assistent */
const SCAN_SCHRITTE = 7;

/* ------------------------------------------------------------------ */
/* Typen der API                                                       */
/* ------------------------------------------------------------------ */

interface LogoVomServer {
    src: string;
    index: number;
    quelle: string;
    format: string | null;
    breite: number | null;
    hoehe: number | null;
    hell: boolean | null;
    transparenz: boolean | null;
    farbe: string | null;
    /** AUFTRAG-096: Hintergrund der Logo-Umgebung auf der Website */
    umgebung?: string | null;
    /** AUFTRAG-096: Inline-SVG ohne eigene Farbe */
    ohneEigeneFarbe?: boolean;
}

/** Antwort von POST /api/demo/scan (Vollscan, direkt) */
interface ScanAntwort {
    scan_id: string;
    profil: Profil;
    assistent_weiblich: boolean;
    logos: LogoVomServer[];
    /** AUFTRAG-096: gewichtete Farbsignale ohne Browser-Logo-Farbe */
    farb_signale?: FarbSignal[];
    funde: { seiten: number; firma: string; telefon: string | null; oeffnungszeiten: string | null; farbe: string | null };
}

interface ProfilAntwort {
    profil: Profil;
    funde?: { telefon: string | null; oeffnungszeiten: string | null; wissen: number };
}

interface GeladenesLogo {
    src: string;
    index: number;
    hell: boolean;
    farbe: string | null;
    breite: number | null;
    hoehe: number | null;
    /** AUFTRAG-096: Plakette hinter dem Logo (Website-Umgebung, Marke, Weiss oder Dunkel) */
    plakette: { art: PlakettenArt; farbe: string };
}

interface Karte {
    scanId: string;
    profil: Profil;
    /**
     * AUFTRAG-098: die drei Fähigkeiten auf Englisch (Karte bei «English»). Standard-
     * Fähigkeiten sofort, sonst null bis zur ersten Wahl von «English» (POST /api/demo/faehigkeiten).
     */
    faehigkeitenEn: string[] | null;
    stimme: Stimme;
    logo: GeladenesLogo | null;
    primaer: string;
}

interface Auftrag {
    id: string;
    dauer_s: number | null;
    zusammenfassung: string | null;
    /** Gespräch beendet, die Zusammenfassung wird noch nachgereicht */
    zusammenfassungFolgt: boolean;
    grund: string | null;
}

interface Chip {
    id: string;
    text: string;
    farbe?: string;
    logoSrc?: string;
    /** Hintergrund der kleinen Logo-Plakette (wie auf der Karte) */
    logoGrund?: string;
    icon?: 'telefon' | 'zeiten' | 'wissen';
}

/* ------------------------------------------------------------------ */
/* Hilfen                                                              */
/* ------------------------------------------------------------------ */

/** fetch mit Wächter gegen ausbleibende Antworten (kein künstliches Warten im Normalfall) */
async function holeMitZeit(url: string, init: RequestInit, zeitMs: number): Promise<Response> {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), zeitMs);
    try {
        return await fetch(url, { ...init, signal: ac.signal });
    } finally {
        clearTimeout(t);
    }
}

function ladeBild(src: string, zeitMs: number): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const t = setTimeout(() => reject(new Error('Zeit')), zeitMs);
        img.onload = () => {
            clearTimeout(t);
            if (img.naturalWidth > 0 || /svg/i.test(src)) resolve(img);
            else reject(new Error('leer'));
        };
        img.onerror = () => {
            clearTimeout(t);
            reject(new Error('Bild'));
        };
        img.decoding = 'async';
        img.src = src;
    });
}

/** Pixel des Logos über Canvas (gleicher Ursprung dank eigenem Proxy); null, wenn nicht lesbar. */
function canvasPixel(img: HTMLImageElement): { px: Uint8ClampedArray; breite: number } | null {
    try {
        const w = img.naturalWidth || 120;
        const h = img.naturalHeight || 60;
        const m = Math.min(1, 160 / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * m));
        canvas.height = Math.max(1, Math.round(h * m));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return { px: ctx.getImageData(0, 0, canvas.width, canvas.height).data, breite: canvas.width };
    } catch {
        return null;
    }
}

/**
 * AUFTRAG-096: Die Karte probiert die geordneten Kandidaten (höchstens 4) der
 * Reihe nach: laden, auf Canvas zeichnen, ≥ 2 % sichtbare Pixel und keine
 * einfarbige Fläche → gültig, sonst nächster. Das deckt alle Formate ab, auch
 * SVG mit CSS-Füllungen, die der Server nicht beurteilen kann. Danach:
 * Markenfarbe aus den Signalen des Servers plus Logo-Farbe (gleiche Regeln wie
 * der Server) und Plakette (Website-Umgebung, Marke, Weiss oder Dunkel).
 */
async function ladeLogo(logos: LogoVomServer[], signale: FarbSignal[]): Promise<{ logo: GeladenesLogo | null; marke: string | null }> {
    const markeOhneLogo = bestimmeMarkenfarbe(signale)?.primaer ?? null;
    for (const l of logos.slice(0, 4)) {
        let img: HTMLImageElement;
        try {
            img = await ladeBild(l.src, 6500);
        } catch {
            continue;
        }
        const raster = canvasPixel(img);
        const px = raster?.px ?? null;
        const stat = px ? logoPixel(px) : null;
        if (stat && !logoSichtbar(stat).ok) continue;
        let { hell, farbe } = l;
        if (px && hell === null) hell = stat!.transparenz && brauchtDunklenGrund(logoVerlust(px, raster!.breite));
        if (px && farbe === null) farbe = dominanteFarbe(px)?.primaer ?? null;
        const marke = bestimmeMarkenfarbe([...signale, ...(farbe ? [{ farbe, gewicht: FARB_GEWICHT_LOGO, quelle: 'logo' as const }] : [])])?.primaer ?? markeOhneLogo;
        const plakette = waehlePlakette({
            umgebung: l.umgebung ?? null,
            // ohne Markenfarbe trägt die Karte das neutrale Blau (helles Logo sitzt dann direkt darauf, wie A-095)
            marke: marke ?? NEUTRAL_PRIMAER,
            hell: !!hell,
            mittel: stat?.mittel ?? null,
            einfarbig: !!stat?.einfarbig,
            ohneEigeneFarbe: !!l.ohneEigeneFarbe,
            verlust: px ? (grund) => verlustAuf(px, grund, raster!.breite).anteil : undefined,
        });
        return {
            logo: { src: l.src, index: l.index, hell: !!hell, farbe, breite: img.naturalWidth || l.breite, hoehe: img.naturalHeight || l.hoehe, plakette },
            marke,
        };
    }
    return { logo: null, marke: markeOhneLogo };
}

// [10.12.2026] Gleiche Bereinigung wie der Server (lib/demo/eingabe.ts): Bei «https:/firma.ch» stand
// sonst «https» als Host im Telefon, bis der Scan antwortete.
function hostVon(eingabe: string): string {
    try {
        const s = bereinigeAdresse(eingabe);
        if (s) return new URL(s).hostname.replace(/^www\./, '');
    } catch {
        // unlesbare Eingabe: unten so anzeigen, wie sie getippt wurde
    }
    return eingabe.trim();
}

/** Getestete Firma für das Anfrage-Formular merken (sessionStorage, nur dort; nie in einem Link) */
function anfrageFirmaMerken(firma: string | undefined) {
    const f = (firma ?? '').trim();
    try {
        if (f) window.sessionStorage.setItem(ANFRAGE_FIRMA_SCHLUESSEL, f);
    } catch {
        // sessionStorage gesperrt: Formular öffnet ohne Vorbelegung
    }
}

function kurz(text: string, max: number): string {
    return text.length > max ? text.slice(0, max - 1).replace(/[\s,;–-]+$/, '') + '…' : text;
}

/* ------------------------------------------------------------------ */
/* Primär-Button                                                       */
/* ------------------------------------------------------------------ */

function KnopfSymbol({ symbol }: { symbol: ReturnType<typeof primaerButton>['symbol'] }) {
    switch (symbol) {
        case 'pfeil':
            return <ArrowRight className="w-5 h-5" aria-hidden="true" />;
        case 'spinner':
            return <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />;
        case 'telefon':
            return <PhoneCall className="w-5 h-5" aria-hidden="true" />;
        case 'puls':
            return <span className={styles.puls} aria-hidden="true" />;
        case 'klingeln':
            return <Phone className={`w-5 h-5 ${styles.klingeln}`} aria-hidden="true" />;
        case 'welle':
            return (
                <span className={styles.knopfWelle} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                </span>
            );
        case 'neu':
            return <RotateCcw className="w-5 h-5" aria-hidden="true" />;
    }
}

const KNOPF_BASIS =
    // Höhe aus Polsterung + Zeilenhöhe (56 px), nicht aus min-height: globals.css setzt mobil min-height:44px auf alle Buttons
    'w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl text-[1.1875rem] font-bold leading-6 text-center focus-visible:outline-2 focus-visible:outline-offset-2';

function PrimaerKnopf({
    zustand,
    name,
    type,
    onClick,
    id,
    zweizeilig = false,
    gesperrt = false,
    haupt = false,
    ueberschreibung,
}: {
    /** Text, Symbol oder Sperre abweichend vom Zustand (z. B. «Anruf folgt gleich …» während des Scans) */
    ueberschreibung?: Partial<PrimaerButton>;
    zustand: Zustand;
    name: string;
    type: 'submit' | 'button';
    onClick?: () => void;
    id?: string;
    zweizeilig?: boolean;
    /** AUFTRAG-103: nach 429 (Limit) gesperrt — kein weiterer Versuch aus dieser Seite */
    gesperrt?: boolean;
    /** AUFTRAG-123 (Z3): Haupthandlung des Blatts (nur mobil; Messpunkt data-blatt-haupt) */
    haupt?: boolean;
}) {
    const b = { ...primaerButton(zustand, name), ...ueberschreibung };
    const deaktiviert = b.deaktiviert || gesperrt;
    const farbe =
        b.art === 'verbunden'
            ? 'bg-[#1f7a35] text-white shadow-lg shadow-[#1f7a35]/30'
            : b.art === 'sekundaer'
              ? 'border-2 border-border bg-transparent text-text-primary hover:border-primary'
              : 'bg-primary text-white shadow-lg shadow-primary/25 hover:bg-primary-hover';
    return (
        <button
            id={id}
            type={type}
            onClick={onClick}
            disabled={deaktiviert}
            aria-disabled={deaktiviert || undefined}
            data-zustand={zustand}
            data-gesperrt={gesperrt ? 'true' : undefined}
            data-blatt-haupt={haupt ? '' : undefined}
            className={`${styles.knopf} ${KNOPF_BASIS} ${farbe} ${zustand === 'wartend' ? styles.knopfWartet : ''} ${zweizeilig ? 'h-[4.75rem] sm:h-auto' : ''} ${gesperrt ? 'opacity-50 shadow-none' : ''} disabled:cursor-default`}
        >
            <KnopfSymbol symbol={b.symbol} />
            <span key={`${zustand}-${b.text}`} className={styles.knopfText}>
                {b.text}
            </span>
        </button>
    );
}

/* ------------------------------------------------------------------ */
/* Komponente                                                          */
/* ------------------------------------------------------------------ */

export function KiDemo({ children, turnstileSiteKey, begruessungNachStimme = false }: { children: ReactNode; turnstileSiteKey?: string; begruessungNachStimme?: boolean }) {
    const [zustand, setZustand] = useState<Zustand>('eingabe');
    const [eingabe, setEingabe] = useState('');
    const [host, setHost] = useState('');
    const [scanFehler, setScanFehler] = useState<string | null>(null);
    const [schritte, setSchritte] = useState<SchrittAnzeige[]>([]);
    const [chips, setChips] = useState<Chip[]>([]);
    const [welleFarbe, setWelleFarbe] = useState(GRUEN_LEERLAUF);
    const [karte, setKarte] = useState<Karte | null>(null);

    // Sprache der aktuellen telefonischen OneCall-Demo beibehalten.
    const [sprache, setSprache] = useState<Sprache>('dialekt_auto');
    const [vorwahl, setVorwahl] = useState<'+41' | '+423'>('+41');
    const [nummer, setNummer] = useState('');
    const [einwilligung, setEinwilligung] = useState(false);
    const [honigtopf, setHonigtopf] = useState('');
    const [formFehler, setFormFehler] = useState<string | null>(null);
    const [auftrag, setAuftrag] = useState<Auftrag | null>(null);
    const [verbundenSeit, setVerbundenSeit] = useState<number | null>(null);
    const [jetzt, setJetzt] = useState(0);
    // AUFTRAG-103: nach 429 bleibt der jeweilige Button gesperrt (Server-Klartext bleibt stehen, kein Neuversuch)
    const [scanGesperrt, setScanGesperrt] = useState(false);
    const [anrufSperre, setAnrufSperre] = useState<string | null>(null);
    /*
     * Turnstile: ein explizites Widget für den Scan (nur in «eingabe», Aktion onecall_scan) und eines für den Anruf (während
     * Scan/«bereit», frisches Token, Aktion onecall_call). Ohne Site-Key kein Token und kein Start (kein Umgehen).
     */
    const [scanAusstehend, setScanAusstehend] = useState(false);
    // Anruf angefordert (Nummer + Einwilligung geprüft); startet, sobald Daten und Token da sind
    const [wunsch, setWunsch] = useState<{ e164: string } | null>(null);
    const anrufInFlug = useRef(false);
    const karteRef = useRef<Karte | null>(null);

    // AUFTRAG-102: Sitzung (Lauf + Scan-Kennung) — Logo, Farben und Profil gehören immer zum laufenden Scan
    const sitzungRef = useRef<Sitzung>(LEERE_SITZUNG);
    const eingabeRef = useRef<HTMLInputElement>(null);
    const telefonRef = useRef<HTMLDivElement>(null);
    const buehneRef = useRef<HTMLDivElement>(null);
    const aktionRef = useRef<HTMLElement>(null);
    // AUFTRAG-122 (S7): mobil nach dem Anruf-Knopf Fokus auf die Karte, sobald sie wieder gerendert ist
    const fokusNachAnruf = useRef(false);
    const [aktionMin, setAktionMin] = useState(0);

    /*
     * AUFTRAG-100/121: Kompaktmodus (Handy) ab dem Scan. Hier oben definiert, weil die Turnstile-Widgets davon abhängen
     * (kleine Widget-Grösse mobil).
     */
    const istMobil = useSyncExternalStore(mobilAbonnieren, istMobilJetzt, () => false);
    const kompakt = istMobil && zustand !== 'eingabe';
    const sicherheitSchluessel = istMobil ? 'kompakt' : '';
    const scanSicherheit = useTurnstile(turnstileSiteKey, TURNSTILE_AKTION.scan, !!turnstileSiteKey && zustand === 'eingabe', sicherheitSchluessel);
    const anrufFormularDa = (zustand === 'scan' || zustand === 'bereit') && !anrufSperre;
    const anrufSicherheit = useTurnstile(turnstileSiteKey, TURNSTILE_AKTION.anruf, !!turnstileSiteKey && anrufFormularDa, sicherheitSchluessel);

    const name = karte?.profil.assistent_name ?? '';
    karteRef.current = karte;

    /* ---------- Scan ---------- */

    const setzeSchritt = useCallback((s: SchrittAnzeige) => {
        setSchritte((liste) => {
            const i = liste.findIndex((x) => x.id === s.id);
            if (i < 0) return [...liste, s];
            const neu = [...liste];
            neu[i] = s;
            return neu;
        });
    }, []);

    /**
     * Scan: EINE Anfrage POST /api/demo/scan {url, turnstile} liefert den Vollscan direkt. Danach laufen
     * /api/demo/profil und die Logo-Arbeit parallel (kein Schritt wartet auf den anderen, keine Pausen);
     * die Karte ist bereit, sobald das Profil da ist. Das Logo blockiert nichts und ergänzt die Karte, wenn es fertig ist.
     */
    const loslegen = useCallback(
        async (token: string) => {
            const wert = eingabe.trim();
            const neu = neueSitzung(sitzungRef.current);
            sitzungRef.current = neu;
            const lauf = neu.lauf;
            const h = hostVon(wert);
            setScanFehler(null);
            setChips([]);
            setKarte(null);
            setAuftrag(null);
            setFormFehler(null);
            setWunsch(null);
            anrufInFlug.current = false;
            setHost(h);
            setWelleFarbe(GRUEN_LEERLAUF);
            setSchritte([{ id: 'website', titel: 'Website wird gelesen …', detail: h, status: 'laeuft' }]);
            setZustand('scan');

            // Fehler (auch 422 Inhaltsfilter): Meldung unter dem URL-Feld, zurück zur Eingabe; das Feld behält den Wert
            const zurueckZurEingabe = (text: string) => {
                setScanFehler(text);
                setSchritte([]);
                setWunsch(null);
                setZustand('eingabe');
                setTimeout(() => eingabeRef.current?.focus(), 0);
            };

            let scan: ScanAntwort;
            try {
                const res = await holeMitZeit(
                    '/api/demo/scan',
                    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(scanAnfrage(wert, token)) },
                    SCAN_ZEIT_MS,
                );
                const daten = await res.json().catch(() => ({}));
                if (!istAktuell(sitzungRef.current, lauf)) return;
                if (!res.ok) {
                    // AUFTRAG-103: Limit erreicht → Button bleibt gesperrt, kein Neuversuch
                    if (res.status === 429) setScanGesperrt(true);
                    zurueckZurEingabe(typeof daten.fehler === 'string' ? daten.fehler : istSicherheitsFehler(res.status) ? HINWEIS.sicherheit : HINWEIS.netz);
                    return;
                }
                scan = daten as ScanAntwort;
            } catch {
                if (!istAktuell(sitzungRef.current, lauf)) return;
                zurueckZurEingabe(HINWEIS.netz);
                return;
            }
            // AUFTRAG-102: Scan-Kennung an diesen Lauf binden; ab jetzt zählt nur noch, was zu ihr gehört
            const gebunden = bindeScan(sitzungRef.current, lauf, scan.scan_id);
            if (!gebunden || !scan.profil) {
                if (sitzungRef.current.lauf !== lauf) return;
                zurueckZurEingabe(HINWEIS.netz);
                return;
            }
            sitzungRef.current = gebunden;
            const scanId = scan.scan_id;
            const aktuell = () => istAktuell(sitzungRef.current, lauf, scanId);

            // Sofort sichtbar: gelesene Seiten, Telefon, Öffnungszeiten; Logo und Wissen laufen noch
            const seiten = scan.funde?.seiten ?? 1;
            const tel = scan.funde?.telefon ?? null;
            const zeiten = scan.funde?.oeffnungszeiten ?? null;
            const markeVorab = bestimmeMarkenfarbe(scan.farb_signale ?? [])?.primaer ?? scan.funde?.farbe ?? scan.profil.farben?.primaer ?? null;
            setSchritte([
                { id: 'website', titel: 'Website gelesen', detail: `${h} · ${seiten} ${seiten === 1 ? 'Seite' : 'Seiten'}`, status: 'ok' },
                { id: 'logo', titel: 'Logo wird geprüft …', status: 'laeuft' },
                markeVorab ? { id: 'farbe', titel: `Markenfarbe ${markeVorab}`, status: 'ok', farbe: markeVorab } : { id: 'farbe', titel: 'Markenfarbe wird bestimmt …', status: 'laeuft' },
                tel ? { id: 'telefon', titel: `Telefon ${tel}`, status: 'ok' } : { id: 'telefon', titel: 'Keine Telefonnummer gefunden', status: 'leer' },
                zeiten ? { id: 'zeiten', titel: `Öffnungszeiten ${kurz(zeiten, 60)}`, status: 'ok' } : { id: 'zeiten', titel: 'Keine Öffnungszeiten gefunden', status: 'leer' },
                { id: 'wissen', titel: 'Wissen wird aufgebaut …', status: 'laeuft' },
            ]);
            setChips([
                ...(markeVorab ? [{ id: 'farbe', text: markeVorab, farbe: markeVorab }] : []),
                ...(tel ? [{ id: 'telefon', text: 'Telefon', icon: 'telefon' as const }] : []),
                ...(zeiten ? [{ id: 'zeiten', text: 'Öffnungszeiten', icon: 'zeiten' as const }] : []),
            ]);
            if (markeVorab) setWelleFarbe(markeVorab);

            // Gemeinsamer Stand beider parallelen Arbeiten
            const stand: { profil: ProfilAntwort | null; logo: GeladenesLogo | null; marke: string | null; logoFertig: boolean } = {
                profil: null,
                logo: null,
                marke: markeVorab,
                logoFertig: false,
            };
            const farbeFinal = () => stand.marke ?? scan.funde?.farbe ?? scan.profil.farben?.primaer ?? null;
            const baueKarte = (): Karte | null => {
                if (!stand.profil) return null;
                const p = stand.profil.profil;
                const stimme: Stimme = p.stimme ?? (scan.assistent_weiblich ? 'weiblich' : 'maennlich');
                return { scanId, profil: p, faehigkeitenEn: standardAufEnglisch(p.faehigkeiten), stimme, logo: stand.logo, primaer: farbeFinal() ?? NEUTRAL_PRIMAER };
            };

            const logoFertigMelden = () => {
                if (!aktuell()) return;
                const { logo } = stand;
                setzeSchritt(
                    logo
                        ? { id: 'logo', titel: 'Logo gefunden', status: 'ok', logoSrc: logo.src, logoGrund: logo.plakette.farbe }
                        : { id: 'logo', titel: 'Kein Logo gefunden', detail: 'Die Karte zeigt die Initiale', status: 'leer' },
                );
                if (logo) setChips((c) => [{ id: 'logo', text: 'Logo', logoSrc: logo.src, logoGrund: logo.plakette.farbe }, ...c.filter((x) => x.id !== 'logo')]);
                const farbe = farbeFinal();
                if (farbe) {
                    setWelleFarbe(farbe);
                    setzeSchritt({ id: 'farbe', titel: `Markenfarbe ${farbe}`, status: 'ok', farbe });
                    setChips((c) => [...c.filter((x) => x.id !== 'farbe'), { id: 'farbe', text: farbe, farbe }]);
                } else {
                    setWelleFarbe(NEUTRAL_PRIMAER);
                    setzeSchritt({ id: 'farbe', titel: 'Keine Markenfarbe gefunden', detail: 'Die Karte nutzt ein neutrales Blau', status: 'leer' });
                }
                // Ist die Karte schon da, ergänzt das Logo sie nachträglich (ohne den Ablauf zu verzögern)
                setKarte((k) => (k && k.scanId === scanId ? { ...k, logo: stand.logo, primaer: farbe ?? NEUTRAL_PRIMAER } : k));
            };

            const profilFertigMelden = () => {
                if (!aktuell() || !stand.profil) return;
                const profil = stand.profil;
                const p = profil.profil;
                const anzahl = p.wissen.length;
                setzeSchritt({ id: 'wissen', titel: `${anzahl} Wissenseinträge`, detail: 'aus Ihrer Website', status: 'ok' });
                setChips((c) => [...c.filter((x) => x.id !== 'wissen'), { id: 'wissen', text: `Wissen: ${anzahl} Einträge`, icon: 'wissen' }]);
                // Die KI findet manchmal Telefon/Zeiten, die die Regeln verpasst haben
                if (!tel && profil.funde?.telefon) {
                    setzeSchritt({ id: 'telefon', titel: `Telefon ${profil.funde.telefon}`, status: 'ok' });
                    setChips((c) => [...c.filter((x) => x.id !== 'telefon'), { id: 'telefon', text: 'Telefon', icon: 'telefon' }]);
                }
                if (!zeiten && profil.funde?.oeffnungszeiten) {
                    setzeSchritt({ id: 'zeiten', titel: `Öffnungszeiten ${kurz(profil.funde.oeffnungszeiten, 60)}`, status: 'ok' });
                }
                const k = baueKarte();
                if (!k) return;
                setzeSchritt({ id: 'assistent', titel: `${p.assistent_name} ist bereit`, status: 'ok' });
                setKarte(k);
                setZustand('bereit');
            };

            // KI-Profil (nur mit derselben scan_id) und Logo laufen parallel; Ausfall des Profils fällt auf das Scan-Profil zurück
            void holeMitZeit(
                '/api/demo/profil',
                { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scan_id: scanId }) },
                PROFIL_ZEIT_MS,
            )
                .then((r) => (r.ok ? r.json() : null))
                .then((d) => (d && d.profil && profilPasst(sitzungRef.current, lauf, d) ? (d as ProfilAntwort) : { profil: scan.profil }))
                .catch(() => ({ profil: scan.profil }))
                .then((profil: ProfilAntwort) => {
                    stand.profil = profil;
                    profilFertigMelden();
                });
            // nur Logos mit dieser Scan-Kennung im Pfad (/api/demo/bild/<scan_id>/<n>)
            void ladeLogo(logosDesScans(scan.logos, scanId), scan.farb_signale ?? [])
                .catch(() => ({ logo: null, marke: markeVorab }))
                .then(({ logo, marke }) => {
                    stand.logo = logo;
                    stand.marke = marke ?? markeVorab;
                    stand.logoFertig = true;
                    logoFertigMelden();
                });
        },
        [eingabe, setzeSchritt],
    );

    /** Klick auf «Website scannen»: prüft die Adresse und startet mit dem Scan-Token (wartet kurz, falls die Prüfung noch läuft) */
    const starteScan = (e: FormEvent) => {
        e.preventDefault();
        if (zustand !== 'eingabe' || scanGesperrt) return;
        const wert = eingabe.trim();
        if (!wert || wert.length > 300 || !/\.[a-z]{2,}/i.test(wert)) {
            setScanFehler(HINWEIS.url);
            eingabeRef.current?.focus();
            return;
        }
        if (!turnstileSiteKey) {
            // ohne Konfiguration gibt es keinen Test (kein Umgehen)
            setScanFehler(SICHERHEIT_TEXT.nichtVerfuegbar);
            return;
        }
        setScanFehler(null);
        if (scanSicherheit.status === 'fehler') scanSicherheit.neu();
        setScanAusstehend(true);
    };
    // Scan startet, sobald ein gültiges Token da ist (meist sofort); schlägt die Prüfung fehl, endet das Warten mit Hinweis
    useEffect(() => {
        if (!scanAusstehend) return;
        if (zustand !== 'eingabe') {
            setScanAusstehend(false);
            return;
        }
        if (scanSicherheit.status === 'fehler') {
            setScanAusstehend(false);
            return;
        }
        if (!scanSicherheit.token) return;
        const t = scanSicherheit.verbrauche();
        setScanAusstehend(false);
        if (t) void loslegen(t);
    }, [scanAusstehend, zustand, scanSicherheit, loslegen]);



    // AUFTRAG-098: Fähigkeiten auf Englisch erst bei der ersten Wahl von «English» übersetzen (einmal je Scan)
    const enAngefragt = useRef<string | null>(null);
    const enScanId = sprache === 'englisch' && karte && karte.faehigkeitenEn === null ? karte.scanId : null;
    useEffect(() => {
        if (!enScanId || enAngefragt.current === enScanId) return;
        enAngefragt.current = enScanId;
        const setzen = (liste: string[]) => setKarte((k) => (k && k.scanId === enScanId ? { ...k, faehigkeitenEn: liste } : k));
        fetch('/api/demo/faehigkeiten', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scan_id: enScanId }) })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => setzen(Array.isArray(d?.faehigkeiten_en) && d.faehigkeiten_en.length === 3 ? d.faehigkeiten_en : [...STANDARD_FAEHIGKEITEN_EN]))
            .catch(() => setzen([...STANDARD_FAEHIGKEITEN_EN]));
    }, [enScanId]);

    /*
     * AUFTRAG-100: Mobil kein automatischer Sprung zum Telefon mehr. Ist das
     * Telefon ausserhalb des Bildes, zeigt eine kompakte Statuszeile oben
     * (unter dem Header) Schritt und Fund; Antippen springt zum Telefon.
     * Desktop: Das Telefon läuft ab lg mit (position: sticky, siehe CSS).
     */
    /*
     * [09.11.2026] Warum: AUFTRAG-122 Telefon als Bühne, Karte darüber — das Telefon ist mobil wieder immer gerendert
     * (A-121 hatte es im Kompaktmodus weggelassen) und wird wieder beobachtet; im Kompaktmodus steht die Statuszeile
     * trotzdem immer (siehe statusSichtbar). (istMobil/kompakt: oben bei den Zuständen.)
     */
    /*
     * [09.11.2026] Warum: AUFTRAG-123 (Z1.1) — die Statuszeile gilt mobil wieder nur, wenn das Telefon (die Bühne) nicht im
     * Bild ist. `kompakt` in der Messung: beim Wechsel in den Kompaktmodus ändert sich das ganze Layout; bis die neue
     * Beobachtung (Effekt mit Abhängigkeit kompakt) gemeldet hat, gilt die alte Messung nicht (sonst blitzt die Zeile auf).
     */
    const [sicht, setSicht] = useState({ telefon: true, oben: false, buehne: true, kompakt: false });
    useEffect(() => {
        const tel = telefonRef.current;
        const buehne = buehneRef.current;
        // AUFTRAG-121 (K2): die Bühne wird immer beobachtet (Statuszeile weg ausserhalb der Demo)
        if (!buehne || typeof IntersectionObserver === 'undefined') return;
        // Header mobil: 64 px + 16 px Abstand oben
        const rand = '-80px 0px 0px 0px';
        const ioTel = new IntersectionObserver(
            ([e]) => {
                const oberkante = e.rootBounds?.top ?? 80;
                const telefon = e.intersectionRatio >= 0.35;
                const oben = e.boundingClientRect.top < oberkante;
                // nur neu zeichnen, wenn sich etwas ändert
                setSicht((s) => (s.telefon === telefon && s.oben === oben && s.kompakt === kompakt ? s : { ...s, telefon, oben, kompakt }));
            },
            { rootMargin: rand, threshold: [0, 0.2, 0.35, 0.5, 0.75, 1] },
        );
        const ioBuehne = new IntersectionObserver(([e]) => setSicht((s) => (s.buehne === e.isIntersecting ? s : { ...s, buehne: e.isIntersecting })), { rootMargin: rand });
        if (tel) ioTel.observe(tel);
        ioBuehne.observe(buehne);
        return () => {
            ioTel.disconnect();
            ioBuehne.disconnect();
        };
    }, [kompakt]);

    const zumTelefon = () => {
        const el = telefonRef.current;
        if (!el) return;
        const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: ruhig ? 'auto' : 'smooth', block: 'start' });
        el.focus({ preventScroll: true });
    };

    // Aktionskarte wächst nur: die grösste bisher gemessene Höhe bleibt als Mindesthöhe
    const aktionSichtbar = zustand !== 'eingabe';
    useEffect(() => {
        const el = aktionRef.current;
        if (!aktionSichtbar || !el || typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver((eintraege) => {
            // AUFTRAG-121 (K3): mobil hat die Karte eine feste Höhe (Fenster) — dort keine Mindesthöhe festhalten
            if (istMobilJetzt()) return;
            const h = Math.round(eintraege[0]?.borderBoxSize?.[0]?.blockSize ?? el.getBoundingClientRect().height);
            // Ausreisser (z. B. Ganzseiten-Screenshot mit riesigem Viewport) nicht festhalten
            if (h > window.innerHeight * 2.5 && h > 1400) return;
            setAktionMin((m) => (h > m ? h : m));
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, [aktionSichtbar]);

    /*
     * AUFTRAG-121 (K3.4): «Mehr anzeigen» nur, wenn die Zusammenfassung mehr als acht Zeilen hat (gemessen am
     * gekürzten Absatz). Neuer Anruf → wieder zu.
     */
    const [mehrOffen, setMehrOffen] = useState(false);
    const [zfLang, setZfLang] = useState(false);
    const zfRef = useRef<HTMLParagraphElement>(null);
    // AUFTRAG-123c (N6): Kasten der Zusammenfassung (Schattenrand im Füllmodus)
    const zfKastenRef = useRef<HTMLDivElement>(null);

    const andereWebsite = () => {
        // neuer Lauf: verspätete Antworten des bisherigen Scans werden verworfen
        sitzungRef.current = neueSitzung(sitzungRef.current);
        setAktionMin(0);
        setMehrOffen(false);
        setZustand('eingabe');
        setNummer('');
        setEinwilligung(false);
        setKarte(null);
        setAuftrag(null);
        setChips([]);
        setSchritte([]);
        setFormFehler(null);
        setVerbundenSeit(null);
        setWelleFarbe(GRUEN_LEERLAUF);
        setWunsch(null);
        setScanAusstehend(false);
        setScanFehler(null);
        anrufInFlug.current = false;
        setTimeout(() => {
            eingabeRef.current?.focus();
            eingabeRef.current?.select();
        }, 0);
    };

    /* ---------- Anruf ---------- */

    /*
     * Klick auf «Jetzt KI-Anruf erhalten»: prüft Nummer und ausdrückliche Einwilligung und merkt den Wunsch vor. Der Anruf
     * selbst startet im Effekt unten, sobald die Daten fertig sind UND ein frisches Token «onecall_call» da ist — schon
     * während des Scans eingebbar, nie allein durch die URL-Eingabe.
     */
    const starteAnruf = (e: FormEvent) => {
        e.preventDefault();
        if ((zustand !== 'scan' && zustand !== 'bereit') || anrufSperre || wunsch) return;
        setFormFehler(null);
        const pruefung = pruefeRueckrufNummer(nummer, vorwahl);
        if (!pruefung.ok) {
            setFormFehler(pruefung.grund === 'sonderdienst' ? HINWEIS.sonderdienst : HINWEIS.nummer);
            document.getElementById('ki-demo-nummer')?.focus();
            return;
        }
        if (!einwilligung) {
            setFormFehler(HINWEIS.einwilligung);
            document.getElementById('ki-demo-einwilligung')?.focus();
            return;
        }
        if (!turnstileSiteKey) {
            setFormFehler(SICHERHEIT_TEXT.nichtVerfuegbar);
            return;
        }
        if (anrufSicherheit.status === 'fehler') anrufSicherheit.neu();
        setWunsch({ e164: pruefung.e164 });
    };

    /** Wunsch zurücknehmen (solange der Anruf noch nicht angelegt ist) */
    const wunschAbbrechen = () => {
        setWunsch(null);
        anrufInFlug.current = false;
    };

    // Schlägt die Sicherheitsprüfung fehl, endet das Warten mit Hinweis (Wunsch wird zurückgenommen, «Erneut prüfen» im Formular)
    useEffect(() => {
        if (wunsch && anrufSicherheit.status === 'fehler') {
            setWunsch(null);
            setFormFehler(SICHERHEIT_TEXT.fehler);
        }
    }, [wunsch, anrufSicherheit.status]);

    const sendeAnruf = useCallback(
        async (k: Karte, e164: string) => {
            const token = anrufSicherheit.verbrauche();
            if (!token) {
                anrufInFlug.current = false;
                return;
            }
            // Sofortige Rückmeldung: Telefon und Button zeigen den Wartezustand, solange der Auftrag angelegt wird
            setZustand('wartend');
            // AUFTRAG-121 (K7): mobil Fokus auf die Karte, sobald sie wieder da ist (Ende, Fehler)
            if (istMobilJetzt()) fokusNachAnruf.current = true;
            const zurueck = (text: string) => {
                anrufInFlug.current = false;
                setWunsch(null);
                setZustand('bereit');
                setFormFehler(text);
            };
            try {
                const res = await fetch('/api/demo/anruf', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(
                        anrufNutzlast({
                            scanId: k.scanId,
                            e164,
                            sprache,
                            honigtopf,
                            primaer: k.primaer,
                            sekundaer: k.profil.farben?.sekundaer ?? helligkeit(k.primaer, -0.18),
                            logoIndex: k.logo?.index ?? null,
                            token,
                        }),
                    ),
                });
                const daten = await res.json().catch(() => ({}));
                if (res.status !== 201 || typeof daten.id !== 'string') {
                    const text = typeof daten.fehler === 'string' ? daten.fehler : istSicherheitsFehler(res.status) ? HINWEIS.sicherheit : HINWEIS.netz;
                    // AUFTRAG-103: 429 (Limit) zeigt den Server-Klartext und sperrt den Button — kein automatischer Neuversuch
                    if (res.status === 429) setAnrufSperre(text);
                    zurueck(text);
                    return;
                }
                setWunsch(null);
                setAuftrag({ id: daten.id, dauer_s: null, zusammenfassung: null, zusammenfassungFolgt: false, grund: null });
            } catch {
                zurueck(HINWEIS.netz);
            }
        },
        [anrufSicherheit, sprache, honigtopf],
    );

    // Start nur mit Nummer + Einwilligung (Wunsch), fertigen Daten (Karte, «bereit») und frischem Token
    useEffect(() => {
        if (!wunsch || !karte) return;
        const ok = anrufErlaubt({
            nummerOk: !!wunsch.e164,
            einwilligung,
            token: anrufSicherheit.token,
            datenBereit: zustand === 'bereit',
            gesperrt: !!anrufSperre,
            laeuft: anrufInFlug.current,
        });
        if (!ok) return;
        anrufInFlug.current = true;
        void sendeAnruf(karte, wunsch.e164);
    }, [wunsch, karte, einwilligung, anrufSicherheit.token, zustand, anrufSperre, sendeAnruf]);

    /*
     * Status-Polling (AUFTRAG-098, sparsam für Netlify Free): alle 4 s bis zum
     * Endzustand, danach keine Abfrage mehr (fehlt nach «beendet» noch die
     * Zusammenfassung: höchstens 90 s weiter, siehe abfrageFertig). Bei verdecktem Tab (Besucher am
     * Telefon, anderer Tab) Pause; beim Zurückkommen sofort eine Abfrage. Nach
     * 20 Minuten ohne Endzustand Schluss: Hinweis «Keine Rückmeldung» mit
     * «Nochmals versuchen» (kein totes Ende).
     */
    const auftragId = auftrag?.id;
    useEffect(() => {
        if (!auftragId) return;
        let aktiv = true;
        let fertig = false;
        let laeuft = false;
        const start = Date.now();
        // erstes «beendet» in diesem Browser (Frist für eine nachgereichte Zusammenfassung)
        let endeSeit: number | null = null;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const verdeckt = () => document.visibilityState === 'hidden';
        const planen = () => {
            clearTimeout(timer);
            timer = undefined;
            // Beim Wählen rasch aktualisieren. Danach wieder im normalen Takt abfragen.
            const takt = Date.now() - start < 25_000 ? 1_500 : STATUS_TAKT_MS;
            if (aktiv && !fertig && !verdeckt()) timer = setTimeout(abfragen, takt);
        };
        const abfragen = async () => {
            if (!aktiv || fertig || laeuft) return;
            laeuft = true;
            try {
                const res = await fetch(`/api/demo/auftraege/${auftragId}`, { cache: 'no-store' });
                if (res.ok) {
                    const d = (await res.json()) as { id: string; status: AuftragStatus; dauer_s: number | null; zusammenfassung: string | null; grund?: string | null };
                    if (!aktiv) return;
                    const neu = zustandAusStatus(d.status);
                    if (neu === 'verbunden') {
                        const t = Date.now();
                        setVerbundenSeit((v) => v ?? t);
                        setJetzt(t);
                    }
                    if (istEndStatus(d.status)) endeSeit ??= Date.now();
                    fertig = abfrageFertig(d.status, d.zusammenfassung, endeSeit === null ? 0 : Date.now() - endeSeit);
                    const folgt = endeSeit !== null && !fertig;
                    setZustand((alt) => naechsterZustand(alt, neu));
                    setAuftrag((a) => (a && a.id === d.id ? { ...a, dauer_s: d.dauer_s, zusammenfassung: d.zusammenfassung, zusammenfassungFolgt: folgt, grund: d.grund ?? null } : a));
                }
            } catch {
                /* nächster Versuch */
            } finally {
                laeuft = false;
            }
            // Netz weg nach dem Ende: auch dann nicht länger als die Frist auf die Zusammenfassung warten
            if (aktiv && !fertig && endeSeit !== null && Date.now() - endeSeit >= NACHREICHEN_MAX_MS) {
                fertig = true;
                setAuftrag((a) => (a && a.id === auftragId ? { ...a, zusammenfassungFolgt: false } : a));
            }
            if (aktiv && !fertig && endeSeit === null && Date.now() - start > STATUS_MAX_MS) {
                fertig = true;
                setAuftrag((a) => (a && a.id === auftragId ? { ...a, grund: GRUND_KEINE_RUECKMELDUNG } : a));
                setZustand('fehler');
            }
            planen();
        };
        const sichtbarkeit = () => {
            if (verdeckt()) {
                clearTimeout(timer);
                timer = undefined;
            } else if (!laeuft) {
                clearTimeout(timer);
                void abfragen();
            }
        };
        document.addEventListener('visibilitychange', sichtbarkeit);
        planen();
        return () => {
            aktiv = false;
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', sichtbarkeit);
        };
    }, [auftragId]);

    // Gesprächsdauer zählen, solange verbunden (Start = erster «verbunden»-Status im Polling)
    useEffect(() => {
        if (zustand !== 'verbunden') return;
        const t = setInterval(() => setJetzt(Date.now()), 1000);
        return () => clearInterval(t);
    }, [zustand]);

    const nochmals = () => {
        setMehrOffen(false);
        setAuftrag(null);
        setVerbundenSeit(null);
        setEinwilligung(false);
        setFormFehler(null);
        setWunsch(null);
        anrufInFlug.current = false;
        setZustand('bereit');
    };

    /* ---------- Darstellung ---------- */

    const kartenAnzeige: KartenAnzeige | null = useMemo(() => {
        if (!karte) return null;
        const p = karte.profil;
        const primaer = karte.primaer;
        const englisch = sprache === 'englisch';
        // Firmenname aus dem Scan (Rollenzeile ab 40 Zeichen gekürzt, Titel voll); ohne Namen neutral
        const neutral = englisch ? 'your company' : 'Ihrer Firma';
        const sprech = p.firma?.trim() ? p.firma.trim() : null;
        const rollenFirma = sprech ?? neutral;
        return {
            name: p.assistent_name,
            // AUFTRAG-098: bei «English» Karte auf Englisch («AI phone assistant of FIRMA»)
            rollenZeile: rollenZeile(karte.stimme, sprache, kurz(rollenFirma, 40)),
            rollenTitel: rollenZeile(karte.stimme, sprache, rollenFirma),
            lang: englisch ? ('en' as const) : ('de' as const),
            firma: sprech ?? (englisch ? 'Your company' : 'Ihre Firma'),
            website: p.website.replace(/^https?:\/\//, '').replace(/\/$/, ''),
            // AUFTRAG-102: «Kennt Ansprechpersonen» nur, wenn auf der Website Personen gefunden wurden
            kann: kannZeilen(englisch ? karte.faehigkeitenEn : p.faehigkeiten, p.personen?.length ?? 0, englisch),
            logo: karte.logo ? { src: karte.logo.src, grund: karte.logo.plakette.art, farbe: karte.logo.plakette.art === 'marke' ? primaer : karte.logo.plakette.farbe, breite: karte.logo.breite, hoehe: karte.logo.hoehe } : null,
            primaer,
            tief: helligkeit(primaer, -0.16),
            text: textAuf(primaer),
            akzentHell: lesbarAuf(primaer, '#F5F6F7', 3),
            akzentDunkel: lesbarAuf(primaer, '#0F1216', 3),
            begruessung: begruessungFuer(sprache, p.assistent_name, sprech ?? neutral, karte.stimme, begruessungNachStimme),
        };
    }, [karte, sprache, begruessungNachStimme]);
    const firma = kartenAnzeige?.firma ?? '';

    // Schritte im Telefon: genau der Stand des Scans (keine Wartezeilen)
    const schritteAnzeige: SchrittAnzeige[] = schritte;
    const vorAnruf = zustand === 'scan' || zustand === 'bereit';

    const dauerSek =
        zustand === 'verbunden' && verbundenSeit
            ? Math.max(0, Math.round((jetzt - verbundenSeit) / 1000))
            : auftrag?.dauer_s ?? (verbundenSeit ? Math.max(0, Math.round((jetzt - verbundenSeit) / 1000)) : 0);

    const telefonWelle = zustand === 'eingabe' ? GRUEN_LEERLAUF : karte ? karte.primaer : welleFarbe;
    const nummerAnzeige = (() => {
        const p = pruefeRueckrufNummer(nummer, vorwahl);
        return p.ok ? formatiereNummer(p.e164) : nummer;
    })();
    const sprachEintrag = SPRACH_WAHL.find((s) => s.wert === sprache);
    const sprachText = sprachEintrag ? sprachName(sprachEintrag) : '';
    const verlauf: Array<{ titel: string; detail: string; stand: 'offen' | 'laeuft' | 'ok' | 'fehler' }> = [
        {
            titel: 'Auftrag angenommen',
            detail: vorAnruf ? (wunsch ? 'sobald Ihr Assistent bereit ist' : 'sofort nach Ihrem Klick') : `Sprache: ${sprachText}`,
            stand: vorAnruf ? (wunsch ? 'laeuft' : 'offen') : auftrag || zustand === 'fehler' ? 'ok' : 'laeuft',
        },
        {
            titel: 'Ihr Telefon klingelt',
            detail:
                zustand === 'fehler'
                    ? auftrag?.grund === 'limit'
                        ? 'Tageslimit für diese Nummer erreicht'
                        : auftrag?.grund === GRUND_KEINE_RUECKMELDUNG
                          ? 'seit 20 Minuten keine Rückmeldung'
                          : `${nummerAnzeige} nicht erreicht`
                    : vorAnruf
                      ? `Anruf von ${ANRUF_VON}`
                      : `Anruf von ${ANRUF_VON} an ${nummerAnzeige}`,
            stand: zustand === 'fehler' ? 'fehler' : zustand === 'verbunden' ? 'ok' : zustand === 'waehlt' ? 'laeuft' : 'offen',
        },
        {
            titel: `Gespräch mit ${kartenAnzeige?.name ?? 'Ihrem Assistenten'}`,
            detail: zustand === 'verbunden' ? `läuft seit ${dauerAnzeige(dauerSek)} · höchstens drei Minuten` : 'höchstens drei Minuten',
            stand: zustand === 'verbunden' ? 'laeuft' : 'offen',
        },
        { titel: 'Zusammenfassung', detail: 'erscheint hier nach dem Gespräch', stand: 'offen' },
    ];
    const imAnruf = zustand === 'wartend' || zustand === 'waehlt' || zustand === 'verbunden';

    /*
     * [09.11.2026] Warum: AUFTRAG-122 Telefon als Bühne, Karte darüber (S3) — mobil ist die Handlungskarte in den
     * passiven Phase nicht gerendert: während des Anrufs zeigt allein das Telefon den Stand. Während des Scans liegt das
     * Formular schon da (Nummer früh eingebbar), darüber der Scan-Stand. Am Desktop immer gerendert (ab dem Scan).
     */
    const karteDa = zustand !== 'eingabe' && !(kompakt && imAnruf);
    useEffect(() => {
        if (!kompakt || !karteDa || !fokusNachAnruf.current) return;
        fokusNachAnruf.current = false;
        const t = setTimeout(() => aktionRef.current?.focus({ preventScroll: true }), 0);
        return () => clearTimeout(t);
    }, [kompakt, karteDa]);

    /*
     * [09.11.2026] Warum: AUFTRAG-123 (Z2) — das Telefon wird nie vom Blatt angeschnitten. Mobil (Kompaktmodus) skaliert es
     * sich per Transform (Ursprung oben Mitte, CSS) auf s = min(1, (Bühnenhöhe − Blatthöhe − 12 px) / Telefonhöhe). Ohne Blatt
     * s = min(1, Bühnenhöhe / Telefonhöhe): 1, ausser die Mindestbreite (CSS --telefon-min-b, sehr niedrige Fenster wie 375×553) macht das Telefon höher als die Bühne.
     * Gemessen per ResizeObserver an Bühne, Telefon und Blatt (Blatt mit display: none = Höhe 0 = kein Blatt). Gesetzt direkt
     * an der Bühne (--telefon-skala) und vor dem Zeichnen, damit Blatt und Skala im selben Bild gelten. Transform verschiebt
     * kein Layout (CLS 0). Am Desktop weder Variable noch Attribute.
     *
     * [09.11.2026] Warum: AUFTRAG-123c «Zeigen oder fragen» — nie ein Briefmarken-Telefon, nie leere Fläche über dem Blatt:
     *   - N7: Das Telefon blendet aus (data-telefon-aus, bleibt im DOM), wenn seine sichtbare Breite (Grundbreite × Skala) unter
     *     TELEFON_MIN_BREITE (110 px) fällt — vorher Skala < 0,36 (AUFTRAG-123b N1).
     *   - N6: Ist es aus, füllt das Blatt die ganze Bühne (data-fuellen am Blatt; CSS: min-height = Bühnenhöhe, Inhalt oben,
     *     Haupthandlung und Textlink unten) statt einen leeren Streifen darüber zu lassen (A-123b: 100–200 px).
     *   - Keine Rückkopplung: Entschieden wird nach der NATÜRLICHEN Blatthöhe. Dafür nimmt rechnen() data-fuellen kurz weg, misst
     *     und setzt es sofort wieder (synchron, kein Bild dazwischen; Scrollstände der Hüllen bleiben). Alles, was die Füllung
     *     ändert, hängt im CSS an diesem Attribut. data-telefon-aus/data-fuellen werden nur bei einem echten Wechsel geschrieben.
     *   - Übergang: Wächst oder schrumpft ein stehendes Blatt, animiert eine Web Animation min-height von der alten zur neuen Höhe
     *     (450 ms, Kurve des Telefons); bei reduzierter Bewegung sofort. Ein neu erscheinendes Blatt (neu gemountet oder nach der
     *     Prüfung aus display: none) füllt ohne Wachsen — es blendet ein (Z3). Animiert wird nur ein Wechsel direkt auf eine
     *     Eingabe (≤ 50 ms nach Tipp/Taste): Chrome zählt die stehen bleibenden Handlungen unten im wachsenden Blatt als
     *     Layout-Shift, sobald die Bewegung über das 500-ms-Fenster nach der Eingabe hinausläuft (gemessen: CLS 0,05 beim Firmen-
     *     Blatt ohne Eingabe). Ein Wechsel aus einer Serverantwort (z. B. 409) gilt deshalb sofort. Während der Animation wird nicht
     *     gemessen (sie verfälschte die Höhe), danach einmal.
     *   - Auslöser: ResizeObserver (Bühne, Telefon, Blatt) und ein MutationObserver am Blatt (Inhalt und data-blatt) — ein
     *     Inhaltswechsel im gefüllten Blatt ändert dessen Höhe nicht und bliebe sonst unbemerkt (Wechsel zu einem kürzeren Inhalt).
     *     Fällt ein Wechsel im ResizeObserver auf, gilt er erst im nächsten Bild (eine Grössenänderung im eigenen Callback wäre eine
     *     RO-Schleife).
     */
    useLayoutEffect(() => {
        const buehne = buehneRef.current;
        if (!buehne) return;
        if (!kompakt) {
            buehne.style.removeProperty('--telefon-skala');
            buehne.removeAttribute('data-telefon-aus');
            aktionRef.current?.removeAttribute('data-fuellen');
            return;
        }
        const figur = telefonRef.current?.firstElementChild as HTMLElement | null;
        const blatt = karteDa ? aktionRef.current : null;
        let aktiv = true;
        let bild = 0;
        let anim: Animation | null = null;
        // war das Blatt bei der letzten Rechnung sichtbar (Höhe > 0)? Nur dann wächst/schrumpft es animiert
        let sichtbar = false;
        // Zeitpunkt der letzten Eingabe (Tipp, Klick, Taste): animiert wird nur ein Wechsel direkt darauf
        let eingabe = -Infinity;
        const eingabeMerken = () => {
            eingabe = performance.now();
        };
        const rechnen = (anwenden: boolean, animieren: boolean) => {
            if (!aktiv || anim) return;
            const zeilen = getComputedStyle(buehne).gridTemplateRows.split(' ');
            const buehneH = parseFloat(zeilen[zeilen.length - 1]) || 0;
            const telefonH = figur?.offsetHeight ?? 0;
            const telefonB = figur?.offsetWidth ?? 0;
            // natürliche Blatthöhe: ohne Füllung gemessen (N6, keine Rückkopplung)
            const fuellt = !!blatt && blatt.getAttribute('data-fuellen') === 'true';
            let blattH = blatt?.offsetHeight ?? 0;
            if (blatt && fuellt) {
                const huellen = [blatt, ...blatt.querySelectorAll<HTMLElement>('[data-blatt-scroll], [data-hr-liste-scroll]')];
                const stand = huellen.map((h) => h.scrollTop);
                blatt.removeAttribute('data-fuellen');
                blattH = blatt.offsetHeight;
                blatt.setAttribute('data-fuellen', 'true');
                huellen.forEach((h, i) => {
                    if (h.scrollTop !== stand[i]) h.scrollTop = stand[i];
                });
            }
            const verfuegbar = blattH > 0 ? buehneH - blattH - TELEFON_LUFT : buehneH;
            // 0,5 px Toleranz: Breite × 18,6 / 9 rundet minimal über die Bühnenhöhe (sonst Skala 0,999 ohne Blatt)
            const s = telefonH > 0 && (blattH > 0 || telefonH > buehneH + 0.5) ? Math.min(1, Math.max(0, verfuegbar / telefonH)) : 1;
            // abgerundet: die Luft zum Blatt bleibt ≥ 12 px
            const skala = Math.floor(s * 1000) / 1000;
            buehne.style.setProperty('--telefon-skala', String(skala));
            // N7: sichtbare Breite unter 110 px → aus (ohne Blatt nie: dort ist die Skala ≥ 0,8)
            const aus = blattH > 0 && telefonB * skala < TELEFON_MIN_BREITE;
            const istAus = buehne.getAttribute('data-telefon-aus') === 'true';
            const warSichtbar = sichtbar;
            if (aus === istAus && (!blatt || aus === fuellt)) {
                sichtbar = blattH > 0;
                return;
            }
            if (!anwenden) {
                cancelAnimationFrame(bild);
                bild = requestAnimationFrame(() => rechnen(true, true));
                return;
            }
            sichtbar = blattH > 0;
            const vorher = blatt?.offsetHeight ?? 0;
            if (aus !== istAus) {
                if (aus) buehne.setAttribute('data-telefon-aus', 'true');
                else buehne.removeAttribute('data-telefon-aus');
            }
            if (!blatt || aus === fuellt) return;
            if (aus) blatt.setAttribute('data-fuellen', 'true');
            else blatt.removeAttribute('data-fuellen');
            if (!animieren || !warSichtbar || performance.now() - eingabe > BLATT_EINGABE_MS || vorher <= 0 || typeof blatt.animate !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const nachher = blatt.offsetHeight;
            if (Math.abs(nachher - vorher) < 1) return;
            const a = blatt.animate([{ minHeight: `${vorher}px` }, { minHeight: `${nachher}px` }], { duration: BLATT_DAUER, easing: BLATT_KURVE, id: 'blatt-fuellen' });
            anim = a;
            a.finished.then(
                () => {
                    if (anim !== a) return;
                    anim = null;
                    rechnen(true, true);
                },
                () => {
                    if (anim === a) anim = null;
                },
            );
        };
        rechnen(true, false);
        for (const art of ['pointerup', 'click', 'keydown']) document.addEventListener(art, eingabeMerken, { capture: true, passive: true });
        const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => rechnen(false, true));
        ro?.observe(buehne);
        if (figur) ro?.observe(figur);
        if (blatt) ro?.observe(blatt);
        const mo = blatt && typeof MutationObserver !== 'undefined' ? new MutationObserver(() => rechnen(true, true)) : null;
        // Inhalt und Art des Blatts (data-blatt: «pruefen» → sichtbar); nicht data-fuellen/data-telefon-aus (sonst Schleife)
        if (blatt) mo?.observe(blatt, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-blatt'] });
        return () => {
            aktiv = false;
            for (const art of ['pointerup', 'click', 'keydown']) document.removeEventListener(art, eingabeMerken, { capture: true });
            cancelAnimationFrame(bild);
            anim?.cancel();
            ro?.disconnect();
            mo?.disconnect();
        };
    }, [kompakt, karteDa]);

    /*
     * [09.11.2026] Warum: AUFTRAG-122 Manager-Nachtrag — auf dem Handy rollt der Browser die Seite beim Fokus auf ein
     * Eingabefeld (Bildschirmtastatur) um 200–350 px, damit das Feld sichtbar bleibt, und rollt sie danach nicht zurück
     * (im eingebauten Browser gemessen: URL-Feld antippen → scrollY 214, Feld in der Fenstermitte). Die Bühne ist aber für
     * «Seite ganz oben» gerechnet (Kompaktzeile, Telefon, Karte in Fensterhöhe). Deshalb bei jedem Zustandswechsel im
     * Kompaktmodus (Scan-Start, Formular, Anruf, Ende) ohne Animation nach oben — kein Sprung innerhalb des Inhalts wie in
     * A-120, sondern die Ausgangslage der Bühne. Am Desktop (kompakt false) passiert nichts. 'instant' statt 'auto': 'auto'
     * folgt der CSS-Eigenschaft scroll-behavior (Seite: smooth) — das wäre eine sichtbare Fahrt nach oben und bleibt in
     * einem Hintergrund-Tab ganz aus. Ausnahme «scan» → «bereit»: das Formular steht schon, der Besucher tippt vielleicht
     * gerade seine Nummer; ein Sprung würde das Feld unter die Bildschirmtastatur schieben.
     */
    const zustandVorher = useRef(zustand);
    useEffect(() => {
        const vorher = zustandVorher.current;
        zustandVorher.current = zustand;
        if (!kompakt || (vorher === 'scan' && zustand === 'bereit')) return;
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [kompakt, zustand]);

    // Letzter Fund des Scans (Statuszeile und Scan-Stand im mobilen Formular)
    const letzterFund = [...schritteAnzeige].reverse().find((s) => s.status !== 'laeuft')?.titel ?? null;
    /* AUFTRAG-100: Statuszeile mobil — oben der Schritt, darunter der letzte Fund bzw. der Anrufstand */
    // AUFTRAG-121 (K2): `fortschritt` («3/8») steht mobil rechts in der Statuszeile statt «Zum Telefon»
    const statusZeile: { kopf: string; text: string; zeichen: 'scan' | 'farbe' | 'puls' | 'welle' | 'ok' | 'fehler'; farbe?: string; fortschritt?: string } | null = (() => {
        const assistent = kartenAnzeige?.name ?? 'Ihr Assistent';
        switch (zustand) {
            case 'eingabe':
                return null;
            case 'scan': {
                const laufend = [...schritteAnzeige].reverse().find((s) => s.status === 'laeuft');
                const fund = [...schritteAnzeige].reverse().find((s) => s.status !== 'laeuft');
                const erledigt = schritteAnzeige.filter((s) => s.status !== 'laeuft').length;
                const nummer = Math.min(SCAN_SCHRITTE, erledigt + 1);
                return {
                    kopf: `Schritt ${nummer} von ${SCAN_SCHRITTE}${laufend ? `: ${laufend.titel}` : ''}`,
                    text: wunsch ? BEREIT_ANRUF_FOLGT : (fund?.titel ?? 'Website wird gelesen …'),
                    zeichen: fund?.farbe ? 'farbe' : 'scan',
                    farbe: fund?.farbe,
                    fortschritt: `${nummer}/${SCAN_SCHRITTE}`,
                };
            }
            case 'bereit':
                return { kopf: 'Scan abgeschlossen', text: wunsch ? BEREIT_ANRUF_FOLGT : `${assistent} ist bereit`, zeichen: 'farbe', farbe: kartenAnzeige?.primaer, fortschritt: `${SCAN_SCHRITTE}/${SCAN_SCHRITTE}` };
            case 'wartend':
                return { kopf: 'Testanruf', text: 'Wir rufen Sie gleich an …', zeichen: 'puls' };
            case 'waehlt':
                return { kopf: 'Testanruf', text: 'Ihr Telefon klingelt …', zeichen: 'puls' };
            case 'verbunden':
                return { kopf: `Verbunden – ${dauerAnzeige(dauerSek)}`, text: `Sie sprechen mit ${assistent}`, zeichen: 'welle' };
            case 'beendet':
                // AUFTRAG-121 (K4): «Testanruf beendet» (die Statuszeile gibt es nur mobil)
                return { kopf: 'Testanruf beendet', text: 'Gespräch beendet', zeichen: 'ok' };
            case 'fehler':
                return { kopf: 'Testanruf', text: fehlerTitel(auftrag?.grund), zeichen: 'fehler' };
        }
    })();
    // AUFTRAG-121 (K2/K4): im Kompaktmodus stand die Statuszeile immer (AUFTRAG-122 ebenso).
    // [09.11.2026] Warum: AUFTRAG-123 (Z1.1) — drei Fortschrittsanzeigen gleichzeitig waren zu viel: mobil wie am Desktop nur,
    // wenn das Telefon nicht im Bild ist (Besucher scrollt während Scan/Anruf weiter); solange es im Bild ist, erzählt das
    // Telefon. Ganz ausserhalb der Demo bleibt sie weg wie bisher (sicht.buehne). Die Messung muss zum Modus passen
    // (sicht.kompakt, siehe oben). Live-Region unverändert.
    const statusSichtbar = !!statusZeile && sicht.buehne && !sicht.telefon && sicht.kompakt === kompakt;

    /*
     * [08.11.2026] Warum: AUFTRAG-120 (Z2) — Schrittführung in der Aktionskarte (nur Desktop, lg:hidden-Zeile entfällt mobil).
     */
    const schrittText = vorAnruf ? SCHRITT_FUEHRUNG.nummer : imAnruf ? SCHRITT_FUEHRUNG.laeuft : zustand === 'beendet' || zustand === 'fehler' ? SCHRITT_FUEHRUNG.beendet : null;
    // Art des Blatts (nur mobil, data-blatt)
    const blattArt = !kompakt ? undefined : zustand === 'beendet' ? 'ende' : zustand === 'fehler' ? 'fehler' : 'formular';

    const schrittZeile = (text: string) => (
        <p data-ki-demo-schritt="" className="lg:hidden mb-2.5 flex items-start gap-2 text-sm leading-5 font-medium text-text-secondary">
            <span className="mt-1.5 w-2 h-2 flex-shrink-0 rounded-full bg-primary" aria-hidden="true" />
            {text}
        </p>
    );


    /*
     * [09.11.2026] Warum: AUFTRAG-121 (K3.3) — die Ablauf-Liste («Auftrag angenommen · Ihr Telefon klingelt …») als
     * eine Funktion. AUFTRAG-122 (S3): nur noch am Desktop unter dem Formular; mobil zeigt während des Anrufs das Telefon
     * den Stand (die A-121-Ansicht «Anruf läuft» ist entfallen).
     */
    const ablaufListe = () => (
        <ol className="mt-6 space-y-3.5" aria-label="Ablauf des Testanrufs">
            {verlauf.map((v) => (
                <li key={v.titel} className="flex items-start gap-3">
                    <span
                        className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
                            v.stand === 'ok'
                                ? 'bg-primary text-white'
                                : v.stand === 'laeuft'
                                  ? 'text-primary ring-2 ring-primary/40'
                                  : v.stand === 'fehler'
                                    ? 'bg-red-600 text-white'
                                    : 'ring-1 ring-border text-text-secondary'
                        }`}
                        aria-hidden="true"
                    >
                        {v.stand === 'ok' ? (
                            <Check className="w-3.5 h-3.5" strokeWidth={3} />
                        ) : v.stand === 'laeuft' ? (
                            <span className={styles.puls} />
                        ) : v.stand === 'fehler' ? (
                            <X className="w-3.5 h-3.5" strokeWidth={3} />
                        ) : null}
                    </span>
                    <span className="min-w-0">
                        <span className={`block text-[0.95rem] font-semibold leading-snug ${v.stand === 'offen' ? 'text-text-secondary' : 'text-text-primary'}`}>
                            {v.titel}
                            <span className="sr-only">
                                {v.stand === 'ok' ? ' (erledigt)' : v.stand === 'laeuft' ? ' (läuft)' : v.stand === 'fehler' ? ' (nicht erreicht)' : ' (folgt)'}
                            </span>
                        </span>
                        <span className="block text-sm text-text-secondary tabular-nums">{v.detail}</span>
                    </span>
                </li>
            ))}
        </ol>
    );

    /**
     * Sicherheitsprüfung des Anrufs: Behälter des expliziten Widgets (unsichtbar, solange keine Interaktion nötig ist)
     * und, bei einem Fehler, Hinweis mit «Erneut prüfen» (kein stilles Hängen).
     */
    const anrufSicherheitsBlock = (klasse = '') =>
        turnstileSiteKey ? (
            <div className={klasse}>
                <div ref={anrufSicherheit.behaelterRef} data-turnstile={TURNSTILE_AKTION.anruf} data-status={anrufSicherheit.status} className="empty:hidden" />
                {anrufSicherheit.status === 'fehler' && (
                    <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
                        {SICHERHEIT_TEXT.fehler}{' '}
                        <button type="button" onClick={anrufSicherheit.neu} className="font-semibold underline underline-offset-2 hover:no-underline">
                            {SICHERHEIT_TEXT.erneut}
                        </button>
                    </p>
                )}
            </div>
        ) : (
            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
                {SICHERHEIT_TEXT.nichtVerfuegbar}{' '}
                <Link href={KONTAKT_HREF} className="font-semibold underline underline-offset-2 hover:no-underline">
                    Kontakt aufnehmen
                </Link>
            </p>
        );

    /** Knopf des Formulars: «Jetzt KI-Anruf erhalten»; mit Wunsch wartet er sichtbar auf die Daten (mit «Abbrechen» darunter) */
    const anrufKnopfUeberschreibung: Partial<PrimaerButton> | undefined = wunsch && vorAnruf ? { text: 'Anruf startet gleich …', symbol: 'spinner', deaktiviert: true } : undefined;
    const anrufKnopfZustand: Zustand = vorAnruf ? 'bereit' : zustand;

    /** Formular des Testanrufs (Desktop): schon während des Scans bedienbar. */
    const erkannteAngaben = karte ? [
        karte.profil.telefon?.trim() && 'Telefon', karte.profil.oeffnungszeiten_text?.trim() && 'Öffnungszeiten',
        karte.profil.email?.trim() && 'E-Mail', karte.profil.adresse?.trim() && 'Adresse',
    ].filter(Boolean) : [];
    const wissensblick = karte && zustand === 'bereit' && !wunsch ? (
        <Wissensblick profil={karte.profil} />
    ) : null;
    const anrufFormular = () => {
        const gesperrtFeld = !vorAnruf || !!anrufSperre || !!wunsch;
        const inhalt = (
            <>
                                    <h2 id="ki-demo-anruf-titel" className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
                                        {zustand === 'fehler' ? fehlerTitel(auftrag?.grund) : `${kartenAnzeige?.name ?? 'Ihr Assistent'} ruft Sie an`}
                                    </h2>
                                    <form onSubmit={starteAnruf} noValidate className="mt-4 space-y-4">
                    {wissensblick}
                                        <fieldset disabled={gesperrtFeld} className="min-w-0 space-y-5 disabled:opacity-80">
                                            <div role="radiogroup" aria-labelledby="ki-demo-sprache-titel">
                                                <p id="ki-demo-sprache-titel" className="text-sm font-medium text-text-primary mb-2">
                                                    Sprache
                                                </p>
                                                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.45fr)] gap-1 rounded-xl bg-surface p-1 border border-border">
                                                    {SPRACH_WAHL.map((s) => {
                                                        const aktiv = sprache === s.wert;
                                                        return (
                                                            <label
                                                                key={s.wert}
                                                                htmlFor={`ki-demo-sprache-${s.wert}`}
                                                                className={`flex flex-col items-center justify-center min-h-12 rounded-lg px-1 sm:px-2 text-[0.8125rem] sm:text-sm font-semibold leading-tight whitespace-nowrap transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
                                                                    aktiv ? 'bg-card text-text-primary shadow-sm ring-1 ring-border' : 'text-text-secondary hover:text-text-primary'
                                                                } ${!gesperrtFeld ? 'cursor-pointer' : 'cursor-default'}`}
                                                            >
                                                                <input
                                                                    id={`ki-demo-sprache-${s.wert}`}
                                                                    type="radio"
                                                                    name="ki-demo-sprache-wahl"
                                                                    value={s.wert}
                                                                    checked={aktiv}
                                                                    onChange={() => setSprache(s.wert)}
                                                                    aria-label={sprachName(s)}
                                                                    className="sr-only"
                                                                />
                                                                {s.text}
                                                                {s.zusatz && <span className="text-[0.6875rem] sm:text-xs font-medium text-text-secondary">{s.zusatz}</span>}
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
    
                                            <div>
                                                <label htmlFor="ki-demo-nummer" className="block text-sm font-medium text-text-primary mb-2">
                                                    Ihre Telefonnummer
                                                </label>
                                                <div className={`${styles.feld} flex rounded-xl border border-border bg-background overflow-hidden`}>
                                                    <label htmlFor="ki-demo-vorwahl" className="sr-only">
                                                        Vorwahl
                                                    </label>
                                                    <select
                                                        id="ki-demo-vorwahl"
                                                        value={vorwahl}
                                                        onChange={(e) => { setVorwahl(e.target.value as '+41' | '+423'); setEinwilligung(false); }}
                                                        className="h-12 pl-3 pr-1 bg-surface text-text-primary border-r border-border text-base focus:outline-none"
                                                    >
                                                        <option value="+41">+41</option>
                                                        <option value="+423">+423</option>
                                                    </select>
                                                    <input
                                                        id="ki-demo-nummer"
                                                        type="tel"
                                                        inputMode="tel"
                                                        autoComplete="tel-national"
                                                        value={nummer}
                                                        onChange={(e) => { setNummer(e.target.value); setEinwilligung(false); }}
                                                        placeholder="79 123 45 67"
                                                        aria-describedby="ki-demo-nummer-hinweis"
                                                        className="flex-1 min-w-0 h-12 px-3 bg-transparent text-text-primary text-base placeholder:text-text-secondary/70 focus:outline-none"
                                                    />
                                                </div>
                                                <p id="ki-demo-nummer-hinweis" className="mt-2 text-xs text-text-secondary">
                                                    Der Anruf kommt von {ANRUF_VON}.
                                                </p>
                                            </div>
    
                                            {/* Honigtopf: für Menschen unsichtbar */}
                                            <div className="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
                                                <label htmlFor="ki-demo-web">Website-Kontakt</label>
                                                <input id="ki-demo-web" type="text" tabIndex={-1} autoComplete="off" value={honigtopf} onChange={(e) => setHonigtopf(e.target.value)} />
                                            </div>
    
                                            <label htmlFor="ki-demo-einwilligung" className="flex items-start gap-3 text-sm text-text-secondary cursor-pointer">
                                                <input
                                                    id="ki-demo-einwilligung"
                                                    type="checkbox"
                                                    aria-labelledby="ki-demo-einwilligung-text"
                                                    checked={einwilligung}
                                                    onChange={(e) => setEinwilligung(e.target.checked)}
                                                    className="mt-0.5 w-5 h-5 flex-shrink-0 rounded accent-[var(--primary)]"
                                                />
                                                <span id="ki-demo-einwilligung-text">
                                                    Das ist meine Nummer. Ich stimme dem Testanruf mit Transkript und Zusammenfassung zu.{' '}
                                                    <Link href="/datenschutz#testanruf-ki-telefonassistent" className="underline underline-offset-2 text-text-primary hover:no-underline" target="_blank">
                                                        Datenschutzhinweise
                                                    </Link>.
                                                </span>
                                            </label>
                                        </fieldset>
    
                                        {vorAnruf && !anrufSperre && anrufSicherheitsBlock()}

                                        {(anrufSperre ?? formFehler) && vorAnruf && (
                                            <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
                                                {anrufSperre ?? formFehler}
                                            </p>
                                        )}
                                        {zustand === 'fehler' && (
                                            <p role="alert" className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200">
                                                {fehlerMeldung(auftrag?.grund).text}{' '}
                                                <a href="tel:+41522221818" className="font-semibold underline whitespace-nowrap">
                                                    052 222 18 18
                                                </a>
                                                .
                                            </p>
                                        )}
    
                                        {/* Derselbe Button wechselt Text, Symbol und Farbe je Zustand */}
                                        {wunsch && vorAnruf && (
                                            <p role="status" className="text-sm text-text-secondary">
                                                {HINWEIS.wartetAufDaten}{' '}
                                                <button type="button" onClick={wunschAbbrechen} className="font-semibold text-text-primary underline underline-offset-2 hover:no-underline">
                                                    Abbrechen
                                                </button>
                                            </p>
                                        )}
                                        <PrimaerKnopf
                                            zustand={anrufKnopfZustand}
                                            name={kartenAnzeige?.name ?? 'Ihr Assistent'}
                                            type={vorAnruf ? 'submit' : 'button'}
                                            onClick={zustand === 'fehler' ? nochmals : undefined}
                                            id="ki-demo-anruf-knopf"
                                            zweizeilig
                                            gesperrt={vorAnruf && !!anrufSperre}
                                            ueberschreibung={anrufKnopfUeberschreibung}
                                        />
                                    </form>
    
                                    {/* AUFTRAG-121 (K3.2)/AUFTRAG-122 (S3): die Ablauf-Liste steht nur am Desktop (mobil zeigt das Telefon den Anruf) */}
                                    {ablaufListe()}
                                    {zustand === 'verbunden' && (
                                        <span className="sr-only" aria-label={`Gesprächsdauer ${dauerAnzeige(dauerSek)}`}>
                                            {dauerAnzeige(dauerSek)}
                                        </span>
                                    )}
                                </>
        );
        return inhalt;
    };

    /*
     * [09.11.2026] Warum: AUFTRAG-121 (K3) — Ansicht «Ende» der Aktionskarte im Kompaktmodus (nur Handy).
     * AUFTRAG-122 (S3): die A-121-Ansichten «Vorbereitung» (Vollscan) und «Anruf läuft» sind entfallen — in diesen
     * passiven Phasen ist mobil keine Karte gerendert, das Telefon (Bühne) zeigt Scan-Schritte bzw. den Anruf.
     */
    /*
     * Formular (mobil), schon während des Scans bedienbar. Reihenfolge: Titel T5, Nummer mit «Der Anruf kommt von …» (Hilfszeile), Sprachwahl
     * einzeilig (nur «Deutsch | English | Schweizerdeutsch», bei Schweizerdeutsch darunter T6), Einwilligung (wortgleich),
     * Haupthandlung. «Ihre Telefonnummer» und «Sprache» nur für Screenreader — die Frage steht im Titel. Reicht die Bühne
     * nicht (z. B. 375×553), scrollen nur die Felder; Meldungen und der Knopf bleiben im Bild. IDs wie am Desktop (Tests, K8).
     */
    const kompaktFormular = () => (
        <form onSubmit={starteAnruf} noValidate data-ki-demo-formular="" className="flex min-h-0 flex-1 flex-col">
            <h2 id="ki-demo-anruf-titel" tabIndex={-1} className={`flex-shrink-0 ${BLATT_TITEL}`}>
                {BEREIT_TEXT.formTitel(kartenAnzeige?.name ?? '')}
            </h2>
            <div data-blatt-scroll="" className="-mx-1 mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 pb-1">
                {wissensblick && <div className="mb-3">
                    <div className={styles.fundMobil}>
                        <p className="truncate font-semibold text-text-primary">{firma}</p>
                        <p className="mt-0.5 text-sm leading-snug text-text-secondary">{erkannteAngaben.length ? 'Erkannt: ' + erkannteAngaben.join(' · ') : 'Die Angaben zum Betrieb können Sie ergänzen.'}</p>
                    </div>
                    {wissensblick}
                </div>}
                {/* Scan-Stand am Platz der späteren Angaben (gleiche Höhe): beim Wechsel auf «bereit» bleiben die Felder stehen */}
                {zustand === 'scan' && statusZeile && (
                    <div data-ki-demo-scanstand="" className="mb-3">
                        <div className={styles.fundMobil}>
                            <p className="truncate font-semibold text-text-primary">{host || eingabe}</p>
                            <p className="mt-0.5 truncate text-sm leading-snug text-text-secondary">{letzterFund ?? 'Ihre Nummer können Sie schon eingeben.'}</p>
                        </div>
                        <div className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2 text-sm">
                            <Loader2 className="size-5 shrink-0 text-primary motion-safe:animate-spin" aria-hidden="true" />
                            <span className="min-w-0 flex-1 truncate font-semibold text-text-primary">Website wird gelesen …</span>
                            <span className="shrink-0 text-xs text-text-secondary tabular-nums">{statusZeile.fortschritt}</span>
                        </div>
                    </div>
                )}
                <fieldset disabled={!vorAnruf || !!anrufSperre || !!wunsch} className="min-w-0 disabled:opacity-80">
                    <div>
                        <label htmlFor="ki-demo-nummer" className="sr-only">
                            Ihre Telefonnummer
                        </label>
                        <div className={`${styles.feld} flex rounded-xl border border-border bg-background overflow-hidden`}>
                            <label htmlFor="ki-demo-vorwahl" className="sr-only">
                                Vorwahl
                            </label>
                            <select
                                id="ki-demo-vorwahl"
                                value={vorwahl}
                                onChange={(e) => { setVorwahl(e.target.value as '+41' | '+423'); setEinwilligung(false); }}
                                className="h-[48px] pl-3 pr-1 bg-surface text-text-primary border-r border-border text-base focus:outline-none"
                            >
                                <option value="+41">+41</option>
                                <option value="+423">+423</option>
                            </select>
                            <input
                                id="ki-demo-nummer"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel-national"
                                value={nummer}
                                onChange={(e) => { setNummer(e.target.value); setEinwilligung(false); }}
                                placeholder="79 123 45 67"
                                aria-describedby="ki-demo-nummer-hinweis"
                                className="flex-1 min-w-0 h-[48px] px-3 bg-transparent text-text-primary text-base placeholder:text-text-secondary/70 focus:outline-none"
                            />
                        </div>
                        <p id="ki-demo-nummer-hinweis" data-blatt-hilfe="" className="mt-1 text-sm text-text-secondary">
                            Der Anruf kommt von {ANRUF_VON}.
                        </p>
                    </div>
                    <div role="radiogroup" aria-labelledby="ki-demo-sprache-titel" className="mt-4">
                        <p id="ki-demo-sprache-titel" className="sr-only">
                            Sprache
                        </p>
                        {/* einzeilig 44 px, Segmentbreite nach Inhalt (flex: auto), je mindestens 10 px Innenabstand. Schrift 13 px wie die
                            bestehende Sprachwahl mobil: mit 14 px ragte «Schweizerdeutsch» bei 375 px Breite 9 px über den Rand (gemessen).
                            Trefferfläche = ganzes Segment 44 px hoch (Rahmen als ring, ohne Platz), die sichtbare Pille liegt innen */}
                        <div data-ki-demo-segment="" className="flex h-[44px] rounded-xl bg-surface px-1 ring-1 ring-inset ring-border">
                            {SPRACH_WAHL.map((s) => {
                                const aktiv = sprache === s.wert;
                                return (
                                    <label
                                        key={s.wert}
                                        htmlFor={`ki-demo-sprache-${s.wert}`}
                                        className="flex flex-auto cursor-pointer items-center px-0.5 rounded-lg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary"
                                    >
                                        <input
                                            id={`ki-demo-sprache-${s.wert}`}
                                            type="radio"
                                            name="ki-demo-sprache-wahl"
                                            value={s.wert}
                                            checked={aktiv}
                                            onChange={() => setSprache(s.wert)}
                                            aria-label={sprachName(s)}
                                            className="sr-only"
                                        />
                                        <span
                                            className={`flex h-[36px] w-full items-center justify-center rounded-lg px-[10px] text-[0.8125rem] font-semibold leading-none whitespace-nowrap transition-colors ${
                                                aktiv ? 'bg-card text-text-primary shadow-sm ring-1 ring-border' : 'text-text-secondary hover:text-text-primary'
                                            }`}
                                        >
                                            {s.text}
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                        {sprache === 'dialekt_auto' && (
                            <p data-ki-demo-erprobung="" className="mt-1 text-[0.8125rem] text-text-secondary">
                                {BEREIT_TEXT.erprobung}
                            </p>
                        )}
                    </div>
                    {/* Honigtopf: für Menschen unsichtbar */}
                    <div className="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
                        <label htmlFor="ki-demo-web">Website-Kontakt</label>
                        <input id="ki-demo-web" type="text" tabIndex={-1} autoComplete="off" value={honigtopf} onChange={(e) => setHonigtopf(e.target.value)} />
                    </div>
                    <label htmlFor="ki-demo-einwilligung" className="mt-3 flex cursor-pointer items-start gap-3 text-sm text-text-secondary">
                        <input
                            id="ki-demo-einwilligung"
                            type="checkbox"
                            aria-labelledby="ki-demo-einwilligung-text"
                            checked={einwilligung}
                            onChange={(e) => setEinwilligung(e.target.checked)}
                            className="mt-0.5 w-5 h-5 flex-shrink-0 rounded accent-[var(--primary)]"
                        />
                        <span id="ki-demo-einwilligung-text">
                            Das ist meine Nummer. Ich stimme dem Testanruf mit Transkript und Zusammenfassung zu.{' '}
                            <Link href="/datenschutz#testanruf-ki-telefonassistent" className="underline underline-offset-2 text-text-primary hover:no-underline" target="_blank">
                                Datenschutzhinweise
                            </Link>.
                        </span>
                    </label>
                </fieldset>
                {vorAnruf && !anrufSperre && anrufSicherheitsBlock('mt-2')}
            </div>
            {(anrufSperre ?? formFehler) && vorAnruf && (
                <p role="alert" className="mt-2 flex-shrink-0 text-sm font-medium text-red-700 dark:text-red-300">
                    {anrufSperre ?? formFehler}
                </p>
            )}
            {wunsch && vorAnruf && (
                <p role="status" className="mt-2 flex-shrink-0 text-sm text-text-secondary">
                    {HINWEIS.wartetAufDaten}{' '}
                    <button type="button" onClick={wunschAbbrechen} className="inline-flex min-h-[44px] items-center font-semibold text-text-primary underline underline-offset-2 hover:no-underline">
                        Abbrechen
                    </button>
                </p>
            )}
            <div className="mt-4 flex-shrink-0">
                <PrimaerKnopf
                    zustand={anrufKnopfZustand}
                    name={kartenAnzeige?.name ?? 'Ihr Assistent'}
                    type="submit"
                    id="ki-demo-anruf-knopf"
                    haupt
                    gesperrt={vorAnruf && !!anrufSperre}
                    ueberschreibung={anrufKnopfUeberschreibung}
                />
            </div>
        </form>
    );

    /** K3.4: Anruf beendet — Zusammenfassung (acht Zeilen, «Mehr anzeigen»), Nochmals testen + Angebot anfragen; Fehlerfall */
    const kompaktEnde = () => {
        const gescheitert = zustand === 'fehler';
        /*
         * [09.11.2026] Warum: AUFTRAG-123b (N4) — Z3-Regel «eine Haupthandlung, höchstens ein Textlink», untereinander. Vorher
         * standen zwei gleich gewichtete Knöpfe nebeneinander und brachen bei 360–390 px zweizeilig um (A-123 O7). Ende:
         * «Angebot anfragen» (Dunkelgrün #1f7a35 wie Bestand, ≥ 4,5:1 hell und dunkel) + Textlink «Nochmals testen»; Fehler:
         * «Nochmals versuchen» (Markengrün wie die übrigen Haupthandlungen) + Textlink «Angebot anfragen». IDs, Hash-Link als
         * natives <a>, sessionStorage-Vorbelegung und Handler unverändert.
         */
        const anfrageVorbelegen = () => {
            anfrageFirmaMerken(karte?.profil.firma);
        };
        return (
            <div data-ki-demo-ende={gescheitert ? 'fehler' : 'beendet'} className="flex min-h-0 flex-1 flex-col">
                {/* [09.11.2026] Warum: AUFTRAG-123 (Z7) — Dauer rechts in der Titelzeile statt als eigene Zeile; Abstände nach Z3 */}
                <div className="flex flex-shrink-0 items-baseline justify-between gap-3">
                    <h2 id="ki-demo-anruf-titel" className={BLATT_TITEL}>
                        {gescheitert ? 'Der Anruf hat nicht geklappt' : 'Ihre Zusammenfassung'}
                    </h2>
                    {!gescheitert && auftrag?.dauer_s !== null && auftrag?.dauer_s !== undefined && (
                        <span data-ki-demo-dauer="" className="flex-shrink-0 text-sm text-text-secondary tabular-nums">
                            {dauerAnzeige(auftrag.dauer_s)} Min.
                        </span>
                    )}
                </div>
                {gescheitert ? (
                    <p data-blatt-hilfe="" className="mt-1 flex-shrink-0 text-sm text-text-secondary">
                        {fehlerGrundText(auftrag?.grund)}
                    </p>
                ) : (
                    // AUFTRAG-123 (Z7): höchstens sechs Zeilen; nach «Mehr anzeigen» scrollt nur dieser Kasten, die Knöpfe bleiben im Bild.
                    // [09.11.2026] Warum: AUFTRAG-123c (N6) — im Füllmodus (Telefon aus) ohne Zeilenbegrenzung und ohne «Mehr anzeigen» (CSS
                    // an data-fuellen): der Kasten nimmt den freien Platz bis zur Haupthandlung (nicht darüber hinaus, ist der Text kürzer,
                    // ist er so hoch wie der Text) und scrollt bei längerem Text allein, mit Schattenrand unten (zfKastenRef, data-ueberlauf)
                    <div ref={zfKastenRef} data-blatt-scroll="" data-ki-demo-zf-kasten="" className={`${styles.zfKasten} mt-4 min-h-0 overflow-y-auto overscroll-contain rounded-2xl bg-surface border border-border p-4`}>
                        <p ref={zfRef} data-ki-demo-zusammenfassung="" className={`text-[0.9375rem] text-text-primary leading-relaxed ${mehrOffen ? '' : 'line-clamp-6'}`}>
                            {zusammenfassungText(auftrag?.zusammenfassung, !!auftrag?.zusammenfassungFolgt)}
                        </p>
                        {zfLang && !mehrOffen && (
                            <button
                                type="button"
                                id="ki-demo-mehr"
                                data-blatt-mehr=""
                                onClick={() => setMehrOffen(true)}
                                className="inline-flex min-h-[44px] items-center text-sm font-semibold text-text-primary underline underline-offset-2 hover:no-underline"
                            >
                                Mehr anzeigen
                            </button>
                        )}
                        <p className="mt-3 border-t border-border pt-3 text-sm leading-relaxed text-text-secondary">{NACH_GESPRAECH}</p>
                    </div>
                )}
                {gescheitert ? (
                    <div className="mt-auto flex-shrink-0 pt-4">
                        <button
                            type="button"
                            id="ki-demo-nochmals-testen"
                            data-blatt-haupt=""
                            onClick={nochmals}
                            className={`${styles.knopf} ${KNOPF_BASIS} bg-primary text-white shadow-lg shadow-primary/25 hover:bg-primary-hover`}
                        >
                            <RotateCcw className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                            Nochmals versuchen
                        </button>
                        {/* natives <a> wegen des Hashs; Firma wie beim Desktop-Link (AUFTRAG-114) im Formular vorbelegt */}
                        <a href={`#${ANFRAGE_ID}`} onClick={anfrageVorbelegen} data-ki-demo-anfrage="" data-blatt-link="" className={BLATT_LINK}>
                            Angebot anfragen
                        </a>
                    </div>
                ) : (
                    <div className="mt-auto flex-shrink-0 pt-4">
                        {/* Haupthandlung: «Kostenlos registrieren» (Portal, ohne Kundendaten im Link). Dunkelgrün wie der
                            Knopf «verbunden» (Bestand): Weiss auf bg-primary erreicht nur 3,7:1 (hell) bzw. 2,8:1 (dunkel), hier ≥ 4.5:1 */}
                        {REGISTRIERUNG_AKTIV ? (
                            <a
                                href={REGISTRIEREN_HREF}
                                data-ki-demo-registrieren=""
                                data-blatt-haupt=""
                                className={`${styles.knopf} ${KNOPF_BASIS} bg-[#1f7a35] text-white shadow-lg shadow-[#1f7a35]/30 hover:bg-[#1a6a2e]`}
                            >
                                {REGISTRIEREN_TEXT}
                                <ArrowRight className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                            </a>
                        ) : (
                            /* Schalter aus: «Angebot anfragen» (#anfrage) ist die Haupthandlung, nie doppelt als Textlink */
                            <a
                                href={`#${ANFRAGE_ID}`}
                                onClick={anfrageVorbelegen}
                                data-ki-demo-anfrage=""
                                data-blatt-haupt=""
                                className={`${styles.knopf} ${KNOPF_BASIS} bg-[#1f7a35] text-white shadow-lg shadow-[#1f7a35]/30 hover:bg-[#1a6a2e]`}
                            >
                                Angebot anfragen
                                <ArrowRight className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                            </a>
                        )}
                        <div className="flex flex-wrap items-center justify-center gap-x-2">
                            {REGISTRIERUNG_AKTIV && (
                                /* natives <a> wegen des Hashs; Firma wie beim Desktop-Link (AUFTRAG-114) im Formular vorbelegt */
                                <a href={`#${ANFRAGE_ID}`} onClick={anfrageVorbelegen} data-ki-demo-anfrage="" data-blatt-link="" className={BLATT_LINK}>
                                    Angebot anfragen
                                </a>
                            )}
                            <button type="button" id="ki-demo-nochmals-testen" data-blatt-link="" onClick={andereWebsite} className={BLATT_LINK}>
                                Nochmals testen
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    };
    // K3.4: gemessen, ob der gekürzte Absatz mehr Zeilen hätte («Mehr anzeigen» nur dann; AUFTRAG-123 Z7: sechs statt acht)
    const zfText = kompakt && zustand === 'beendet' ? (auftrag?.zusammenfassung ?? '') : null;
    useLayoutEffect(() => {
        const el = zfRef.current;
        if (zfText === null || !el || mehrOffen) return;
        // [09.11.2026] Warum: AUFTRAG-123c (N6) — an sechs Zeilenhöhen gemessen statt an der gekürzten Höhe: im Füllmodus ist die
        // Zeilenbegrenzung aus (CSS), das Ergebnis muss trotzdem dasselbe sein (natürliche Blatthöhe mit «Mehr anzeigen», s. N6)
        const zeile = parseFloat(getComputedStyle(el).lineHeight);
        setZfLang(el.scrollHeight > (Number.isFinite(zeile) ? zeile * 6 : el.clientHeight) + 1);
    }, [zfText, mehrOffen]);
    /*
     * [09.11.2026] Warum: AUFTRAG-123c (N6) — Schattenrand unten am Zusammenfassungs-Kasten (wie Trefferliste/.blattRest), genau
     * dann, wenn im Füllmodus noch Text unter dem Rand liegt (und nicht ans Ende gescrollt). Ohne Füllung (Tablet) wie bisher ohne.
     */
    useEffect(() => {
        const el = zfKastenRef.current;
        if (!kompakt || zustand !== 'beendet' || !el) return;
        const pruefen = () => {
            const fuellt = aktionRef.current?.getAttribute('data-fuellen') === 'true';
            el.setAttribute('data-ueberlauf', fuellt && el.scrollHeight - el.clientHeight - el.scrollTop > 2 ? 'true' : 'false');
        };
        pruefen();
        el.addEventListener('scroll', pruefen, { passive: true });
        const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(pruefen);
        ro?.observe(el);
        if (el.firstElementChild) ro?.observe(el.firstElementChild);
        return () => {
            el.removeEventListener('scroll', pruefen);
            ro?.disconnect();
        };
    }, [kompakt, zustand]);

    return (
        <div className={styles.buehne} data-demo-phase={zustand} data-wissen="faq-3" data-sprachweg="ia" ref={buehneRef} data-kompakt={kompakt ? 'true' : undefined}>
            <div className={styles.intro}>{children}</div>

            {/* AUFTRAG-121 (K1): mobil ab dem Scan statt Hero und Konsole eine Zeile (44 px): Website und «Ändern» */}
            {kompakt && (
                <div className={`${styles.kompaktZeile} flex items-center gap-2.5 rounded-2xl bg-card pl-4 pr-1 ring-1 ring-border shadow-sm`} data-ki-demo-kompakt="">
                    <Globe className="w-4 h-4 flex-shrink-0 text-text-secondary" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-text-primary" data-host="">
                        {host || eingabe}
                    </span>
                    <button
                        type="button"
                        id="ki-demo-aendern"
                        onClick={andereWebsite}
                        disabled={imAnruf}
                        aria-label="Website ändern"
                        className="flex-shrink-0 h-11 px-3 text-sm font-semibold text-text-primary underline underline-offset-2 hover:no-underline disabled:opacity-50 disabled:no-underline disabled:cursor-not-allowed"
                    >
                        Ändern
                    </button>
                </div>
            )}

            {/* Konsole: Eingabe der Website */}
            <div className={styles.konsole}>
                <form onSubmit={starteScan} noValidate aria-label="Website scannen">
                    <label htmlFor="ki-demo-url" className="sr-only">
                        Ihre Website
                    </label>
                    <div className={`${styles.feld} flex flex-col sm:flex-row gap-2 rounded-[1.35rem] border border-border bg-card p-2 shadow-[0_20px_50px_-30px_rgba(10,18,10,0.35)]`}>
                        <div className="relative flex-1 min-w-0">
                            <Globe className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-secondary" aria-hidden="true" />
                            <input
                                ref={eingabeRef}
                                id="ki-demo-url"
                                type="text"
                                inputMode="url"
                                autoComplete="url"
                                autoCapitalize="none"
                                spellCheck={false}
                                value={zustand === 'eingabe' ? eingabe : host || eingabe}
                                onChange={(e) => setEingabe(e.target.value)}
                                readOnly={zustand !== 'eingabe'}
                                placeholder="Ihre Website, z. B. muster-ag.ch"
                                aria-invalid={!!scanFehler}
                                aria-describedby={scanFehler ? 'ki-demo-url-fehler' : 'ki-demo-vertrauen'}
                                className="w-full h-14 pl-12 pr-4 rounded-2xl bg-transparent text-text-primary text-lg placeholder:text-text-secondary/80 focus:outline-none read-only:text-text-secondary"
                            />
                        </div>
                        {/* Während der Anfrage «Wird gescannt …»; danach «Andere Website» (Zurücksetzen) */}
                        {zustand === 'eingabe' || (zustand === 'scan' && !karte && schritte.length <= 1) ? (
                            <div className="sm:w-auto sm:min-w-[13.5rem]">
                                <PrimaerKnopf
                                    zustand={zustand}
                                    name={name}
                                    type="submit"
                                    id="ki-demo-scan-knopf"
                                    gesperrt={zustand === 'eingabe' && (scanGesperrt || !turnstileSiteKey)}
                                    ueberschreibung={zustand === 'eingabe' && scanAusstehend ? { text: 'Einen Moment …', symbol: 'spinner', deaktiviert: true } : undefined}
                                />
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={andereWebsite}
                                disabled={imAnruf}
                                className="sm:min-w-[13.5rem] inline-flex items-center justify-center gap-2 h-14 px-6 rounded-2xl border-2 border-border text-text-primary text-base font-semibold hover:border-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                                Andere Website
                            </button>
                        )}
                    </div>
                    {/* Sicherheitsprüfung des Scans (Aktion onecall_scan): unsichtbar, solange keine Interaktion nötig ist */}
                    {zustand === 'eingabe' && turnstileSiteKey && (
                        <div className="mt-2">
                            <div ref={scanSicherheit.behaelterRef} data-turnstile={TURNSTILE_AKTION.scan} data-status={scanSicherheit.status} className="empty:hidden" />
                            {scanSicherheit.status === 'fehler' && (
                                <p role="alert" className="mt-1 text-sm font-medium text-red-700 dark:text-red-300">
                                    {SICHERHEIT_TEXT.fehler}{' '}
                                    <button type="button" onClick={scanSicherheit.neu} className="font-semibold underline underline-offset-2 hover:no-underline">
                                        {SICHERHEIT_TEXT.erneut}
                                    </button>
                                </p>
                            )}
                        </div>
                    )}
                    {zustand === 'eingabe' && !turnstileSiteKey && (
                        <p role="alert" className="mt-3 text-sm font-medium text-red-700 dark:text-red-300" data-ki-demo-nicht-verfuegbar="">
                            {SICHERHEIT_TEXT.nichtVerfuegbar}{' '}
                            <Link href={KONTAKT_HREF} className="font-semibold underline underline-offset-2 hover:no-underline">
                                Kontakt aufnehmen
                            </Link>
                        </p>
                    )}
                    {scanFehler && (
                        <p id="ki-demo-url-fehler" role="alert" className="mt-3 text-sm font-medium text-red-700 dark:text-red-300">
                            {scanFehler}
                            {scanGesperrt && (
                                <>
                                    {' '}
                                    <Link href={KONTAKT_HREF} className="font-semibold underline underline-offset-2 hover:no-underline">
                                        Kontakt aufnehmen
                                    </Link>
                                </>
                            )}
                        </p>
                    )}
                </form>

                <p id="ki-demo-vertrauen" className="mt-4 text-sm text-text-secondary">
                    Kostenlos · Ohne Anmeldung · Keine Werbeanrufe
                </p>
                {/* Direkter Weg ins Portal, von der Demo aus immer sichtbar (ohne Kundendaten im Link); nur mit Build-Schalter */}
                {REGISTRIERUNG_AKTIV && (
                    <p className="mt-1 text-sm text-text-secondary">
                        Schon überzeugt?{' '}
                        <a href={REGISTRIEREN_HREF} data-ki-demo-registrieren="" className="font-semibold text-text-primary underline underline-offset-2 hover:no-underline">
                            {REGISTRIEREN_TEXT}
                        </a>
                    </p>
                )}

                {/* Belege (Leerlauf) bzw. Funde (ab Scan) im selben Platz */}
                <div className={`${styles.fundzeile} mt-5`}>
                    {zustand === 'eingabe' ? (
                        <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
                            {[
                                { icon: Languages, text: 'Deutsch und Englisch, Schweizerdeutsch in Erprobung' },
                                { icon: PhoneCall, text: 'Testanruf auf Ihr Telefon' },
                                { icon: BookOpen, text: 'Ihre Website als Wissen' },
                            ].map(({ icon: Icon, text }) => (
                                <li key={text} className="flex items-start gap-2.5 text-sm font-medium text-text-primary leading-snug">
                                    <span className="mt-0.5 flex-shrink-0 w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center" aria-hidden="true">
                                        <Icon className="w-3.5 h-3.5" />
                                    </span>
                                    {text}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <ul className="flex flex-wrap gap-2" aria-label="Gefunden">
                            {chips.map((c) => (
                                <li
                                    key={c.id}
                                    className={`${styles.chip} inline-flex items-center gap-2 h-8 sm:h-9 rounded-full border border-border bg-card pl-1 sm:pl-1.5 pr-3 sm:pr-3.5 text-[0.8125rem] sm:text-sm font-medium text-text-primary`}
                                >
                                    {c.logoSrc ? (
                                        <span className="h-6 rounded-full px-2 flex items-center ring-1 ring-black/5" style={{ background: c.logoGrund ?? '#FFFFFF' }}>
                                            {/* eslint-disable-next-line @next/next/no-img-element -- eigener Proxy */}
                                            <img src={c.logoSrc} alt="" className="block h-4 w-auto max-w-[4.5rem] object-contain" />
                                        </span>
                                    ) : c.farbe ? (
                                        <span className="w-6 h-6 rounded-full ring-1 ring-black/10" style={{ background: c.farbe }} aria-hidden="true" />
                                    ) : (
                                        <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center" aria-hidden="true">
                                            {c.icon === 'telefon' ? <Phone className="w-3.5 h-3.5" /> : c.icon === 'zeiten' ? <Clock className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
                                        </span>
                                    )}
                                    {c.id === 'farbe' ? <span className="tabular-nums">{c.text}</span> : c.text}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {/* Lebendes Telefon — ab lg läuft es während Scan, Karte und Anruf mit (sticky bis zum Ende der Bühne).
                [09.11.2026] Warum: AUFTRAG-122 Telefon als Bühne, Karte darüber — mobil wieder immer gerendert; im
                Kompaktmodus füllt es die Bühne (CSS), die Handlungskarte liegt unten darüber (DOM danach). */}
            <div
                className={`${styles.telefonBereich} scroll-mt-20 focus:outline-none`}
                ref={telefonRef}
                data-mitlaufen={zustand !== 'eingabe' ? 'true' : undefined}
                tabIndex={-1}
            >
                <Telefon
                    zustand={zustand}
                    host={host}
                    welleFarbe={telefonWelle}
                    schritte={schritteAnzeige}
                    karte={kartenAnzeige}
                    sprache={sprache}
                    onSprache={setSprache}
                    dauerSek={dauerSek}
                    zusammenfassung={auftrag?.zusammenfassung ?? null}
                    zusammenfassungFolgt={!!auftrag?.zusammenfassungFolgt}
                    fehlerGrund={auftrag?.grund ?? null}
                />
            </div>

            {/* Aktion: Testanruf. Ab dem Scan ist der Platz reserviert (Platzhalter), danach bleibt
                das Formular stehen und nur der Button wechselt — keine Layout-Sprünge beim Polling.
                AUFTRAG-122 (S3): mobil in den passiven Phasen nicht gerendert (karteDa). */}
            <div className={styles.aktion}>
                {karteDa && (
                    <section
                        ref={aktionRef}
                        aria-labelledby="ki-demo-anruf-titel"
                        // AUFTRAG-120/121: mobil fokussierbar (Fokus nach dem Anruf-Knopf, K7), am Desktop unverändert
                        tabIndex={istMobil ? -1 : undefined}
                        // [09.11.2026] Warum: AUFTRAG-123 (Z3) — mobil ein Blatt: Höhe = Inhalt (höchstens Bühne), Innenabstand 20 px,
                        // Schatten nach oben; data-blatt = Art (bei «pruefen» unsichtbar). Die feste Firmen-Höhe aus A-122 entfällt.
                        data-blatt={blattArt}
                        className={`${styles.einblenden} ${styles.aktionKarte} rounded-[1.75rem] border border-border bg-card ${kompakt ? 'p-5' : 'p-5 sm:p-7'} ${kompakt ? BLATT_SCHATTEN : 'shadow-[0_30px_60px_-40px_rgba(10,18,10,0.45)]'} focus:outline-none`}
                        // AUFTRAG-121 (K3): mobil Höhe aus dem CSS, dort keine Mindesthöhe
                        style={aktionMin && !kompakt ? { minHeight: aktionMin } : undefined}
                    >
                        {/* [09.11.2026] Warum: AUFTRAG-123 (Z3) — mobil keine Schrittzeile mehr (ein Gedanke pro Blatt; der Fortschritt steht im Telefon) */}
                        {schrittText && !kompakt && schrittZeile(schrittText)}
                        {kompakt && (zustand === 'beendet' || zustand === 'fehler') ? (
                            kompaktEnde()
                        ) : kompakt && vorAnruf ? (
                            // mobil: Eingabe schon während des Scans. Beim Wählen bleibt das Telefon frei.
                            kompaktFormular()
                        ) : zustand === 'beendet' && karte && kartenAnzeige ? (
                            <>
                                <h2 id="ki-demo-anruf-titel" className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">
                                    Ihre Zusammenfassung
                                </h2>
                                <div className="mt-4 space-y-5">
                                    <div className="rounded-2xl bg-surface border border-border p-4 sm:p-5">
                                        <p className="text-text-primary leading-relaxed">{zusammenfassungText(auftrag?.zusammenfassung, !!auftrag?.zusammenfassungFolgt)}</p>
                                        {auftrag?.dauer_s !== null && auftrag?.dauer_s !== undefined && (
                                            <p className="mt-2 text-sm text-text-secondary tabular-nums">Dauer: {dauerAnzeige(auftrag.dauer_s)} Min.</p>
                                        )}
                                    </div>
                                    <PrimaerKnopf zustand={zustand} name={kartenAnzeige.name} type="button" onClick={nochmals} id="ki-demo-anruf-knopf" />
                                    <div className="pt-1">
                                        <p className="text-text-secondary leading-relaxed">{NACH_GESPRAECH}</p>
                                        {/*
                                         * [31.10.2026] AUFTRAG-114: führt auf das Formular «Assistent anfragen» dieser Seite
                                         * (#anfrage) statt auf /kontakt; natives <a> wegen des Hashs. Die getestete Firma
                                         * (Name aus dem Scan) steht dort im Feld «Firma» vor —
                                         * per sessionStorage, das Formular löscht den Schlüssel nach dem Lesen.
                                         */}
                                        {REGISTRIERUNG_AKTIV ? (
                                            <>
                                                {/* Direkter Weg ins Portal: kostenlos, Konto startet als Entwurf; keine Kundendaten im Link */}
                                                <a
                                                    href={REGISTRIEREN_HREF}
                                                    data-ki-demo-registrieren=""
                                                    className={`${styles.knopf} ${KNOPF_BASIS} mt-4 bg-[#1f7a35] text-white shadow-lg shadow-[#1f7a35]/30 hover:bg-[#1a6a2e]`}
                                                >
                                                    {REGISTRIEREN_TEXT}
                                                    <ArrowRight className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                                                </a>
                                                <a
                                                    href={ANFRAGE_HREF}
                                                    onClick={() => anfrageFirmaMerken(karte.profil.firma)}
                                                    data-ki-demo-anfrage=""
                                                    className="mt-3 flex min-h-[44px] items-center justify-center text-sm font-semibold text-text-primary underline underline-offset-2 hover:no-underline"
                                                >
                                                    So bekommt Ihre Firma diesen Assistenten
                                                </a>
                                            </>
                                        ) : (
                                            /* Schalter aus: der Anfrage-Weg (#anfrage, Firma vorbelegt) ist die Haupthandlung, ohne zweiten Knopf */
                                            <a
                                                href={ANFRAGE_HREF}
                                                onClick={() => anfrageFirmaMerken(karte.profil.firma)}
                                                data-ki-demo-anfrage=""
                                                className={`${styles.knopf} ${KNOPF_BASIS} mt-4 bg-[#1f7a35] text-white shadow-lg shadow-[#1f7a35]/30 hover:bg-[#1a6a2e]`}
                                            >
                                                Angebot anfragen
                                                <ArrowRight className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </>
                        ) : (
                            anrufFormular()
                        )}
                    </section>
                )}
            </div>

            {/* AUFTRAG-100: Statuszeile mobil (fest unter dem Header, 48 px), solange das Telefon nicht im Bild ist.
                [09.11.2026] Warum: AUFTRAG-121 (K2/K4) — im Kompaktmodus (Handy ab dem Scan; seit AUFTRAG-122 mit dem Telefon
                als Bühne im Bild) steht die Zeile immer, zeigt Schritt und Fund bzw. den Anrufstand und rechts den Fortschritt («3/8») statt
                «Zum Telefon»; sie springt nirgends hin (nur Anzeige, für Screenreader spricht die Live-Region unten);
                die Aktionskarte ist immer im Bild. */}
            <button
                type="button"
                onClick={kompakt ? undefined : zumTelefon}
                className={styles.statuszeile}
                data-sichtbar={statusSichtbar ? 'true' : undefined}
                data-kompakt={kompakt ? 'true' : undefined}
                aria-hidden={!statusSichtbar || kompakt || undefined}
                tabIndex={statusSichtbar && !kompakt ? 0 : -1}
                data-zustand={zustand}
            >
                <span className="container mx-auto flex h-full items-center gap-3 px-4 text-left">
                    {/* key: jedes Zeichen ist ein neues Element (kein Umbau eines bestehenden = keine Layout-Verschiebung) */}
                    <span key={statusZeile?.zeichen ?? 'leer'} className="flex h-7 w-7 flex-shrink-0 items-center justify-center" aria-hidden="true">
                        {statusZeile?.zeichen === 'scan' ? (
                            <Loader2 className="h-5 w-5 text-primary motion-safe:animate-spin" />
                        ) : statusZeile?.zeichen === 'farbe' ? (
                            <span className="h-4 w-4 rounded-full ring-2 ring-black/10 dark:ring-white/15" style={{ background: statusZeile.farbe ?? GRUEN_LEERLAUF }} />
                        ) : statusZeile?.zeichen === 'puls' ? (
                            <span className={`${styles.puls} text-primary`} />
                        ) : statusZeile?.zeichen === 'welle' ? (
                            <span className={`${styles.knopfWelle} text-[#1f7a35] dark:text-primary`}>
                                <span />
                                <span />
                                <span />
                                <span />
                                <span />
                            </span>
                        ) : statusZeile?.zeichen === 'fehler' ? (
                            <X className="h-5 w-5 text-red-600 dark:text-red-400" strokeWidth={2.6} />
                        ) : (
                            <Check className="h-5 w-5 text-primary" strokeWidth={2.6} />
                        )}
                    </span>
                    <span key="telefon-text" className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-xs text-text-secondary tabular-nums">{statusZeile?.kopf}</span>
                        <span className="block truncate text-sm font-semibold text-text-primary tabular-nums">{statusZeile?.text}</span>
                    </span>
                    {kompakt ? (
                        statusZeile?.fortschritt && (
                            <span key="fortschritt" className="inline-flex flex-shrink-0 items-center rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-text-primary tabular-nums" data-ki-demo-fortschritt="">
                                {statusZeile.fortschritt}
                            </span>
                        )
                    ) : (
                        <span key="telefon-pill" className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-text-primary">
                            Zum Telefon
                            {sicht.oben ? <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />}
                        </span>
                    )}
                </span>
            </button>

            {/* Ansage der Zustandswechsel für Screenreader */}
            <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                {zustand === 'fehler'
                    ? `${fehlerMeldung(auftrag?.grund).text.replace(/:$/, '')}: 052 222 18 18.`
                    : wunsch && vorAnruf
                  ? `${HINWEIS.wartetAufDaten} Das Telefon klingelt gleich.`
                  : ansage(zustand, name, firma)}
            </p>
        </div>
    );
}
