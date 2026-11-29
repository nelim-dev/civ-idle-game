import { EconomySystem } from "./EconomySystem";
import { EventBus } from "@/logic/EventBus";
import type { BuildingData } from "./BuildingSystem/Building";
import type { Population } from "./PopulationSystem/PopulationSystem";
import type { ResourceData } from "@/shared/types/Resource";
import { makeResourceData } from "@/test/fixtures/resources";
import { makePopulationData } from "@/test/fixtures/population";

/**
 * Команды UI этапа 4. Кнопки панелей не вызывают менеджеры напрямую:
 * они отправляют событие через фасад, а подписчик в EconomySystem
 * делегирует его своему менеджеру. Схема событий:
 *
 * - building:build          { buildingId, count }
 * - building:destroy        { buildingId, count }
 * - building:power          { buildingId, power }
 * - building:priority       { buildingId, priority }
 * - building:maintenance    { buildingId, enabled }
 * - construction:cancel     { buildingId }
 * - construction:priority   { buildingId, priority }
 * - population:foodPolicy   { policy }
 *
 * Политика питания в текущей модели общая для всех типов населения,
 * поэтому payload содержит только policy.
 */

function makeBuildingData(
    overrides: Partial<BuildingData> & Pick<BuildingData, "id">
): BuildingData {
    const { id, ...rest } = overrides;
    return {
        id,
        name: id,
        description: "",
        icon: "",
        category: "production",
        era: "1",
        extraction: false,
        produces: {},
        consumes: {},
        workersRequired: "0",
        hp: "100",
        maxHp: "100",
        decayPerTurn: "0",
        cost: {},
        priority: "0",
        power: "100",
        level: "1",
        maxLevel: "1",
        open: true,
        storageBonus: {},
        housingCapacity: "0",
        owned: "5",
        ...rest
    };
}

const RESOURCES: ResourceData[] = [
    makeResourceData({ id: "Wood", count: "0", storage: "1000" }),
    makeResourceData({ id: "Food", count: "0", storage: "1000" }),
    makeResourceData({ id: "Water", count: "0", storage: "1000" }),
    makeResourceData({
        id: "BuildPower",
        count: "0",
        storage: "0",
        spoilRate: "1"
    })
];

function createSystem(
    buildings: BuildingData[],
    population: Population[] = [makePopulationData({ id: "Peasants" })]
): { system: EconomySystem; eventBus: EventBus } {
    const eventBus = new EventBus();
    return {
        system: new EconomySystem(eventBus, RESOURCES, buildings, population),
        eventBus
    };
}

interface CommandsSnapshot {
    buildings?: Record<string, Record<string, unknown>>;
    constructionProjects?: Array<Record<string, string>>;
    population?: Record<string, { foodPolicy: string }>;
}

function snapshot(system: EconomySystem): CommandsSnapshot {
    return system.serialize() as unknown as CommandsSnapshot;
}

function buildingField(
    system: EconomySystem,
    buildingId: string,
    field: string
): unknown {
    return snapshot(system).buildings?.[buildingId]?.[field];
}

interface SaveWithProjects {
    economy: {
        buildingsManager: {
            constructionProjects: Array<Record<string, string>>;
        };
    };
}

/**
 * Засевает очередь через lossless-формат, чтобы тест отмены не зависел
 * от команды постройки и падал именно из-за отсутствия подписчика.
 */
function seedConstructionProject(
    system: EconomySystem,
    buildingId: string
): void {
    const save = system.serializeForSave() as unknown as SaveWithProjects;
    save.economy.buildingsManager.constructionProjects = [
        {
            buildingId,
            count: "2",
            progress: "0",
            requiredPower: "5",
            priority: "0"
        }
    ];
    system.deserializeForSave(save);
}

