import { Metadata } from 'next';
import { seitenOg, vorlagenTitel } from '@/lib/seo/og';

export const metadata: Metadata = {
    title: 'Leistungen | Übersicht unserer IT-Services',
    description: 'Alle IT-Dienstleistungen von InfraOne aus einer Hand: Netzwerke, Telefonie, Sicherheit, Webdesign und Software.',
    alternates: {
        canonical: 'https://infraone.ch/leistungen',
    },
    ...seitenOg({ pfad: '/leistungen', titel: vorlagenTitel('Leistungen | Übersicht unserer IT-Services'), beschreibung: 'Alle IT-Dienstleistungen von InfraOne aus einer Hand: Netzwerke, Telefonie, Sicherheit, Webdesign und Software.' }),
};

export default function LeistungenLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return <>{children}</>;
}
