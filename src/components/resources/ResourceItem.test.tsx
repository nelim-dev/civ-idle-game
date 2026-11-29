// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { ResourceItem } from "./ResourceItem";
import { makeResourceSnapshot } from "@/test/fixtures/economySnapshot";
import { seedEconomy } from "@/test/helpers/seedEconomy";
import { resetGameStore } from "@/test/helpers/resetGameStore";

describe("ResourceItem", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("при storage = 0 показывает 0, а не бесконечность", () => {
        const resource = makeResourceSnapshot({
            id: "Wood",
            name: "Древесина",
            count: "0",
            storage: "0"
        });
        seedEconomy({ resources: { Wood: resource } });

        render(<ResourceItem resource={resource} />);

        expect(screen.getByText("0 / 0")).toBeInTheDocument();
        expect(screen.queryByText(/∞/)).not.toBeInTheDocument();
    });

    it("показывает количество, вместимость и подсказку баланса", () => {
        const resource = makeResourceSnapshot({
            id: "Wood",
            name: "Древесина",
            count: "40",
            storage: "100"
        });
        seedEconomy({
            resources: { Wood: resource },
            balanceHistory: {
                Wood: [{ count: "40", income: "5.00", expense: "2.00" }]
            }
        });

        render(<ResourceItem resource={resource} />);

        expect(screen.getByText("40 / 100")).toBeInTheDocument();
        expect(screen.getByTitle(/Доход: 5\.00/)).toBeInTheDocument();
        expect(screen.getByTitle(/Расход: 2\.00/)).toBeInTheDocument();
    });
});
