// @vitest-environment jsdom

import type { ComponentType } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { getGameManager } from "@/logic/GameManager";
import {
    makeBuildingSnapshot,
    makeResourceSnapshot
} from "@/test/fixtures/economySnapshot";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

type BuildingCardComponent = ComponentType<{ buildingId: string }>;

async function loadBuildingCard(): Promise<BuildingCardComponent> {
    const module = await vi.importActual<{
        BuildingCard: BuildingCardComponent;
    }>("./BuildingCard");
    return module.BuildingCard;
}

const BUILDING_ID = "Sawmill";

function seedBuilding(
    overrides: Record<string, unknown> = {},
    woodCount = "100",
    extraResources: Record<string, ReturnType<typeof makeResourceSnapshot>> = {}
): void {
    seedEconomy({
        buildings: {
            [BUILDING_ID]: makeBuildingSnapshot(BUILDING_ID, {
                name: "Лесопилка",
                owned: "3",
                level: "1",
                power: "50",
                priority: "2",
                efficiency: "0.75",
                decayLevel: "12",
                hp: "80",
                maxHp: "100",
                produces: { Wood: "2.00" },
                consumes: { Tree: "1.00" },
                // Суммарные потоки группы: базовая ставка × owned × power ×
                // efficiency × levelFactor. Логика считает их и кладёт в снимок.
                currentProduces: { Wood: "2.25" },
                currentConsumes: { Tree: "1.13" },
                storageBonus: { Wood: "10" },
                housingCapacity: "4",
                totalStorageBonus: { Wood: "11.25" },
                totalHousingCapacity: "4.50",
                canBuild: true,
                ...overrides
            })
        },
        resources: {
            Wood: makeResourceSnapshot({
                id: "Wood",
                name: "Древесина",
                count: woodCount,
                storage: "1000"
            }),
            ...extraResources
        }
    });
}

