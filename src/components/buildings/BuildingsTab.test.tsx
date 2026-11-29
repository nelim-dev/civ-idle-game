// @vitest-environment jsdom

import type { ComponentType } from "react";
import { render, screen } from "@testing-library/react";
import { makeBuildingSnapshot } from "@/test/fixtures/economySnapshot";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

type BuildingsTabComponent = ComponentType<Record<string, never>>;

async function loadBuildingsTab(): Promise<BuildingsTabComponent> {
    const module = await vi.importActual<{
        BuildingsTab: BuildingsTabComponent;
    }>("./BuildingsTab");
    return module.BuildingsTab;
}

describe("BuildingsTab", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает очередь строительства и карточку каждого здания", async () => {
        const BuildingsTab = await loadBuildingsTab();
        seedEconomy({
            buildings: {
                Sawmill: makeBuildingSnapshot("Sawmill", { name: "Лесопилка" }),
                Granary: makeBuildingSnapshot("Granary", {
                    name: "Амбар",
                    category: "storage"
                })
            }
        });

        render(<BuildingsTab />);

        expect(screen.getByText("Здания")).toBeInTheDocument();
        expect(screen.getByText("Очередь строительства")).toBeInTheDocument();
        expect(screen.getByText("Лесопилка")).toBeInTheDocument();
        expect(screen.getByText("Амбар")).toBeInTheDocument();
    });
});
