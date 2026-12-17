'use client';

import { useEffect, useRef, useState, type FormEvent, type CSSProperties } from 'react';
import { PhoneCall, RotateCcw, ShieldCheck, ArrowRight, LoaderCircle } from 'lucide-react';
import type { Profil, Sprache } from '@/lib/demo/typen';
import { pruefeRueckrufNummer } from '@/lib/demo/nummer';
import { bereinigeAdresse } from '@/lib/demo/eingabe';
import { themen } from '@/lib/demo/gespraech';
import { GespraechEnde } from './GespraechEnde';
import { useTurnstile } from './useTurnstile';
import { SICHERHEIT_TEXT, SCAN_ZEIT_MS, PROFIL_ZEIT_MS } from './ablauf';
import c from './Sprechprobe.module.css';

const PHASEN = { wartend: 'Rückruf angefragt', angenommen: 'Der Anruf wird vorbereitet', waehlt: 'Ihr Telefon klingelt gleich', verbunden: 'Sie sind verbunden' };
type Zustand = 'start'|'scan'|'bereit'|'senden'|'unsicher'|'fehler'|'beendet'|keyof typeof PHASEN;
type Scan = { scan_id: string; profil: Profil };
const hoehen = [8,14,24,16,34,58,32,12,26,54,88,68,42,24,45,70,100,58,36,15,24,45,66,42,20,12,20,38,20,10,5];

async function lade<T>(url: string, signal: AbortSignal, daten?: object, frist = 15000) {
    const abbruch = new AbortController();
    const ende = () => abbruch.abort();
    if (signal.aborted) throw new Error();
    signal.addEventListener('abort', ende, { once: true });
    const timer = setTimeout(ende, frist);
    try {
        const res = await fetch('/api/demo/' + url, {
            signal: abbruch.signal, cache: 'no-store', redirect: 'error',
            ...(daten ? {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(daten)} : {}),
        });
        if (!res.ok) {
            const {fehler} = await res.json().catch(() => ({}));
            throw Object.assign(new Error(typeof fehler === 'string' ? fehler : 'Bitte versuchen Sie es später nochmals.'), {status: res.status});
        }
        return await res.json() as T;
    } finally { clearTimeout(timer); signal.removeEventListener('abort', ende); }
}

