// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { ConstructionQueue } from "./ConstructionQueue";
import { makeBuildingSnapshot } from "@/test/fixtures/economySnapshot";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

/**
 * Пробел §6.2.1 docs/ui.md: ожидаемое число ходов до завершения.
 * Значение приходит в снимке проекта как expectedTurns.
 */
describe("ConstructionQueue: ожидаемые ходы", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает ожидаемое число ходов до завершения", () => {
        seedEconomy({
            buildings: {
                Sawmill: makeBuildingSnapshot("Sawmill", { name: "Лесопилка" })
            },
            constructionProjects: [
                {
                    buildingId: "Sawmill",
                    count: "2",
                    progress: "1",
                    requiredPower: "5",
                    priority: "0",
                    expectedTurns: "4"
                }
            ]
        });

        render(<ConstructionQueue />);

        expect(screen.getByText(/Осталось ходов:\s*4/)).toBeInTheDocument();
    });
});
