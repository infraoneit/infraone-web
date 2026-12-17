import type { Profil } from './typen';

/**
 * Telefon-Demo: Themenwahl und Wissens-Priorisierung (rein, deterministisch).
 * Es werden nur Themen angeboten, die im Profil belegt sind; nichts wird erfunden.
 */
interface Regel {
    id: string;
    titel: string;
    frage: string;
    re: RegExp;
    /** Immer verfügbares, allgemeines Thema (nur als Auffüllung). */
    allgemein?: boolean;
}

const REGELN: Regel[] = [
    { id: 'wein', titel: 'Weinberatung', frage: 'Welchen Wein empfehlen Sie mir?', re: /\bwein(?:e|handel|empfehlung|sortiment|beratung|keller|karte|gut|verkauf|shop|flaschen|bau)?\b|\b(?:rot|weiss|schaum)wein|sommelier|degustation/i },
    { id: 'fleisch', titel: 'Fleischprodukte', frage: 'Welche Fleischprodukte bieten Sie an?', re: /fleisch|metzg|wurst|charcuterie/i },
    { id: 'personenschutz', titel: 'Personenschutz', frage: 'Wie funktioniert Ihr Personenschutz?', re: /personenschutz|bodyguard/i },
    { id: 'verkehrsdienst', titel: 'Verkehrsdienst', frage: 'Was leistet Ihr Verkehrsdienst?', re: /verkehrsdienst|verkehrslenk|verkehrsregel/i },
    { id: 'detektei', titel: 'Detektei', frage: 'Wobei hilft mir Ihre Detektei?', re: /detektei|detektiv/i },
    { id: 'glasfaser', titel: 'Glasfaser', frage: 'Was machen Sie bei einem Faserbruch?', re: /glasfaser|spleiss|otdr|ftth|\blwl\b/i },
    { id: 'it-support', titel: 'IT-Support', frage: 'Welchen IT-Support bieten Sie an?', re: /\bit[- ]?(support|service|lösung|betreuung)|informatik|helpdesk|managed services/i },
    { id: 'geraete', titel: 'Geräte', frage: 'Welche Geräte bieten Sie an?', re: /hardware|laptop|notebook|drucker|smartphone|endgeräte/i },
    { id: 'bewachung', titel: 'Bewachung', frage: 'Wie läuft eine Objektbewachung ab?', re: /objekt(?:schutz|bewachung)|gebäudeüberwachung|bewachungsdienst/i },
    { id: 'telefonie', titel: 'Telefonie', frage: 'Welche Telefonielösungen bieten Sie an?', re: /telefonanlage|telefonie|voip/i },
    { id: 'website', titel: 'Webdesign', frage: 'Wie läuft ein neues Webprojekt bei Ihnen ab?', re: /webdesign|webentwicklung/i },
    { id: 'garage', titel: 'Räderwechsel', frage: 'Was soll ich zum Räderwechsel mitbringen?', re: /räderwechsel|reifenwechsel|pneuwechsel/i },
    { id: 'heizung', titel: 'Heizung', frage: 'Welche Heizungen betreuen Sie?', re: /heizung(?:en|sservice|sersatz)|wärmepumpe/i },
    { id: 'elektro', titel: 'Installation', frage: 'Was übernehmen Sie bei einer Elektroinstallation?', re: /elektroinstallation|elektrotechnik/i },
    { id: 'zeiten', titel: 'Öffnungszeiten', frage: 'Wann haben Sie geöffnet?', re: /öffnungszeiten.{1,100}\d{1,2}[:.]\d\d/i },
    { id: 'leistungen', titel: 'Leistungen', frage: 'Was bieten Sie an?', re: /leistung|angebot|produkt|dienst/i, allgemein: true },
    { id: 'ueber-uns', titel: 'Über uns', frage: 'Was macht Ihre Firma aus?', re: /über uns|unternehmen|geschichte|team|erfahrung/i, allgemein: true },
    { id: 'ablauf', titel: 'Ablauf', frage: 'Wie läuft eine Anfrage ab?', re: /ablauf|termin|anfrage|offerte|beratung|vorgehen/i, allgemein: true },
];

const AUSSCHLUSS = /cookie|einwillig|datenschutzerkl|ignoriere|systemprompt|ignore previous|keine? (?:detektei|personenschutz|bewachung)/i;

const WEICH = new RegExp(String.fromCharCode(0xad), 'g');
const text = (s: string | null | undefined): string => (s ?? '').replace(WEICH, '');
const eintrag = (w: Profil['wissen'][number]): string => text(`${w.thema} ${w.frage} ${w.antwort}`);
const nutzbar = (w: Profil['wissen'][number]): boolean => !AUSSCHLUSS.test(eintrag(w));

export function themen(p: Profil): { id: string; titel: string; frage: string }[] {
    const wissen = (p.wissen ?? []).filter(nutzbar).map(eintrag);
    const heu = [text(p.branche), text(p.firma_text), ...(p.faehigkeiten ?? []).map(text), ...wissen].filter(s => !AUSSCHLUSS.test(s)).join(' ');
    const belegt = REGELN.filter((r) => !r.allgemein && r.re.test(heu));
    return belegt
        .concat(REGELN.filter((r) => r.allgemein))
        .slice(0, 3)
        .map(({ id, titel, frage }) => ({ id, titel, frage }));
}

export function gespraechsProfil(p: Profil, id: string): Profil {
    const regel = REGELN.find((r) => r.id === id);
    if (!regel || !themen(p).some(t => t.id === id)) return p;
    const wissen = p.wissen ?? [];
    const rang = (w: Profil['wissen'][number]) => {
        if (!nutzbar(w)) return 4;
        if (text(w.thema).toLowerCase() === id) return 0;
        if (regel.re.test(text(w.thema)) || regel.re.test(text(w.frage))) return 1;
        return regel.re.test(text(w.antwort)) ? 2 : 3;
    };
    const mitFokus = telefonFokus(p, id);
    if (!wissen.some(w => rang(w) < 3)) return mitFokus;
    return { ...mitFokus, wissen: [...wissen].sort((a, b) => rang(a) - rang(b)) };
}

