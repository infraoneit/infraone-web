// Preislogik für den Modus «Fixkosten senken» im Kostenrechner (AUFTRAG-009).
// Ausschliesslich Listenpreise. Nichts runden, nichts erfinden.
//
// [10.12.2026] Korrektur des Preismodells (Inhaber: «rechnet die peoplefone
// Produkte falsch»). Bisher wurde eine «vPBX Grundgebühr» (15 bzw. 25) ZUSÄTZLICH
// zum Benutzerpaket (25/35/55/75) addiert. Das war doppelt gezählt: Bei peoplefone
// ist der Staffelpreis bereits der Gesamtpreis der Anlage für die Benutzerstufe,
// eine separate Grundgebühr gibt es nicht. «ab CHF 15» und «ab CHF 25» sind die
// kleinsten Stufen von vPBX BASIC bzw. vPBX PLUS.
// Belege (abgerufen am 10.12.2026):
// - peoplefone.com, «Kostenübersicht peoplefone vPBX» (24 Monate):
//   BASIC 1–5 = 15, 6–10 = 25; PLUS 1–5 = 25, 6–10 = 35, 11–20 = 55, 21–30 = 75
// - Rechner auf cloud-telefonanlagen.ch (eigene Seite), gleiche Tabelle,
//   Summe = Lizenzpaket + Flat-Pakete + Softphones (nur BASIC) + Rufnummern
//   + Internet + feste IP
// - Softphone bei BASIC: CHF 2 pro Benutzer und Monat, bei PLUS inklusive
// - FLAT CH 19 / FLAT CH & EU 22 pro Paket, buchbar ab 2 Benutzern
// - iway (Inhaber 10.12.2026, iway.ch): 1 Gbit/s CHF 45, 10 Gbit/s CHF 49 pro Monat

export type VpbxModell = 'basic' | 'plus';
export type FlatrateOption = 'keine' | 'ch' | 'cheu';
export type InternetOption = 'kein' | '1g' | '10g';

// Anzahl Rufnummern (DIDs): echte Preisstufen (Einzelnummer vs. Nummernblock).
// Der Optionswert ist die Obergrenze der Stufe.
export type RufnummernOption = 1 | 5 | 10 | 20;
export const RUFNUMMERN_OPTIONEN: RufnummernOption[] = [1, 5, 10, 20];

export function rufnummernLabel(option: RufnummernOption): string {
    if (option === 1) return '1 (Einzelnummer)';
    if (option === 5) return '2–5';
    if (option === 10) return '6–10';
    return '11–20';
}

// Lizenzpakete: Pauschale pro Benutzerstufe (nicht pro Benutzer), 24 Monate Laufzeit.
interface LizenzStufe {
    max: number;
    preis: number;
    label: string;
}

export const LIZENZPAKETE: Record<VpbxModell, LizenzStufe[]> = {
    basic: [
        { max: 5, preis: 15, label: '1–5' },
        { max: 10, preis: 25, label: '6–10' },
    ],
    plus: [
        { max: 5, preis: 25, label: '1–5' },
        { max: 10, preis: 35, label: '6–10' },
        { max: 20, preis: 55, label: '11–20' },
        { max: 30, preis: 75, label: '21–30' },
    ],
};

export const MODELL_NAME: Record<VpbxModell, string> = {
    basic: 'vPBX BASIC',
    plus: 'vPBX PLUS',
};

export const MAX_BENUTZER = 150;
export const MAX_BENUTZER_BASIC = 10; // vPBX BASIC gibt es nur bis 10 Benutzer
export const OFFERTE_AB_BENUTZER = 30; // darüber: individuelle Offerte, keine Summe

export const PREIS_SOFTPHONE_BASIC = 2; // pro Benutzer und Monat; bei vPBX PLUS inklusive
export const PREIS_FLATRATE_CH = 19; // pro Paket: 1000 Min Festnetz / 200 Min Mobil
export const PREIS_FLATRATE_CH_EU = 22; // pro Paket: 1000 Min Festnetz / 300 Min Mobil
export const FLATRATE_AB_BENUTZER = 2; // Flat-Pakete sind ab 2 Benutzern buchbar
// Rufnummern-Monatspreise nach Stufe:
// 1 Nummer 5.– · 2–5 Nummern 10.– · 6–10 Nummern 15.– · 11–20 Nummern 30.–
export const PREIS_DID_STUFEN: Record<RufnummernOption, number> = {
    1: 5,
    5: 10,
    10: 15,
    20: 30,
};
export const PREIS_INTERNET_1GBIT = 45;
export const PREIS_INTERNET_10GBIT = 49;
export const PREIS_FESTE_IP = 10;

