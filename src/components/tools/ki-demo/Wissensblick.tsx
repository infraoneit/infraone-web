'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { BookOpen, Check, ChevronRight, Minus, Search, X } from 'lucide-react';
import type { Profil } from '@/lib/demo/typen';
import { themen } from '@/lib/demo/gespraech';

export function Wissensblick({ profil: p, thema, onThema }: { profil: Profil; thema: string; onThema: (id:string)=>void }) {
    const ref = useRef<HTMLDialogElement>(null);
    const title = useId();
    const [offen, setOffen] = useState(false);
    const [suche, setSuche] = useState('');
    const [wahl, setWahl] = useState(thema);
    const auswahl = themen(p);
    const fakten = [
        ['Telefon', p.telefon], ['Öffnungszeiten', p.oeffnungszeiten_text], ['E-Mail', p.email], ['Adresse', p.adresse],
        ['Kontakte', p.personen?.map(x => [x.name, x.rolle].filter(Boolean).join(' · ')).join(', ')],
    ];
    const luecken = fakten.filter(([,v]) => !v?.trim()).length;
    const eintraege = (p.wissen ?? []).filter(x => [x.thema,x.frage,x.antwort].join(' ').toLowerCase().includes(suche.trim().toLowerCase()));
    useEffect(() => {
        if (!offen) return;
        const old = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = old; };
    }, [offen]);
    return (
        <>
            <button type="button" aria-haspopup="dialog" data-wissensblick="" className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-primary/35 bg-primary/[.06] px-3 py-2 text-left text-sm text-text-primary hover:border-primary focus-visible:ring-2 focus-visible:ring-primary" onClick={() => {
                setWahl(thema); setSuche(''); setOffen(true); ref.current?.showModal();
            }}>
                <BookOpen aria-hidden className="size-5 shrink-0 text-primary-hover dark:text-primary"/>
                <span className="min-w-0 flex-1 font-semibold">Wissen prüfen <span className="font-normal text-text-secondary">· {p.wissen?.length === 1 ? '1 Eintrag' : (p.wissen?.length ?? 0) + ' Einträge'}</span></span>
                {luecken > 0 && <span className="hidden text-xs text-text-secondary min-[430px]:inline">{luecken === 1 ? '1 Angabe fehlt' : luecken + ' Angaben fehlen'}</span>}
                <ChevronRight className="size-4 shrink-0" aria-hidden/>
            </button>
            <dialog ref={ref} aria-labelledby={title} data-wissendialog="" onClose={()=>setOffen(false)}
                className="fixed inset-0 m-auto max-h-[92dvh] w-[min(680px,94vw)] max-w-none overflow-hidden rounded-3xl border border-border bg-card p-0 text-text-primary shadow-2xl backdrop:bg-black/60">
                {offen && <div className="flex max-h-[91dvh] flex-col">
                    <div className="flex shrink-0 items-center gap-3 border-b border-border px-5 py-3">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-text-secondary">{p.firma}</p>
                            <h2 id={title} className="break-words text-lg font-bold leading-tight sm:text-xl">Was weiss {p.assistent_name}?</h2>
                        </div>
                        <button type="button" onClick={()=>ref.current?.close()} aria-label="Wissensübersicht schliessen" className="grid size-11 shrink-0 place-items-center rounded-full bg-surface"><X size={20}/></button>
                    </div>
                    <div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4 [overflow-wrap:anywhere]">
                        <h3 className="font-semibold">Im Test ansprechen</h3>
                        <div className="mt-2 flex flex-wrap gap-2">
                            {auswahl.map(x=><button key={x.id} type="button" aria-pressed={x.id===wahl} onClick={()=>setWahl(x.id)}
                                className="min-h-11 rounded-full border border-border px-3 text-sm font-medium aria-pressed:border-[#1f7a35] aria-pressed:bg-[#1f7a35] aria-pressed:text-white">{x.titel}</button>)}
                        </div>
                        <p className="mt-2 text-sm text-text-secondary">«{auswahl.find(x=>x.id===wahl)?.frage}»</p>
                        <h3 className="mt-5 font-semibold">Angaben aus Ihrer Website</h3>
                        <dl className="mt-2 divide-y divide-border text-sm">
                            {fakten.map(([k,v])=><div key={k} className="flex gap-2 py-2">
                                <dt className="flex w-[47%] shrink-0 items-start gap-1.5 font-medium sm:w-48">{v?.trim()?<Check aria-hidden size={17} className="shrink-0 text-primary-hover dark:text-primary"/>:<Minus aria-hidden size={17} className="shrink-0 text-text-secondary"/>}{k}</dt>
                                <dd className="text-text-secondary">{v?.trim()||'Nicht gefunden'}</dd>
                            </div>)}
                        </dl>
                        <h3 className="mt-5 font-semibold">Fragen und Antworten</h3>
                        <label className="my-3 flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background px-3 focus-within:border-primary">
                            <Search aria-hidden size={17} className="shrink-0 text-text-secondary"/>
                            <input type="search" aria-label="Wissen durchsuchen" placeholder="Wissen durchsuchen" className="min-w-0 flex-1 bg-transparent py-2 outline-none" value={suche} onChange={e=>setSuche(e.target.value)}/>
                        </label>
                        {eintraege.length===0 && <p role="status" className="text-sm text-text-secondary">Kein passender Eintrag gefunden.</p>}
                        {eintraege.map((x,i)=><details key={x.frage+i} className="group border-b border-border text-sm">
                            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 font-semibold">{x.frage}<ChevronRight aria-hidden className="size-4 shrink-0 group-open:rotate-90"/></summary>
                            <p className="pb-3 leading-relaxed text-text-secondary">{x.antwort}</p>
                        </details>)}
                        <p className="mt-4 text-sm text-text-secondary">Der kurze Scan kann Angaben übersehen. Fehlendes ergänzen Sie im Kundenportal oder gemeinsam mit uns.</p>
                    </div>
                    <div className="shrink-0 border-t border-border p-3">
                        <button type="button" className="min-h-12 w-full rounded-xl bg-[#1f7a35] px-3 text-base font-semibold text-white hover:bg-[#17602a]" onClick={()=>{onThema(wahl);ref.current?.close();}}>Thema übernehmen</button>
                    </div>
                </div>}
            </dialog>
        </>
    );
}