'use client';

import { useGameStore } from "@/store/gameStore";
import { BuildingCard } from "./BuildingCard";
import { ConstructionQueue } from "./ConstructionQueue";

/**
 * Вкладка «Здания»: сверху очередь строительства, ниже сетка карточек
 * по всем зданиям из снимка.
 */
export function BuildingsTab() {
    const buildings = useGameStore((state) => state.economy.buildings ?? {});
    const buildingIds = Object.keys(buildings);

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-xl font-bold">Здания</h1>
            <ConstructionQueue />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {buildingIds.map((buildingId) => (
                    <BuildingCard key={buildingId} buildingId={buildingId} />
                ))}
            </div>
        </div>
    );
}
