/**
 * Icon-Name (src/lib/angebot.ts, ICON_NAMEN) → lucide-Komponente.
 *
 * [10.12.2026] S2027: aus Header.tsx hierher verschoben, damit Header, Footer, Startseite, /leistungen und
 * /produkte dieselbe Zuordnung nutzen. Bewusst ein explizites Objekt (kein `import * as`), damit nur diese
 * Icons im Bundle landen; Record<NavIconName, …> erzwingt, dass jeder zulässige Name eine Komponente hat.
 */
import {
    AudioLines,
    Award,
    Boxes,
    Building2,
    CircleHelp,
    Cloud,
    Code,
    Handshake,
    Headset,
    Languages,
    LayoutGrid,
    ListChecks,
    Mail,
    MessagesSquare,
    MonitorSmartphone,
    Network,
    Newspaper,
    Palette,
    Phone,
    PhoneCall,
    PhoneForwarded,
    Router,
    Server,
    ShieldCheck,
    Sparkles,
    Tag,
    Tv,
    Users,
    Video,
    Wifi,
    Workflow,
    type LucideIcon,
} from 'lucide-react';
import type { NavIconName } from './navigation';

export const NAV_ICONS: Record<NavIconName, LucideIcon> = {
    Headset,
    Server,
    ShieldCheck,
    Cloud,
    Wifi,
    Video,
    Phone,
    AudioLines,
    Palette,
    Tv,
    Code,
    ListChecks,
    Workflow,
    Languages,
    Tag,
    LayoutGrid,
    Building2,
    CircleHelp,
    PhoneForwarded,
    Users,
    Router,
    Handshake,
    Newspaper,
    Mail,
    PhoneCall,
    Sparkles,
    Boxes,
    Award,
    MonitorSmartphone,
    Network,
    MessagesSquare,
};

/** Icon nach Namen, z. B. <AngebotIcon name="Server" className="h-5 w-5" /> (immer aria-hidden) */
export function AngebotIcon({ name, className }: { name: NavIconName; className?: string }) {
    const Icon = NAV_ICONS[name];
    return <Icon className={className} aria-hidden="true" data-nav-icon={name} />;
}
