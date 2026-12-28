/**
 * Rückruf anfordern: Texte, Prüfung und Netlify-Formularfelder (reines TypeScript, offline testbar).
 *
 * Gleicher Versandweg wie die Anfrage (`src/lib/ki-anfrage.ts`): Netlify-Formular «contact» mit Betreff
 * «KI-Telefonassistent», damit keine zweite Annahmestelle entsteht. Nur Name und Telefon; die Nachricht nennt den Anlass
 * und, falls vorhanden, die getestete Website (Hostname).
 */
export const RUECKRUF_BETREFF = 'KI-Telefonassistent';
export const RUECKRUF_ENDPUNKT = '/__forms.html';
export const BUERO_NUMMER = { text: '052 222 18 18', href: 'tel:+41522221818' } as const;

export const RUECKRUF_TEXT = {
    name: 'Name',
    telefon: 'Telefon',
    knopf: 'Rückruf anfordern',
    sendet: 'Wird gesendet …',
    erfolg: 'Danke, wir rufen Sie zurück.',
    fehler: 'Das Senden hat nicht geklappt. Bitte rufen Sie uns an:',
    nameFehlt: 'Bitte geben Sie Ihren Namen ein.',
    telefonFehlt: 'Bitte geben Sie eine gültige Telefonnummer ein.',
} as const;

/** Mindestens sieben Ziffern, sonst nur übliche Zeichen einer Telefonnummer */
export function telefonBrauchbar(wert: string): boolean {
    const w = wert.trim();
    return w.length <= 40 && /^[+()0-9\s./-]+$/.test(w) && w.replace(/\D/g, '').length >= 7;
}

export function rueckrufFelder(d: { name: string; telefon: string; honigtopf: string; anlass: string; website?: string }): URLSearchParams {
    const b = new URLSearchParams();
    b.append('form-name', 'contact');
    b.append('bot-field', d.honigtopf);
    b.append('name', d.name.trim().slice(0, 200));
    b.append('phone', d.telefon.trim().slice(0, 40));
    b.append('subject', RUECKRUF_BETREFF);
    const website = (d.website ?? '').trim().slice(0, 120);
    b.append('message', `Rückruf gewünscht. Anlass: ${d.anlass}.${website ? ` Website: ${website}` : ''}`);
    return b;
}
