import type {
    EconomySnapshot,
    PopulationSnapshot
} from "@/shared/types/Economy";
import type { ResourceData } from "@/shared/types/Resource";
import { makeResourceData } from "./resources";

/**
 * Фикстуры снимка для компонентных тестов.
 * Числа задаются тестом явно, чтобы ожидания не зависели от src/data/*.json.
 */

export function makeResourceSnapshot(
    overrides: Partial<ResourceData> & Pick<ResourceData, "id">
): ResourceData {
    return makeResourceData(overrides);
}

export function makeBuildingSnapshot(
    id: string,
    overrides: Record<string, unknown> = {}
): Record<string, unknown> {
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
        hpSum: "100",
        maxHpSum: "100",
        decayLevel: "0",
        decayPerTurn: "0",
        cost: {},
        priority: "0",
        efficiency: "1",
        power: "100",
        level: "1",
        maxLevel: "1",
        open: true,
        storageBonus: {},
        housingCapacity: "0",
        owned: "1",
        maintenanceEnabled: true,
        ...overrides
    };
}

export function makePopulationSnapshot(
    id: string,
    overrides: Partial<PopulationSnapshot> = {}
): PopulationSnapshot {
    return {
        id,
        name: id,
        icon: "",
        count: "10",
        housingRequired: "10",
        housingCapacity: "10",
        foodPolicy: "normal",
        foodCoverage: "1",
        waterCoverage: "1",
        housingCoverage: "1",
        satisfaction: "1",
        currentGrowth: "0",
        currentMortality: "0",
        currentRebellion: "0",
        availableWorkers: "10",
        employedWorkers: "0",
        unemployedWorkers: "10",
        civilWarCooldown: "0",
        isDefeated: false,
        defeatReason: null,
        warnings: [],
        ...overrides
    };
}

export function makeEconomySnapshot(
    overrides: Partial<EconomySnapshot> = {}
): EconomySnapshot {
    return {
        resources: {},
        balanceHistory: {},
        balanceHistoryLength: 0,
        buildings: {},
        constructionProjects: [],
        population: {},
        warnings: [],
        ...overrides
    };
}