describe("EconomySystem: команды UI", () => {
    describe("здания", () => {
        it("building:build ставит проект в очередь строительства", () => {
            const { system, eventBus } = createSystem([
                makeBuildingData({ id: "Sawmill", cost: { BuildPower: "5" } })
            ]);

            eventBus.emit("building:build", { buildingId: "Sawmill", count: 3 });

            const projects = snapshot(system).constructionProjects ?? [];
            expect(projects).toHaveLength(1);
            expect(projects[0].buildingId).toBe("Sawmill");
            expect(Number(projects[0].count)).toBe(3);
        });

        it("повторный building:build увеличивает существующий проект", () => {
            const { system, eventBus } = createSystem([
                makeBuildingData({ id: "Sawmill", cost: { BuildPower: "5" } })
            ]);

            eventBus.emit("building:build", { buildingId: "Sawmill", count: 2 });
            eventBus.emit("building:build", { buildingId: "Sawmill", count: 3 });

            const projects = snapshot(system).constructionProjects ?? [];
            expect(projects).toHaveLength(1);
            expect(Number(projects[0].count)).toBe(5);
        });

        it("building:destroy уменьшает owned на указанное количество", () => {
            const { system, eventBus } = createSystem([
                makeBuildingData({ id: "Sawmill", owned: "5" })
            ]);
            const before = Number(buildingField(system, "Sawmill", "owned"));

            eventBus.emit("building:destroy", { buildingId: "Sawmill", count: 2 });

            expect(Number(buildingField(system, "Sawmill", "owned"))).toBe(
                before - 2
            );
        });

        it("building:power задаёт мощность здания", () => {
            const { system, eventBus } = createSystem([
                makeBuildingData({ id: "Sawmill" })
            ]);

            eventBus.emit("building:power", { buildingId: "Sawmill", power: 40 });

            expect(Number(buildingField(system, "Sawmill", "power"))).toBe(40);
        });

        it("building:priority задаёт приоритет здания", () => {
            const { system, eventBus } = createSystem([
                makeBuildingData({ id: "Sawmill" })
            ]);

            eventBus.emit("building:priority", {
                buildingId: "Sawmill",
                priority: 7
            });

            expect(Number(buildingField(system, "Sawmill", "priority"))).toBe(7);
        });

        it("building:maintenance переключает поддержание и отражается в снимке", () => {
            const { system, eventBus } = createSystem([
                makeBuildingData({ id: "Sawmill" })
            ]);

            expect(buildingField(system, "Sawmill", "maintenanceEnabled")).toBe(
                true
            );

            eventBus.emit("building:maintenance", {
                buildingId: "Sawmill",
                enabled: false
            });

            expect(buildingField(system, "Sawmill", "maintenanceEnabled")).toBe(
                false
            );
        });
    });

    describe("очередь строительства", () => {
        it("construction:cancel убирает проект", () => {
            const { system, eventBus } = createSystem([
                makeBuildingData({ id: "Sawmill", cost: { BuildPower: "5" } })
            ]);
            seedConstructionProject(system, "Sawmill");
            expect(snapshot(system).constructionProjects).toHaveLength(1);

            eventBus.emit("construction:cancel", { buildingId: "Sawmill" });

            expect(snapshot(system).constructionProjects).toEqual([]);
        });

        it("construction:priority задаёт приоритет проекта", () => {
            const { system, eventBus } = createSystem([
                makeBuildingData({ id: "Sawmill", cost: { BuildPower: "5" } })
            ]);

            eventBus.emit("building:build", { buildingId: "Sawmill", count: 2 });
            eventBus.emit("construction:priority", {
                buildingId: "Sawmill",
                priority: 12
            });

            const projects = snapshot(system).constructionProjects ?? [];
            expect(Number(projects[0].priority)).toBe(12);
        });
    });

    describe("население", () => {
        it("population:foodPolicy меняет политику питания в снимке", () => {
            const { system, eventBus } = createSystem(
                [],
                [makePopulationData({ id: "Peasants" })]
            );

            eventBus.emit("population:foodPolicy", { policy: "abundant" });

            expect(snapshot(system).population?.Peasants?.foodPolicy).toBe(
                "abundant"
            );
        });
    });
});
