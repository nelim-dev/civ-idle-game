// @vitest-environment jsdom

import type { ComponentType } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { getGameManager } from "@/logic/GameManager";
import { makePopulationSnapshot } from "@/test/fixtures/economySnapshot";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

type PopulationTabComponent = ComponentType<Record<string, never>>;

async function loadPopulationTab(): Promise<PopulationTabComponent> {
    const module = await vi.importActual<{
        PopulationTab: PopulationTabComponent;
    }>("./PopulationTab");
    return module.PopulationTab;
}

function seedPopulation(
    overrides: Parameters<typeof makePopulationSnapshot>[1] = {}
): void {
    seedEconomy({
        population: {
            Peasants: makePopulationSnapshot("Peasants", {
                name: "Крестьяне",
                count: "10",
                housingRequired: "10",
                housingCapacity: "10",
                satisfaction: "1",
                foodCoverage: "1",
                waterCoverage: "1",
                currentGrowth: "0",
                currentMortality: "0",
                currentRebellion: "0",
                availableWorkers: "10",
                employedWorkers: "0",
                unemployedWorkers: "10",
                ...overrides
            })
        }
    });
}

describe("PopulationTab", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает население, жильё, покрытия и рабочих", async () => {
        const PopulationTab = await loadPopulationTab();
        seedPopulation();

        render(<PopulationTab />);

        expect(screen.getByText("Население")).toBeInTheDocument();
        expect(screen.getByText("Крестьяне")).toBeInTheDocument();
        expect(screen.getByText(/Численность:\s*10/)).toBeInTheDocument();
        expect(screen.getByText(/Жильё:\s*10\s*\/\s*10/)).toBeInTheDocument();
        expect(screen.getByText(/Удовлетворённость:\s*1\.00/)).toBeInTheDocument();
        expect(screen.getByText(/Еда:\s*1\.00/)).toBeInTheDocument();
        expect(screen.getByText(/Вода:\s*1\.00/)).toBeInTheDocument();
        expect(screen.getByText(/Рост:\s*0\.00/)).toBeInTheDocument();
        expect(screen.getByText(/Смертность:\s*0\.00/)).toBeInTheDocument();
        expect(screen.getByText(/Бунт:\s*0\.00/)).toBeInTheDocument();
        expect(
            screen.getByText(/Рабочие:\s*0 занято\s*\/\s*10 свободно/)
        ).toBeInTheDocument();
    });

    it("меняет политику питания командой population:foodPolicy", async () => {
        const PopulationTab = await loadPopulationTab();
        seedPopulation();
        const send = vi.spyOn(getGameManager(), "send");

        render(<PopulationTab />);

        fireEvent.change(screen.getByLabelText("Политика питания"), {
            target: { value: "abundant" }
        });

        expect(send).toHaveBeenCalledWith("population:foodPolicy", {
            policy: "abundant"
        });
    });

    it("показывает предупреждения о забастовке и гражданской войне", async () => {
        const PopulationTab = await loadPopulationTab();
        seedPopulation({ warnings: ["strike", "civilWar"] });

        render(<PopulationTab />);

        expect(screen.getByText("Забастовка")).toBeInTheDocument();
        expect(screen.getByText("Гражданская война")).toBeInTheDocument();
    });
});
