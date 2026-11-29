// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { PopulationTab } from "./PopulationTab";
import type { PopulationSnapshot } from "@/shared/types/Economy";
import { makePopulationSnapshot } from "@/test/fixtures/economySnapshot";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

/**
 * Пробелы §6.3 docs/ui.md: описание, покрытие жилья, доступные рабочие,
 * кулдаун гражданской войны и прогресс-бары покрытий.
 * description пока отсутствует в PopulationSnapshot и приходит в снимке.
 */
function seedPopulation(): void {
    const population = {
        ...makePopulationSnapshot("Peasants", {
            name: "Крестьяне",
            count: "10",
            housingRequired: "10",
            housingCapacity: "10",
            housingCoverage: "1",
            foodCoverage: "1",
            waterCoverage: "0.5",
            availableWorkers: "10",
            employedWorkers: "4",
            unemployedWorkers: "6",
            civilWarCooldown: "50"
        }),
        description: "Земледельцы"
    } as PopulationSnapshot & { description: string };

    seedEconomy({ population: { Peasants: population } });
}

describe("PopulationTab: описание, покрытия и рабочие", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает описание населения", () => {
        seedPopulation();

        render(<PopulationTab />);

        expect(screen.getByText("Земледельцы")).toBeInTheDocument();
    });

    it("показывает покрытие жилья, доступных рабочих и кулдаун", () => {
        seedPopulation();

        render(<PopulationTab />);

        expect(screen.getByText(/Покрытие жилья:\s*1\.00/)).toBeInTheDocument();
        expect(
            screen.getByText(/Доступные рабочие:\s*10\.00/)
        ).toBeInTheDocument();
        expect(
            screen.getByText(/Кулдаун гражданской войны:\s*50/)
        ).toBeInTheDocument();
    });

    it("показывает покрытия еды, воды и жилья прогресс-барами", () => {
        seedPopulation();

        render(<PopulationTab />);

        expect(
            screen.getByRole("progressbar", { name: "Покрытие еды" })
        ).toHaveAttribute("aria-valuenow", "100");
        expect(
            screen.getByRole("progressbar", { name: "Покрытие воды" })
        ).toHaveAttribute("aria-valuenow", "50");
        expect(
            screen.getByRole("progressbar", { name: "Покрытие жилья" })
        ).toHaveAttribute("aria-valuenow", "100");
    });
});
