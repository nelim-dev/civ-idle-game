// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { ResourcePanel } from "./ResourcePanel";
import { makeResourceSnapshot } from "@/test/fixtures/economySnapshot";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

/**
 * Пробелы §6.1 docs/ui.md: таблица ресурсов с колонками баланса и прогноза.
 * Прогноз для отрицательного баланса: count / |balance|, округление вниз.
 */
describe("ResourcePanel: баланс и прогноз", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает колонки ресурса, склада, баланса и прогноза", () => {
        seedEconomy({
            resources: {
                Wood: makeResourceSnapshot({
                    id: "Wood",
                    name: "Древесина",
                    count: "10",
                    storage: "100"
                })
            },
            balanceHistory: {
                Wood: [{ count: "10", income: "0.00", expense: "2.00" }]
            }
        });

        render(<ResourcePanel />);

        expect(screen.getByText("Ресурс")).toBeInTheDocument();
        expect(screen.getByText("Количество")).toBeInTheDocument();
        expect(screen.getByText("Склад")).toBeInTheDocument();
        expect(screen.getByText("Баланс")).toBeInTheDocument();
        expect(screen.getByText("Прогноз")).toBeInTheDocument();
    });

    it("считает баланс как доход минус расход", () => {
        seedEconomy({
            resources: {
                Wood: makeResourceSnapshot({
                    id: "Wood",
                    name: "Древесина",
                    count: "10",
                    storage: "100"
                })
            },
            balanceHistory: {
                Wood: [{ count: "10", income: "5.00", expense: "2.00" }]
            }
        });

        render(<ResourcePanel />);

        expect(screen.getByText(/\+3\.00/)).toBeInTheDocument();
    });

    it("показывает, на сколько ходов хватит при отрицательном балансе", () => {
        seedEconomy({
            resources: {
                Wood: makeResourceSnapshot({
                    id: "Wood",
                    name: "Древесина",
                    count: "10",
                    storage: "100"
                })
            },
            balanceHistory: {
                Wood: [{ count: "10", income: "0.00", expense: "2.00" }]
            }
        });

        render(<ResourcePanel />);

        expect(screen.getByText(/-2\.00/)).toBeInTheDocument();
        expect(screen.getByText(/5 ходов/)).toBeInTheDocument();
    });
});
