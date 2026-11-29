'use client';

import { useGameStore } from '@/store/gameStore';
import type { ResourceData } from '@/shared/types/Resource';
import { ResourceItem, RESOURCE_ROW_CLASS } from './ResourceItem';

const HEADERS = ['Ресурс', 'Количество', 'Склад', 'Баланс', 'Прогноз'];

function ResourceGroupRows({
    title,
    resources
}: {
    title: string;
    resources: ResourceData[];
}) {
    if (resources.length === 0) return null;

    const sorted = [...resources].sort((a, b) => a.name.localeCompare(b.name));

    return (
        <>
            <div role="row" className={RESOURCE_ROW_CLASS}>
                <div role="cell" className="col-span-5 font-bold">
                    {title}
                </div>
            </div>
            {sorted.map((resource) => (
                <ResourceItem key={resource.id} resource={resource} />
            ))}
        </>
    );
}

export function ResourcePanel() {
    const resources = useGameStore((state) => state.economy.resources);
    // Закрытые ресурсы (open = false) не показываются, включая Money.
    const resourcesArray = Object.values(resources).filter((r) => r.open);

    const playerResources = resourcesArray.filter((r) => r.owner === 'player');
    const natureResources = resourcesArray.filter((r) => r.owner === 'nature');

    return (
        <div className="h-full overflow-y-auto p-4">
            <h2 className="mb-4 text-xl font-bold">Ресурсы</h2>
            <div role="table" aria-label="Ресурсы">
                <div role="row" className={RESOURCE_ROW_CLASS}>
                    {HEADERS.map((header) => (
                        <div
                            key={header}
                            role="columnheader"
                            className="text-muted"
                        >
                            {header}
                        </div>
                    ))}
                </div>
                <ResourceGroupRows
                    title="Ресурсы игрока"
                    resources={playerResources}
                />
                <ResourceGroupRows
                    title="Природные запасы"
                    resources={natureResources}
                />
            </div>
        </div>
    );
}
