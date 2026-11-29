import type { ResourceData } from "@/shared/types/Resource";

/**
 * Запись истории баланса для UI.
 * Числа отформатированы для отображения, точность здесь не важна.
 */
export interface BalanceHistoryEntry {
    count: string;
    income: string;
    expense: string;
    /** Подготовленный логикой баланс за ход: income − expense со знаком. */
    balance?: string;
    /** Подготовленный логикой прогноз: на сколько ходов хватит запаса. */
    forecast?: string;
}

/**
 * Вклад одного здания в баланс ресурса для раскрытия таблицы (docs/ui.md
 * §6.1.1). Числа — форматированные строки, как и остальной снимок для UI.
 */
export interface BuildingResourceBreakdown {
    buildingId: string;
    name: string;
    /** Производит ресурс за ход. */
    produces: string;
    /** Потребляет ресурс за ход. */
    consumes: string;
    /** Полная стоимость поддержания за ход. */
    maintenanceCost: string;
}

/**
 * Политика питания масштабирует все материальные ресурсы группы населения
 * (docs/game-design_v1.md §8.2).
 */
export type FoodPolicy = "economy" | "normal" | "abundant";

/** Причина поражения; null — игра продолжается. */
export type DefeatReason = "extinction" | "civilWar" | null;

/** Предупреждения панели населения (docs/game-design_v1.md §13.2). */
export type PopulationWarning =
    | "hunger"
    | "waterShortage"
    | "rebellion"
    | "strike"
    | "civilWar";

/**
 * Снимок одного типа населения для UI.
 * Числовые поля — форматированные строки, точность для расчётов не нужна.
 */
export interface PopulationSnapshot {
    id: string;
    name: string;
    icon: string;
    /** Описание типа населения из контента; необязательно для старых снимков. */
    description?: string;
    count: string;
    housingRequired: string;
    housingCapacity: string;
    foodPolicy: FoodPolicy;
    foodCoverage: string;
    waterCoverage: string;
    housingCoverage: string;
    satisfaction: string;
    currentGrowth: string;
    currentMortality: string;
    currentRebellion: string;
    availableWorkers: string;
    employedWorkers: string;
    unemployedWorkers: string;
    civilWarCooldown: string;
    isDefeated: boolean;
    defeatReason: DefeatReason;
    warnings: PopulationWarning[];
}

/**
 * Снимок экономики для store/UI.
 * Формируется чистой serialize() в EconomySystem, без записи в store.
 */
export interface EconomySnapshot {
    resources: Record<string, ResourceData>;
    balanceHistory: Record<string, BalanceHistoryEntry[]>;
    balanceHistoryLength: number;
    /**
     * Разбивка баланса по зданиям: какой вклад вносит здание в доход, расход
     * и поддержание каждого ресурса (docs/ui.md §6.1.1).
     */
    resourceBreakdown?: Record<string, BuildingResourceBreakdown[]>;
    /**
     * Снимок зданий для UI. Формат строк — как у serializeForStore,
     * поэтому store не работает с Decimal напрямую.
     */
    buildings?: Record<string, Record<string, unknown>>;
    /** Очередь строительства в снимке для UI. */
    constructionProjects?: Array<Record<string, string>>;
    /** Снимок населения по типам. */
    population?: Record<string, PopulationSnapshot>;
    /** Агрегированные предупреждения населения для верхней панели. */
    warnings?: PopulationWarning[];
}
