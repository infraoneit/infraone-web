import { ChevronDown, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { ANFRAGE_HREF } from '@/lib/ki-anfrage';
import { KI_BASIS } from './seiten';

const dialoge: Record<string, [string, string]> = {
    'funktionen': ['Was könnt ihr für mich tun?', 'Ich kann Ihnen unsere Angebote erklären oder eine konkrete Anfrage für das Team festhalten. Was haben Sie vor?'],
    'schweizerdeutsch': ['Chönd Sie mir morn nomal aalüüte?', 'Gärn. Passt Ihne de Vormittag besser oder de Namittag?'],
    'so-funktioniert-es': ['Es geht um meine Offerte von gestern.', 'Was möchten Sie an der Offerte ändern?'],
    'anwendungen': ['Ich brauche eine Offerte für zwei Standorte.', 'Was möchten Sie an den beiden Standorten machen lassen?'],
    'anwendungen/erreichbarkeit': ['Erreiche ich noch jemanden?', 'Ich nehme Ihr Anliegen gerne auf. Worum geht es?'],
    'anwendungen/auskunft': ['Kommen Sie auch zu uns vor Ort?', 'In welcher Ortschaft sind Sie? Dann kann ich das mit unserem Einsatzgebiet abgleichen.'],
    'anwendungen/anliegen-erfassen': ['Ich habe eine Frage zur Rechnung.', 'Geht es um den Betrag oder um eine einzelne Position?'],
    'anwendungen/terminbuchung': ['Ich würde gerne am Donnerstag vorbeikommen.', 'Gerne. Soll ich eher den Vormittag oder den Nachmittag als Wunsch notieren?'],
    'anwendungen/notfall': ['Der Betrieb steht still. Ist jemand im Pikett?', 'Wo genau ist die Störung und was ist ausgefallen?'],
    'branchen': ['Können Sie mir einen Preis nennen?', 'Was genau soll die Offerte umfassen?'],
    'branchen/elektriker': ['Wir planen eine Ladestation fürs Auto.', 'Ist der Parkplatz in einer gemeinsamen Tiefgarage oder bei einem Einfamilienhaus?'],
    'branchen/sanitaer-heizung': ['Wir möchten die Heizung ersetzen.', 'Womit heizen Sie heute?'],
    'branchen/arztpraxis': ['Ich muss meinen Termin verschieben.', 'Für welchen Tag war er vereinbart?'],
    'branchen/treuhand': ['Wir möchten die Buchhaltung abgeben.', 'Geht es um die laufende Buchhaltung oder auch um die Löhne?'],
    'branchen/immobilien': ['Ich interessiere mich für eine Besichtigung.', 'Welche Wohnung möchten Sie sich anschauen?'],
    'branchen/garage': ['Ich muss die Räder wechseln lassen.', 'Sind Ihre Räder bei uns eingelagert oder bringen Sie sie mit?'],
};

export function Praxisbeispiel({ pfad, anfrage }: { pfad: string; anfrage: boolean }) {
    const dialog = dialoge[pfad.slice(KI_BASIS.length + 1)];
    if (!dialog && !anfrage) return null;
    return (
        <div className="mt-5 max-w-[42rem]">
            {dialog && <details className="group rounded-xl border border-border bg-card px-4 text-text-primary">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                    <span><span className="block mb-1 text-sm font-normal text-text-secondary">Gesprächsbeispiel</span>«{dialog[0]}»</span>
                    <ChevronDown aria-hidden size={18} className="shrink-0 group-open:rotate-180" />
                </summary>
                <div className="pb-4 text-base leading-relaxed"><p className="border-l-2 border-primary pl-3">{dialog[1]}</p>
                    <Link className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-primary-hover dark:text-primary" href={KI_BASIS + '#live-test'}>Mit Ihrer Website testen <ArrowRight size={16} aria-hidden /></Link>
                </div>
            </details>}
            {anfrage && <a data-anfrage-knopf="" className="mt-2 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-text-primary underline underline-offset-4" href={ANFRAGE_HREF}>Assistent anfragen <ArrowRight size={16} aria-hidden /></a>}
        </div>
    );
}
