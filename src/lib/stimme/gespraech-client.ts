/**
 * Gespräch mit dem Telefonassistenten im Browser, ohne React und ohne Abhängigkeiten.
 *
 * Ton rechnet und puffert stimme-worklet.js, hier laufen Mikrofon, Verbindung und Zustand zusammen.
 */
export type StimmeZustand = 'verbindet' | 'hoert' | 'spricht' | 'beendet' | 'fehler';
export interface StimmeZeile {
    id: number;
    rolle: 'anrufer' | 'assistent';
    text: string;
    fertig: boolean;
}
export interface StimmeEnde {
    grund: string;
    dauer_s: number;
    zusammenfassung: string | null;
}
export interface StimmeOptionen {
    url: string;
    schein: { daten: string; sig: string };
    /** `beendet` heisst: aufgelegt. Die Zusammenfassung folgt mit `aufEnde`, meist wenige Sekunden später. */
    aufZustand(z: StimmeZustand, grund?: string): void;
    aufZeile?(z: StimmeZeile): void;
    /** 0 bis 1, für die Anzeige */
    aufPegel?(p: { ein: number; aus: number }): void;
    aufEnde?(e: StimmeEnde): void;
    /** Pfad von stimme-worklet.js; Vorgabe ist der Pfad im Konto */
    workletUrl?: string;
}
export interface StimmeGespraech {
    beenden(): void;
    stumm(an: boolean): void;
}

const WORKLET = '/konto/stimme-worklet.js';
/** So lange darf das Mikrofon bis zum ersten Ton brauchen (Bluetooth schaltet langsam um) */
const MIKROFON_MS = 8_000;
/** So lange darf der Dienst bis «bereit» brauchen */
const AUFBAU_MS = 15_000;
/** So lange wartet das Ende auf die Zusammenfassung */
const ENDE_MS = 25_000;
/** Mehr als zwei Sekunden Rückstau: lieber Ton auslassen als verspätet ankommen */
const RUECKSTAU_BYTES = 64_000;
const DIENST_FEHLER = ['schein', 'abgelaufen', 'belegt', 'limit', 'technisch'];

/** Sprache liegt meist zwischen 0,02 und 0,2: für die Anzeige strecken */
const anzeige = (pegel: number) => Math.min(1, pegel * 5);

