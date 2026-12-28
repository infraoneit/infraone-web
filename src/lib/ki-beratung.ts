/**
 * Persönliche Beratung zum KI-Telefonassistenten: Person, Foto und Ziel des Knopfs «Termin wählen».
 *
 * Der Kalender liegt im OneCall-Konto. Solange die Registrierung nicht öffentlich ist (Schalter aus), heisst der Knopf
 * «Beratung anfragen» und führt auf das Kontaktformular mit gewähltem Betreff; der Baustein nennt dazu Telefon und E-Mail.
 */
import { KONTO_BERATUNG_HREF } from './onecall-adressen';
import { REGISTRIERUNG_AKTIV } from './onecall-registrierung';

export const BERATUNG_PERSON = 'Aladdin Avci';
/** Ausschnitt aus dem Bild auf /unternehmen (nur zugeschnitten und verkleinert) */
export const BERATUNG_FOTO = '/images/team/beratung-aladdin-avci.webp';
export const BERATUNG_HREF = REGISTRIERUNG_AKTIV ? KONTO_BERATUNG_HREF : `/kontakt?subject=${encodeURIComponent('KI-Telefonassistent')}`;
export const BERATUNG_KNOPF = REGISTRIERUNG_AKTIV ? 'Termin wählen' : 'Beratung anfragen';
export const BUERO_MAIL = 'info@infraone.ch';
