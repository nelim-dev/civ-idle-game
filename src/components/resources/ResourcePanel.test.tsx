// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { ResourcePanel } from "./ResourcePanel";
import { makeResourceSnapshot } from "@/test/fixtures/economySnapshot";
import { seedEconomy } from "@/test/helpers/seedEconomy";
import { resetGameStore } from "@/test/helpers/resetGameStore";

describe("ResourcePanel", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("скрывает закрытые ресурсы, включая Money", () => {
        seedEconomy({
            resources: {
                Wood: makeResourceSnapshot({
                    id: "Wood",
                    name: "Древесина",
                    open: true
                }),
                Money: makeResourceSnapshot({
                    id: "Money",
                    name: "Деньги",
                    open: false
                })
            }
        });

        render(<ResourcePanel />);

        expect(screen.getByText("Древесина")).toBeInTheDocument();
        expect(screen.queryByText("Деньги")).not.toBeInTheDocument();
    });

    it("разделяет ресурсы игрока и природные запасы", () => {
        seedEconomy({
            resources: {
                Wood: makeResourceSnapshot({
                    id: "Wood",
                    name: "Древесина",
                    owner: "player"
                }),
                Tree: makeResourceSnapshot({
                    id: "Tree",
                    name: "Дерево",
                    owner: "nature"
                })
            }
        });

        render(<ResourcePanel />);

        expect(screen.getByText("Ресурсы игрока")).toBeInTheDocument();
        expect(screen.getByText("Природные запасы")).toBeInTheDocument();
        expect(screen.getByText("Древесина")).toBeInTheDocument();
        expect(screen.getByText("Дерево")).toBeInTheDocument();
    });
});