export const INTERNET_PREIS: Record<InternetOption, number> = {
    kein: 0,
    '1g': PREIS_INTERNET_1GBIT,
    '10g': PREIS_INTERNET_10GBIT,
};

export const INTERNET_LABEL: Record<InternetOption, string> = {
    kein: 'Kein Internet',
    '1g': 'Internet 1 Gbit/s Glasfaser (iway)',
    '10g': 'Internet 10 Gbit/s Glasfaser (iway)',
};

// Lizenzpaket der passenden Stufe. null = keine Summe möglich:
// unter 1 Benutzer, BASIC über 10 Benutzer oder über 30 Benutzer (Offerten-Pfad).
export function lizenzPaket(modell: VpbxModell, benutzer: number): LizenzStufe | null {
    if (benutzer < 1 || benutzer > OFFERTE_AB_BENUTZER) return null;
    return LIZENZPAKETE[modell].find((stufe) => benutzer <= stufe.max) ?? null;
}

export function didBlockPreis(rufnummern: RufnummernOption): number {
    return PREIS_DID_STUFEN[rufnummern];
}

export interface PaketPosition {
    label: string;
    preis: number;
}

export interface InfraOnePaket {
    positionen: PaketPosition[];
    summe: number;
}

export interface PaketEingabe {
    modell: VpbxModell;
    benutzer: number;
    flatrate: FlatrateOption;
    /** Anzahl Flat-Pakete (mindestens 1, höchstens so viele wie Benutzer) */
    flatPakete?: number;
    /** Softphone-Lizenzen bei vPBX BASIC (0 bis Anzahl Benutzer); bei PLUS inklusive */
    softphones?: number;
    rufnummern?: RufnummernOption;
    internet?: InternetOption;
    festeIp?: boolean;
}

function begrenze(wert: number, min: number, max: number): number {
    if (!Number.isFinite(wert)) return min;
    return Math.min(max, Math.max(min, Math.floor(wert)));
}

// null = keine Summe anzeigen (über 30 Benutzer → Offerten-Pfad, oder das
// gewählte Modell gibt es für diese Benutzerzahl nicht).
export function berechneInfraOnePaket(eingabe: PaketEingabe): InfraOnePaket | null {
    const { modell, benutzer, flatrate } = eingabe;
    const rufnummern = eingabe.rufnummern ?? 5;
    const internet = eingabe.internet ?? 'kein';

    const stufe = lizenzPaket(modell, benutzer);
    if (stufe === null) return null;

    const positionen: PaketPosition[] = [
        {
            label: `${MODELL_NAME[modell]}, Lizenzpaket ${stufe.label} Benutzer (Pauschale)`,
            preis: stufe.preis,
        },
    ];

    if (modell === 'basic') {
        const softphones = begrenze(eingabe.softphones ?? 0, 0, benutzer);
        if (softphones > 0) {
            positionen.push({
                label: `Softphone-Lizenzen: ${softphones} × CHF ${PREIS_SOFTPHONE_BASIC}`,
                preis: softphones * PREIS_SOFTPHONE_BASIC,
            });
        }
    }

    if (flatrate !== 'keine' && benutzer >= FLATRATE_AB_BENUTZER) {
        const pakete = begrenze(eingabe.flatPakete ?? 1, 1, benutzer);
        const einzel = flatrate === 'ch' ? PREIS_FLATRATE_CH : PREIS_FLATRATE_CH_EU;
        const name =
            flatrate === 'ch'
                ? 'Flatrate CH (1000 Min Festnetz / 200 Min Mobil)'
                : 'Flatrate CH & EU (1000 Min Festnetz / 300 Min Mobil)';
        positionen.push({
            label: pakete === 1 ? `${name}, 1 Paket` : `${name}: ${pakete} Pakete × CHF ${einzel}`,
            preis: pakete * einzel,
        });
    }

    positionen.push({
        label: rufnummern === 1
            ? 'Rufnummer (Einzelnummer)'
            : `Rufnummern (Block ${rufnummernLabel(rufnummern)})`,
        preis: didBlockPreis(rufnummern),
    });

    if (internet !== 'kein') {
        positionen.push({ label: INTERNET_LABEL[internet], preis: INTERNET_PREIS[internet] });
        if (eingabe.festeIp) {
            positionen.push({ label: 'Feste IP-Adresse (iway)', preis: PREIS_FESTE_IP });
        }
    }

    return { positionen, summe: positionen.reduce((s, p) => s + p.preis, 0) };
}

// Ganze Franken mit Schweizer Tausender-Trennzeichen: 3252 → "CHF 3'252"
export function formatCHFGanz(betrag: number): string {
    const gerundet = Math.round(betrag);
    const mitTausender = String(Math.abs(gerundet)).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
    return `CHF ${gerundet < 0 ? '−' : ''}${mitTausender}`;
}