export function Sprechprobe({turnstileSiteKey}: { turnstileSiteKey?:string }) {
    const [phase, setPhase] = useState<Zustand>('start');
    const [url, setUrl] = useState('');
    const [scan, setScan] = useState<Scan>();
    const [profilLaedt, profilStart] = useState(false);
    const [wahl, waehle] = useState('');
    const [sprache, sprich] = useState<Sprache>('dialekt_auto');
    const [nummer, tippen] = useState('');
    const [ok, zustimmen] = useState(false);
    const [meldung, melde] = useState('');
    const [limit, sperre] = useState(false);
    const [dauer, zeit] = useState<number|null>(null);
    const lauf = useRef<AbortController|null>(null);
    const start = useRef<HTMLElement>(null);
    const block = useRef(false);
    const aktiv = phase === 'start' || phase === 'bereit';
    const ts = useTurnstile(turnstileSiteKey, phase === 'start' ? 'onecall_scan' : 'onecall_call', aktiv && !limit, typeof window !== 'undefined' && window.innerWidth < 364 ? 'kompakt' : '');
    useEffect(() => () => lauf.current?.abort(), []);
    const p = scan?.profil;
    const themenliste = p ? themen(p) : [];
    const thema = themenliste.find(t=>t.id===wahl) ?? themenliste[0];
    function oben() {
        requestAnimationFrame(()=>{
            const el=start.current;
            el?.focus({preventScroll:true});
            el?.scrollIntoView({block:'start',behavior:'instant'});
        });
    }
    function reset(neu:boolean) {
        lauf.current?.abort();
        block.current=false;
        profilStart(false); zeit(null); melde(''); zustimmen(false); tippen('');
        if (neu) { setScan(undefined); waehle(''); setUrl(''); }
        setPhase(neu ? 'start' : 'bereit');
        oben();
    }

    async function senden(ev:FormEvent<HTMLFormElement>) {
        ev.preventDefault();
        if (!aktiv || profilLaedt || limit || block.current || !ts.token) return;
        const tel=pruefeRueckrufNummer(nummer);
        if (scan && /[a-z]/i.test(nummer)) return melde('Bitte geben Sie nur Ihre Telefonnummer ein.');
        const ziel=bereinigeAdresse(url);
        if (!scan && !ziel) return melde('Geben Sie eine Website wie muster.ch ein.');
        if (scan && (!ok || !tel.ok)) return melde('Bitte prüfen Sie die Nummer und Ihre Zustimmung. Für Liechtenstein wählen Sie +423.');
        if (new FormData(ev.currentTarget).get('honigtopf')) return;
        const turnstile=ts.verbrauche();
        if (!turnstile) return;
        block.current=true;
        lauf.current?.abort();
        const task=new AbortController();
        lauf.current=task;
        const signal=task.signal;
        melde('');
        if(document.activeElement instanceof HTMLElement) document.activeElement.blur();
        oben();
        try{
            if (!scan) {
                setPhase('scan');
                const a=await lade<Scan>('scan',signal,{url:ziel,turnstile},SCAN_ZEIT_MS);
                if (!a.scan_id || signal.aborted) throw new Error();
                if (!a.profil) throw new Error();
                // Das Formular ist sofort benutzbar. Nur der Auftrag wartet noch auf das Profil.
                setScan(a); profilStart(true); setPhase('bereit'); oben();
                const b=await lade<Scan>('profil',signal,{scan_id:a.scan_id},PROFIL_ZEIT_MS);
                if (b.scan_id!==a.scan_id || !b.profil || signal.aborted) throw new Error();
                setScan(b); profilStart(false);
                return;
            }
            if(!tel.ok || !ok)return;
            setPhase('senden');
            const a=await lade<{id:string}>('anruf',signal,{nummer:tel.e164,scan_id:scan.scan_id,einwilligung:true,sprache,turnstile,thema:thema?.id,honigtopf:''},20000);
            if(signal.aborted || !a.id)throw new Error();
            setPhase('wartend');
            const bis=Date.now()+360000;
            let aussetzer=0;
            while(!signal.aborted && Date.now()<bis){
                try {
                    const z=await lade<{status:string;dauer_s?:number}>('auftraege/'+encodeURIComponent(a.id),signal);
                    if(signal.aborted)return;
                    if(z.status==='beendet') { zeit(z.dauer_s??null);setPhase('beendet');return; }
                    if(z.status==='fehler'){setPhase('fehler');return;}
                    if(!Object.hasOwn(PHASEN,z.status)) throw new Error();
                    setPhase(z.status as keyof typeof PHASEN);
                    aussetzer=0;
                } catch { if (++aussetzer>=3) break; }
                await new Promise(r=>setTimeout(r,2200));
            }
            if(!signal.aborted)setPhase('unsicher');
        }catch(e){
            if(signal.aborted)return;
            const status=(e as {status?:number})?.status;
            if(status===429)sperre(true);
            if(!scan){setScan(undefined);profilStart(false);tippen('');zustimmen(false);waehle('');}
            if(scan && (!status || status>=500)) { setPhase('unsicher');return; }
            if(scan && (status===410||status===404)){setScan(undefined);waehle('');zustimmen(false);tippen('');setPhase('start');}
            else setPhase(scan?'bereit':'start');
            melde(status && e instanceof Error ? e.message : 'Website momentan nicht erreichbar. Prüfen Sie die Adresse.');
        }finally{if(!signal.aborted)block.current=false;}
    }
    if (phase==='beendet' && p) return <GespraechEnde assistent={p.assistent_name} firma={p.firma} dauer={dauer} nochmal={()=>reset(false)} neu={()=>reset(true)}/>;
    const laeuft=phase==='verbunden';
    return <section className={c.wurzel} ref={start} tabIndex={-1} aria-label="Testanruf">
        <div className={c.tafel}>
            <div className={c.marke}>
                <div className={c.markeKopf}>
                    <div>
                        <h1 className={p?c.firma:c.titel}>{p?.firma||'OneCall AI'}</h1>
                        <p className={c.domain}>{p ? p.website.replace(/^https?:\/\//,'').split('/')[0] : 'KI-Telefonassistent für Schweizer KMU'}</p>
                    </div>
                    {p && phase==='bereit' && <button className={c.aendern} onClick={()=>reset(true)}>Ändern</button>}
                </div>
                <div className={c.assistent}>
                    <div className={c.wellen} aria-hidden data-aktiv={laeuft}>{hoehen.map((h,i)=><span key={i} className={c.balken} style={{'--h':h,'--i':i} as CSSProperties}/>)}</div>
                    {p && <div><p className={c.assistentName}>{p.assistent_name}</p><p className={c.rolle}>KI am Telefon</p></div>}
                </div>
                {thema?<p aria-live="polite" className={c.zitat}><span className={c.zitatKopf}>Ihre Beispielfrage</span>«{thema.frage}»</p>:<p id="antwort" className={c.lead}>Wie würde Ihr Assistent einen Anruf entgegennehmen? Probieren Sie es mit Ihrer Website aus.</p>}
            </div>
            {aktiv ? <form className={c.steuerung} onSubmit={senden} noValidate key={phase}>
                <input type="text" name="honigtopf" tabIndex={-1} hidden autoComplete="off" aria-hidden/>
                {!p ? <>
                    <h2 className={c.auftakt}>Ihr persönlicher Testanruf</h2>
                    <label className={c.gruppe}><span className={c.feldname}>Ihre Website</span>
                        <input id="ki-demo-url" className={c.feld} inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} maxLength={300} value={url} placeholder="z. B. muster.ch" onChange={e=>setUrl(e.target.value)}/>
                    </label>
                    <p className={c.hinweis}>Nach dem kurzen Scan wählen Sie ein Thema und Ihre Rückrufnummer. Kostenlos und ohne Anmeldung.</p>
                </> : <>
                    <fieldset className={c.gruppe} disabled={profilLaedt}><legend className={c.feldname}>Was möchten Sie ausprobieren?</legend>
                        <div className={c.chips}>{themenliste.map(t=><label key={t.id} className={c.chip}><input type="radio" name="thema" checked={thema.id===t.id} onChange={()=>waehle(t.id)}/><span>{t.titel}</span></label>)}</div>
                    </fieldset>
                    <div className={c.felder}>
                        <label className={c.gruppe}><span className={c.feldname}>Sprache</span><select className={c.feld} value={sprache} onChange={e=>sprich(e.target.value as Sprache)}><option value="dialekt_auto">Schweizerdeutsch</option><option value="hochdeutsch">Hochdeutsch</option><option value="englisch">Englisch</option></select></label>
                        <label className={c.gruppe}><span className={c.feldname}>Ihre Telefonnummer <small>(CH oder LI)</small></span><input type="tel" autoComplete="tel" className={c.feld} placeholder="079 123 45 67" value={nummer} maxLength={30} onChange={e=>{tippen(e.target.value);melde('');zustimmen(false)}}/></label>
                    </div>
                    <label className={c.einw}><input type="checkbox" checked={ok} onChange={e=>zustimmen(e.target.checked)}/><span>Das ist meine Nummer. Ich stimme dem Testanruf mit Transkript und Zusammenfassung zu. <a className={c.link} href="/datenschutz#testanruf-ki-telefonassistent" target="_blank" rel="noopener">Datenschutz</a></span></label>
                </>}
                <div className={c.sicherheit}><div ref={ts.behaelterRef} data-sichtbar={ts.status==='interaktiv'} /></div>
                {meldung && <p role="alert" className={c.fehler}>{meldung}</p>}
                {ts.status==='fehler' && <button type="button" className={c.zweit} onClick={ts.neu}>Sicherheitsprüfung wiederholen</button>}
                {!turnstileSiteKey && <p className={c.fehler}>{SICHERHEIT_TEXT.nichtVerfuegbar}</p>}
                <button type="submit" className={c.cta} disabled={profilLaedt || !ts.token || limit || (p ? !ok||!nummer.trim() : !url.trim())}>
                    {profilLaedt?'Wissen wird ergänzt …':p?<><PhoneCall size={18} aria-hidden/>Jetzt anrufen lassen</>:<>Website scannen <ArrowRight size={18} aria-hidden/></>}
                </button>
                {turnstileSiteKey && <p className={c.sicher}><ShieldCheck size={15} aria-hidden/>{ts.status==='laedt'?'Sicherheit wird geprüft …':'Geschützt durch Cloudflare Turnstile'}</p>}
            </form> : <div className={c.steuerung}>
                <h2 className={c.auftakt} role="status">{({scan:'Wir lesen Ihre Website',senden:'Ihr Anruf wird angefragt',unsicher:'Der Anrufstatus ist unklar',fehler:'Der Rückruf hat nicht geklappt',...PHASEN} as Record<string,string>)[phase]}</h2>
                {phase==='scan' ? <><p className={c.status}><LoaderCircle className={c.drehen} size={18} aria-hidden/>Angebote und Themen erkennen …</p><button className={c.zweit} onClick={()=>reset(true)}>Abbrechen</button></> :
                phase==='unsicher'?<p>Bitte warten Sie ab, bevor Sie erneut testen. Der Rückruf kann noch eintreffen.</p> :
                phase==='fehler'?<button className={c.zweit} onClick={()=>reset(false)}><RotateCcw size={16}/>Erneut vorbereiten</button> :
                <p>{laeuft?'Probieren Sie auch eine Rückfrage aus.':'Bitte halten Sie Ihr Telefon bereit. Sie müssen nichts weiter tun.'}</p>}
            </div>}
        </div>
    </section>;
}
