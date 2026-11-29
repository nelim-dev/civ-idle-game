// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { BuildingCard } from "./BuildingCard";
import { makeBuildingSnapshot } from "@/test/fixtures/economySnapshot";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

const BUILDING_ID = "Sawmill";

function seedBuilding(): void {
    seedEconomy({
        buildings: {
            [BUILDING_ID]: makeBuildingSnapshot(BUILDING_ID, {
                name: "Лесопилка",
                category: "storage",
                owned: "1",
                level: "1",
                power: "50",
                efficiency: "0.75"
            })
        }
    });
}

/**
 * Пробелы §6.2.2 docs/ui.md: категория, эффективная мощность и выбор
 * мощности выпадающим списком шагом 5%.
 */
describe("BuildingCard: категория, эффективная мощность и мощность", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает категорию здания", () => {
        seedBuilding();

        render(<BuildingCard buildingId={BUILDING_ID} />);

        expect(screen.getByText(/Категория:\s*storage/)).toBeInTheDocument();
    });

    it("показывает эффективную мощность с учётом efficiency", () => {
        seedBuilding();

        render(<BuildingCard buildingId={BUILDING_ID} />);

        // power 50 × efficiency 0.75 = 37.50
        expect(
            screen.getByText(/Эффективная мощность:\s*37\.50/)
        ).toBeInTheDocument();
    });

    it("выбирает мощность выпадающим списком шагом 5% от 0 до 100", () => {
        seedBuilding();

        render(<BuildingCard buildingId={BUILDING_ID} />);

        const power = screen.getByLabelText("Мощность") as HTMLSelectElement;

        expect(power.tagName).toBe("SELECT");
        expect(Array.from(power.options).map((option) => option.value)).toEqual(
            Array.from({ length: 21 }, (_, index) => String(index * 5))
        );
    });
});