describe("BuildingCard", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает состояние здания и предпросмотр производства", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding();

        render(<BuildingCard buildingId={BUILDING_ID} />);

        expect(screen.getByText("Лесопилка")).toBeInTheDocument();
        expect(screen.getByText(/В наличии:\s*3/)).toBeInTheDocument();
        expect(screen.getByText(/Уровень:\s*1/)).toBeInTheDocument();
        expect(screen.getByText(/Эффективность:\s*0\.75/)).toBeInTheDocument();
        expect(screen.getByText(/Износ:\s*12/)).toBeInTheDocument();
        expect(screen.getByText(/HP:\s*80\s*\/\s*100/)).toBeInTheDocument();
        expect(screen.getByText(/Производит:.*Wood.*2\.25/)).toBeInTheDocument();
        expect(screen.getByText(/Потребляет:.*Tree.*1\.13/)).toBeInTheDocument();
    });

    it("показывает суммарные склады и жильё, а базовые ставки — в подсказке", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding();

        render(<BuildingCard buildingId={BUILDING_ID} />);

        expect(screen.getByText(/Склады:.*Wood.*11\.25/)).toBeInTheDocument();
        expect(screen.getByText(/Жильё:.*4\.50/)).toBeInTheDocument();
        // Базовая ставка одного здания остаётся в подсказке.
        expect(
            screen.getByText(/Производит:/).getAttribute("title")
        ).toContain("Wood 2.00");
    });

    it("меняет мощность командой building:power", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding();
        const send = vi.spyOn(getGameManager(), "send");

        render(<BuildingCard buildingId={BUILDING_ID} />);

        fireEvent.change(screen.getByLabelText("Мощность"), {
            target: { value: "40" }
        });

        expect(send).toHaveBeenCalledWith("building:power", {
            buildingId: BUILDING_ID,
            power: 40
        });
    });

    it("меняет приоритет командой building:priority", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding();
        const send = vi.spyOn(getGameManager(), "send");

        render(<BuildingCard buildingId={BUILDING_ID} />);

        fireEvent.change(screen.getByLabelText("Приоритет"), {
            target: { value: "7" }
        });

        expect(send).toHaveBeenCalledWith("building:priority", {
            buildingId: BUILDING_ID,
            priority: 7
        });
    });

    it("переключает поддержание командой building:maintenance", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding();
        const send = vi.spyOn(getGameManager(), "send");

        render(<BuildingCard buildingId={BUILDING_ID} />);

        fireEvent.click(screen.getByLabelText("Поддержание"));

        expect(send).toHaveBeenCalledWith("building:maintenance", {
            buildingId: BUILDING_ID,
            enabled: false
        });
    });

    it("строит указанное количество командой building:build", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding({ cost: { Wood: "5" } });
        const send = vi.spyOn(getGameManager(), "send");

        render(<BuildingCard buildingId={BUILDING_ID} />);

        fireEvent.change(screen.getByLabelText("Количество"), {
            target: { value: "3" }
        });
        fireEvent.click(screen.getByRole("button", { name: "Построить" }));

        expect(send).toHaveBeenCalledWith("building:build", {
            buildingId: BUILDING_ID,
            count: 3
        });
    });

    it("сносит указанное количество командой building:destroy", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding();
        const send = vi.spyOn(getGameManager(), "send");

        render(<BuildingCard buildingId={BUILDING_ID} />);

        fireEvent.change(screen.getByLabelText("Количество"), {
            target: { value: "2" }
        });
        fireEvent.click(screen.getByRole("button", { name: "Снести" }));

        expect(send).toHaveBeenCalledWith("building:destroy", {
            buildingId: BUILDING_ID,
            count: 2
        });
    });

    it("делает постройку неактивной при нехватке материалов и показывает подсказку", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding({ cost: { Wood: "100" }, canBuild: false }, "10");

        render(<BuildingCard buildingId={BUILDING_ID} />);

        expect(screen.getByRole("button", { name: "Построить" })).toBeDisabled();
        expect(screen.getByTitle(/Материал: Wood 100 \/ 10/)).toBeInTheDocument();
    });

    it("не блокирует постройку из-за BuildPower, если логика разрешила", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding(
            {
                cost: { Wood: "50", BuildPower: "200" },
                canBuild: true
            },
            "100",
            {
                BuildPower: makeResourceSnapshot({
                    id: "BuildPower",
                    name: "Строительные мощности",
                    count: "0",
                    storage: "0"
                })
            }
        );

        render(<BuildingCard buildingId={BUILDING_ID} />);

        expect(
            screen.getByRole("button", { name: "Построить" })
        ).toBeEnabled();
    });

    it("уважает запрет логики, даже если материалов хватает", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding({ cost: { Wood: "50" }, canBuild: false }, "100");

        render(<BuildingCard buildingId={BUILDING_ID} />);

        expect(
            screen.getByRole("button", { name: "Построить" })
        ).toBeDisabled();
    });

    it("показывает кнопку улучшения и блокирует её без исследования", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding({ canUpgrade: false, upgradeReason: "research" });

        render(<BuildingCard buildingId={BUILDING_ID} />);

        const button = screen.getByRole("button", { name: "Улучшить" });
        expect(button).toBeDisabled();
        expect(button.getAttribute("title")).toContain("исследован");
    });

    it("отправляет building:upgrade при доступном улучшении", async () => {
        const BuildingCard = await loadBuildingCard();
        seedBuilding({
            canUpgrade: true,
            upgradeReason: null,
            upgradeCost: { Wood: "50" }
        });
        const send = vi.spyOn(getGameManager(), "send");

        render(<BuildingCard buildingId={BUILDING_ID} />);

        fireEvent.click(screen.getByRole("button", { name: "Улучшить" }));

        expect(send).toHaveBeenCalledWith("building:upgrade", {
            buildingId: BUILDING_ID
        });
    });
});
