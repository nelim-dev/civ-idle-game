// @vitest-environment jsdom

import type { ComponentType } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { getGameManager } from "@/logic/GameManager";
import { makeBuildingSnapshot } from "@/test/fixtures/economySnapshot";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

type ConstructionQueueComponent = ComponentType<Record<string, never>>;

async function loadConstructionQueue(): Promise<ConstructionQueueComponent> {
    const module = await vi.importActual<{
        ConstructionQueue: ConstructionQueueComponent;
    }>("./ConstructionQueue");
    return module.ConstructionQueue;
}

function project(
    buildingId: string,
    overrides: Record<string, string> = {}
): Record<string, string> {
    return {
        buildingId,
        count: "2",
        progress: "1",
        requiredPower: "5",
        priority: "0",
        ...overrides
    };
}

describe("ConstructionQueue", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает пустое состояние", async () => {
        const ConstructionQueue = await loadConstructionQueue();

        render(<ConstructionQueue />);

        expect(screen.getByText("Очередь пуста")).toBeInTheDocument();
    });

    it("показывает проект, прогресс и приоритет", async () => {
        const ConstructionQueue = await loadConstructionQueue();
        seedEconomy({
            buildings: {
                Sawmill: makeBuildingSnapshot("Sawmill", { name: "Лесопилка" })
            },
            constructionProjects: [project("Sawmill")]
        });

        render(<ConstructionQueue />);

        expect(screen.getByText("Лесопилка")).toBeInTheDocument();
        expect(screen.getByText(/2 шт\./)).toBeInTheDocument();
        expect(screen.getByText(/Прогресс:\s*1\s*\/\s*5/)).toBeInTheDocument();
        expect(screen.getByLabelText("Приоритет проекта")).toHaveValue("0");
    });

    it("меняет приоритет проекта командой construction:priority", async () => {
        const ConstructionQueue = await loadConstructionQueue();
        seedEconomy({
            buildings: {
                Sawmill: makeBuildingSnapshot("Sawmill", { name: "Лесопилка" })
            },
            constructionProjects: [project("Sawmill")]
        });
        const send = vi.spyOn(getGameManager(), "send");

        render(<ConstructionQueue />);

        fireEvent.change(screen.getByLabelText("Приоритет проекта"), {
            target: { value: "7" }
        });

        expect(send).toHaveBeenCalledWith("construction:priority", {
            buildingId: "Sawmill",
            priority: 7
        });
    });

    it("отменяет проект командой construction:cancel", async () => {
        const ConstructionQueue = await loadConstructionQueue();
        seedEconomy({
            buildings: {
                Sawmill: makeBuildingSnapshot("Sawmill", { name: "Лесопилка" })
            },
            constructionProjects: [project("Sawmill")]
        });
        const send = vi.spyOn(getGameManager(), "send");

        render(<ConstructionQueue />);

        fireEvent.click(screen.getByRole("button", { name: "Отменить" }));

        expect(send).toHaveBeenCalledWith("construction:cancel", {
            buildingId: "Sawmill"
        });
    });

    it("показывает не более восьми проектов", async () => {
        const ConstructionQueue = await loadConstructionQueue();
        const projects = Array.from({ length: 9 }, (_, index) => {
            const id = `Building${index + 1}`;
            return { id, project: project(id) };
        });
        seedEconomy({
            buildings: Object.fromEntries(
                projects.map(({ id }) => [
                    id,
                    makeBuildingSnapshot(id, { name: id })
                ])
            ),
            constructionProjects: projects.map(({ project }) => project)
        });

        render(<ConstructionQueue />);

        expect(screen.getAllByRole("listitem")).toHaveLength(8);
    });
});