/** Aus einem Klick heraus aufrufen, sonst geben Browser weder Mikrofon noch Ton frei. */
export async function starteStimme(o: StimmeOptionen): Promise<StimmeGespraech> {
    let zustand: StimmeZustand = 'verbindet';
    let ton: AudioContext | null = null;
    let mikrofon: MediaStream | null = null;
    let aufnahme: AudioWorkletNode | null = null;
    let wiedergabe: AudioWorkletNode | null = null;
    let ws: WebSocket | null = null;
    let frist: ReturnType<typeof setTimeout> | undefined;
    /** Der Dienst hat «bereit» gemeldet */
    let bereit = false;
    let beginn = 0;
    let stumm = false;
    let pegelAus = 0;
    /** Nach dem Verwerfen zählen Meldungen der Wiedergabe erst wieder, wenn neuer Ton da ist */
    let antwortet = false;
    /** Aufgelegt; gesetzt vom Menschen oder vom Dienst */
    let schluss = '';
    let fertig = false;

    const melde = (z: StimmeZustand, grund?: string) => {
        if (z === zustand) return;
        zustand = z;
        o.aufZustand(z, grund);
    };
    const mikrofonAus = () => {
        aufnahme?.port.postMessage('ende');
        aufnahme?.disconnect();
        aufnahme = null;
        mikrofon?.getTracks().forEach((t) => t.stop());
        mikrofon = null;
        o.aufPegel?.({ ein: 0, aus: 0 });
    };
    const verwerfen = () => {
        antwortet = false;
        pegelAus = 0;
        wiedergabe?.port.postMessage('verwerfen');
    };
    const weiter = () => {
        // iOS hält den Ton bei einem Anruf oder im Hintergrund an
        if (document.visibilityState === 'visible' && ton && ton.state !== 'running' && ton.state !== 'closed') {
            void ton.resume().catch(() => undefined);
        }
    };
    const aufraeumen = () => {
        fertig = true;
        clearTimeout(frist);
        document.removeEventListener('visibilitychange', weiter);
        mikrofonAus();
        if (ws) {
            ws.onopen = ws.onmessage = ws.onclose = null;
            ws.close();
            ws = null;
        }
        // Das letzte Wort darf ausklingen
        const alt = ton;
        ton = null;
        if (alt) setTimeout(() => void alt.close().catch(() => undefined), 1_000);
    };
    const scheitere = (grund: string) => {
        if (fertig) return;
        verwerfen();
        aufraeumen();
        melde('fehler', grund);
    };
    const schliesse = (e: Partial<StimmeEnde> = {}) => {
        if (fertig) return;
        aufraeumen();
        melde('beendet');
        o.aufEnde?.({
            grund: e.grund ?? (schluss || 'verbindung'),
            dauer_s: e.dauer_s ?? (bereit ? Math.round((performance.now() - beginn) / 1000) : 0),
            zusammenfassung: e.zusammenfassung?.trim() || null,
        });
    };
    /** Mikrofon zu und auf die Zusammenfassung warten */
    const auflegen = (grund: string) => {
        schluss = grund;
        mikrofonAus();
        clearTimeout(frist);
        frist = setTimeout(() => schliesse(), ENDE_MS);
        melde('beendet');
    };

    const nachricht = (roh: string) => {
        const n = JSON.parse(roh) as { art: string; grund?: string } & Partial<StimmeZeile> & Partial<StimmeEnde>;
        if (n.art === 'bereit') {
            clearTimeout(frist);
            bereit = true;
            beginn = performance.now();
            melde('hoert');
        } else if (n.art === 'zeile') {
            o.aufZeile?.({ id: Number(n.id), rolle: n.rolle === 'anrufer' ? 'anrufer' : 'assistent', text: String(n.text ?? ''), fertig: !!n.fertig });
        } else if (n.art === 'unterbrochen') {
            verwerfen();
            if (!schluss) melde('hoert');
        } else if (n.art === 'schluss') {
            if (!schluss) auflegen(n.grund ?? 'verabschiedet');
        } else if (n.art === 'ende') {
            schliesse(n);
        } else if (n.art === 'fehler') {
            scheitere(DIENST_FEHLER.includes(n.grund ?? '') ? n.grund! : 'technisch');
        }
    };

    const gespraech: StimmeGespraech = {
        beenden() {
            if (fertig || schluss) return;
            verwerfen();
            if (bereit && ws?.readyState === WebSocket.OPEN) {
                ws.send('{"art":"ende"}');
                auflegen('aufgelegt');
            } else {
                schliesse({ grund: 'aufgelegt' });
            }
        },
        stumm(an) {
            stumm = an;
            mikrofon?.getAudioTracks().forEach((t) => (t.enabled = !an));
        },
    };

    o.aufZustand('verbindet');
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioWorkletNode === 'undefined') {
        scheitere('browser');
        return gespraech;
    }
    try {
        // Vor dem ersten Warten, solange der Klick noch zählt
        ton = new AudioContext({ latencyHint: 'interactive' });
        weiter();
        const geladen = ton.audioWorklet.addModule(o.workletUrl ?? WORKLET);
        geladen.catch(() => undefined);
        try {
            mikrofon = await navigator.mediaDevices.getUserMedia({
                audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            });
        } catch {
            scheitere('mikrofon');
            return gespraech;
        }
        await geladen;
        weiter(); // Safari gibt den Ton spätestens mit dem Mikrofon frei
        ton.onstatechange = weiter;
        document.addEventListener('visibilitychange', weiter);

        wiedergabe = new AudioWorkletNode(ton, 'stimme-wiedergabe', { numberOfInputs: 0, outputChannelCount: [1] });
        wiedergabe.connect(ton.destination);
        wiedergabe.port.onmessage = ({ data }: MessageEvent<{ spielt: boolean; pegel: number }>) => {
            pegelAus = antwortet ? data.pegel : 0;
            if (bereit && !schluss && !fertig) melde(data.spielt && antwortet ? 'spricht' : 'hoert');
        };
        aufnahme = new AudioWorkletNode(ton, 'stimme-aufnahme', { channelCount: 1, channelCountMode: 'explicit' });
        aufnahme.connect(ton.destination); // stumm; ohne Ziel rechnen nicht alle Browser
        const { port } = aufnahme;
        // Der Schein gilt nur einmal: erst einlösen, wenn das Mikrofon wirklich Ton liefert
        const hoertMich = new Promise<boolean>((fertigGehoert) => {
            const warten = setTimeout(() => fertigGehoert(false), MIKROFON_MS);
            port.onmessage = ({ data }: MessageEvent<{ pcm: ArrayBuffer; pegel: number }>) => {
                clearTimeout(warten);
                fertigGehoert(true);
                if (fertig || schluss) return;
                o.aufPegel?.({ ein: stumm ? 0 : anzeige(data.pegel), aus: anzeige(pegelAus) });
                if (bereit && ws?.readyState === WebSocket.OPEN && ws.bufferedAmount < RUECKSTAU_BYTES) ws.send(data.pcm);
            };
        });
        ton.createMediaStreamSource(mikrofon).connect(aufnahme);
        mikrofon.getAudioTracks()[0]?.addEventListener('ended', () => {
            // Gerät ausgesteckt oder Freigabe entzogen
            if (bereit) gespraech.beenden();
            else scheitere('mikrofon');
        });
        if (!(await hoertMich)) {
            scheitere(ton?.state === 'running' ? 'mikrofon' : 'browser');
            return gespraech;
        }
    } catch {
        scheitere('browser');
        return gespraech;
    }
    if (fertig) return gespraech;

    try {
        ws = new WebSocket(o.url);
    } catch {
        scheitere('technisch');
        return gespraech;
    }
    ws.binaryType = 'arraybuffer';
    frist = setTimeout(() => scheitere('technisch'), AUFBAU_MS);
    ws.onopen = () => ws?.send(JSON.stringify({ art: 'start', daten: o.schein.daten, sig: o.schein.sig }));
    ws.onmessage = ({ data }: MessageEvent<string | ArrayBuffer>) => {
        if (typeof data === 'string') return nachricht(data);
        if (schluss === 'aufgelegt') return;
        antwortet = true;
        wiedergabe?.port.postMessage(data, [data]);
    };
    ws.onclose = () => (bereit ? schliesse() : scheitere('technisch'));
    return gespraech;
}
