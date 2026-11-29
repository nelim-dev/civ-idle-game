'use client';

import { useEffect, useState } from "react";
import { getGameLoop } from "@/logic/GameLoop";
import { initStoreBridge } from "@/integration/storeBridge";
import { TopBar } from "@/components/layout/TopBar";
import { ResourcePanel } from "@/components/resources/ResourcePanel";
import { BuildingsTab } from "@/components/buildings/BuildingsTab";
import { PopulationTab } from "@/components/population/PopulationTab";

type TabId = "resources" | "buildings" | "population";

const TABS: ReadonlyArray<{ id: TabId; label: string }> = [
    { id: "resources", label: "Ресурсы" },
    { id: "buildings", label: "Здания" },
    { id: "population", label: "Население" }
];

export default function Home() {
    const [activeTab, setActiveTab] = useState<TabId>("resources");

    useEffect(() => {
        // Composition root: мост store и запуск цикла инициализируются здесь,
        // а не UI-командой.
        initStoreBridge();
        getGameLoop().start();
    }, []);

    return (
        <div className="flex h-screen flex-col bg-background text-foreground">
            <TopBar />
            <div className="flex min-h-0 flex-1">
                <nav className="flex w-40 flex-col gap-1 border-r border-border p-2">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            aria-pressed={activeTab === tab.id}
                            className={`rounded px-3 py-2 text-left ${
                                activeTab === tab.id
                                    ? "bg-panel font-bold"
                                    : "hover:bg-panel"
                            }`}
                            onClick={() => setActiveTab(tab.id)}
                        >
                            {tab.label}
                        </button>
                    ))}
                </nav>
                <main className="min-h-0 flex-1 overflow-y-auto p-4">
                    {activeTab === "resources" && <ResourcePanel />}
                    {activeTab === "buildings" && <BuildingsTab />}
                    {activeTab === "population" && <PopulationTab />}
                </main>
            </div>
        </div>
    );
}