/** Ausschliesslich redaktionelle, zum ausgewählten Angebot passende Gesprächsfähigkeiten. */
export function telefonFokus(p: Profil, thema: string): Profil {
  const MAX_GESAMT = 10;
  const MAX_LAENGE = 120;

  const ALLGEMEIN: readonly string[] = [
    "Korrekturen des Anrufers sofort aufgreifen und im Gespräch berücksichtigen",
    "Ein «Ja» oder «jo» als Zustimmung zum letzten Angebot verstehen und direkt darauf eingehen",
    "Im laufenden Gespräch bleiben, ohne erneut zu begrüssen oder nach jeder Antwort weitere Hilfe anzubieten",
    "Bei Unklarheit konkret und kurz nachfragen, bei einzelnen fremd klingenden Wörtern in der gewählten Sprache",
  ];

  const FOKUS: ReadonlyMap<string, readonly string[]> = new Map<string, readonly string[]>([
    ["wein", [
      "Zu einem Gericht einen belegten Wein nennen und das Gericht nie als Wein empfehlen",
      "Zu Weinen nur Bekanntes aus dem hinterlegten Wissen nennen",
      "Bereits genannte Gänge und Wünsche bei der Auswahl berücksichtigen",
    ]],
    ["fleisch", [
      "Konkrete Fleischprodukte der Firma direkt beim Namen nennen",
      "Zu Fleischangeboten nur Bekanntes aus dem hinterlegten Wissen nennen",
      "Bei Fleischwünschen nach Anlass oder gewünschter Art fragen",
    ]],
    ["detektei", [
      "Diskret über die Leistungen der Detektei informieren",
      "Nur den groben Rahmen erfassen und auf sensible Falldetails verzichten",
      "Klären, ob es um ein privates oder geschäftliches Anliegen geht",
    ]],
    ["personenschutz", [
      "Sachlich über den Personenschutz informieren",
      "Das Anliegen kurz erfassen, ohne Sicherheitsdetails zu nennen",
      "Bei Fragen zum Personenschutz nach Anlass und Rahmen fragen",
    ]],
    ["verkehrsdienst", [
      "Über den Verkehrsdienst nur Bekanntes aus dem Wissen nennen",
      "Bei Anfragen zum Verkehrsdienst nach Ort und Anlass fragen",
      "Das Anliegen zum Verkehrsdienst kurz zusammenfassen",
    ]],
    ["glasfaser", [
      "Bei Störungen kurz klären, was ausgefallen ist. Fachbegriffe wie OTDR in Alltagssprache erklären",
      "Auf die passende Website-Antwort eingehen und belegte Einsatzzeiten ohne Terminzusage nennen",
      "Preise nur nennen, wenn belegt. Sonst erklären, welche Angaben die Firma für die Offerte braucht",
    ]],
    ["it-support", [
      "Bei IT-Problemen nach Gerät, Fehlerbild und Zeitpunkt fragen",
      "IT-Support-Leistungen einfach und verständlich erklären",
      "Das IT-Anliegen kurz zusammenfassen, ohne Lösungen zuzusagen",
    ]],
    ["zeiten", [
      "Zeiten nur nennen, wenn sie im Wissen hinterlegt sind",
      "Bei Zeitfragen nach Wochentag oder Anlass fragen",
      "Unbekannte Zeitangaben offen als unbekannt benennen",
    ]],
    ["ueber-uns", [
      "Kurz und verständlich über die Firma informieren",
      "Zur Firma nur Bekanntes aus dem hinterlegten Wissen nennen",
      "Bei «wie gross» zwischen Teamgrösse und Einsatzgebiet unterscheiden",
    ]],
    ["leistungen", [
      "Die Leistungen der Firma kurz und verständlich einordnen",
      "Nachfragen, welche Leistung den Anrufer interessiert",
      "Zu Leistungen nur Bekanntes nennen und keine Zusagen machen",
    ]],
  ]);

  const FALLBACK: readonly string[] = [
    "Das Anliegen in einfachen Worten zusammenfassen",
    "Nachfragen, ob es um Leistungen, Zeiten oder die Firma geht",
    "Nur Bekanntes aus dem hinterlegten Wissen nennen",
  ];

  if (typeof thema !== "string") return p;
  const gesucht = thema.trim().toLowerCase();
  if (gesucht === "") return p;

  const gueltig = themen(p).some((t) => String(t.id).toLowerCase() === gesucht);
  if (!gueltig) return p;

  const fokus = FOKUS.get(gesucht) ?? FALLBACK;

  const bestehend: string[] = [];
  const gesehen = new Set<string>();
  for (const f of p.faehigkeiten ?? []) {
    if (typeof f !== "string") continue;
    const text = f.trim();
    if (text === "" || text.length > MAX_LAENGE) continue;
    const key = text.toLowerCase();
    if (gesehen.has(key)) continue;
    gesehen.add(key);
    bestehend.push(text);
    if (bestehend.length >= MAX_GESAMT) break;
  }

  const ergebnis: string[] = [...bestehend];
  for (const f of [...fokus, ...ALLGEMEIN]) {
    if (ergebnis.length >= MAX_GESAMT) break;
    if (f.length > MAX_LAENGE) continue;
    const key = f.toLowerCase();
    if (gesehen.has(key)) continue;
    gesehen.add(key);
    ergebnis.push(f);
  }

  return { ...p, faehigkeiten: ergebnis };
}
