import Decimal from "break_infinity.js";
import { EventBus } from "@/logic/EventBus";
import { Saveable } from "@/logic/services/GameSave/Isaveable";
import { ResourceManager } from "./ResourceSystem/ResourceManager";
import { BuildingManager } from "./BuildingSystem/BuildingManager";
import type { BuildingData } from "./BuildingSystem/Building";
import { PopulationSystem } from "./PopulationSystem/PopulationSystem";
import type { Population } from "./PopulationSystem/PopulationSystem";
import type { ResourceData } from "@/shared/types/Resource";
import type {
    BuildingResourceBreakdown,
    EconomySnapshot,
    FoodPolicy,
    PopulationWarning
} from "@/shared/types/Economy";

export class EconomySystem implements Saveable{
    private tickSubscribeOff: () => void;
    /** Отписки от команд UI; нужны для чистого жизненного цикла системы. */
    private commandSubscribeOffs: Array<() => void> = [];
    /** Канал событий: после команд UI испускаем "economy:changed". */
    private eventBus: EventBus;
    private resourcesManager: ResourceManager;
    private buildingManager: BuildingManager;
    private populationSystem: PopulationSystem;
    constructor(
        eventBus: EventBus,
        resourcesData: ResourceData[],
        buildingsData: BuildingData[] = [],
        populationData: Population[] = []
    ){
        this.eventBus = eventBus;
        this.tickSubscribeOff = eventBus.on("tick", this.handleTick);
        this.resourcesManager = new ResourceManager(resourcesData);
        this.buildingManager = new BuildingManager(buildingsData, this.resourcesManager);
        // Провайдеры позволяют пересчитать производные значения населения
        // после загрузки сейва, не меняя ресурсы и здания.
        this.populationSystem = new PopulationSystem(
            populationData,
            this.resourcesManager,
            {
                housingCapacityProvider: () =>
                    this.buildingManager.getTotalHousingCapacity(),
                workerDemandProvider: () =>
                    this.buildingManager.getTotalWorkerDemand()
            }
        );

        // Команды UI приходят через фасад GameManager.send() в EventBus.
        // EconomySystem — единственный подписчик, который делегирует их
        // своим менеджерам; UI не вызывает логику напрямую. После обработки
        // команды испускаем "economy:changed", чтобы bridge обновил store
        // без ожидания следующего тика (docs/architecture.md).
        const withSync = (handler: (payload?: unknown) => void) =>
            (payload?: unknown): void => {
                handler(payload);
                this.eventBus.emit("economy:changed");
            };
        this.commandSubscribeOffs = [
            eventBus.on("building:build", withSync(this.handleBuildingBuild)),
            eventBus.on("building:destroy", withSync(this.handleBuildingDestroy)),
            eventBus.on("building:power", withSync(this.handleBuildingPower)),
            eventBus.on("building:priority", withSync(this.handleBuildingPriority)),
            eventBus.on("building:maintenance", withSync(this.handleBuildingMaintenance)),
            eventBus.on("building:upgrade", withSync(this.handleBuildingUpgrade)),
            eventBus.on("construction:cancel", withSync(this.handleConstructionCancel)),
            eventBus.on("construction:priority", withSync(this.handleConstructionPriority)),
            eventBus.on("population:foodPolicy", withSync(this.handlePopulationFoodPolicy))
        ];
    }

    private handleTick = () => {
        this.runTurn();
    }

    /**
     * Один ход. Порядок фаз фиксирован дизайном (docs/game-design_v1.md, 4.2):
     * 1. потребление населения;
     * 2. производство и потребление зданий;
     * 3. строительство;
     * 4. износ и ремонт;
     * 5. исследования и прочее;
     * 6. конец хода.
     *
     * BuildingManager выполняет фазы 2–4, ResourceManager — конец хода.
     */
    private runTurn(): void {
        const housingCapacity = this.buildingManager.getTotalHousingCapacity();
        const workerDemand = this.buildingManager.getTotalWorkerDemand();

        this.populationSystem.tick(housingCapacity, workerDemand);
        this.buildingManager.tick(this.populationSystem.getAvailableWorkers());
        this.resourcesManager.tick();
    }

    // ─── Команды UI ──────────────────────────────────────────────────────────

    private handleBuildingBuild = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        const buildingId = this.readString(data.buildingId);
        const count = this.readNumber(data.count);
        if (!buildingId || count === null || count <= 0) return;
        this.buildingManager.build(buildingId, new Decimal(count));
    };

    private handleBuildingDestroy = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        const buildingId = this.readString(data.buildingId);
        const count = this.readNumber(data.count);
        if (!buildingId || count === null || count <= 0) return;
        this.buildingManager.destroyBuilding(buildingId, new Decimal(count));
    };

    private handleBuildingPower = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        const buildingId = this.readString(data.buildingId);
        const power = this.readNumber(data.power);
        if (!buildingId || power === null) return;
        this.buildingManager.setPower(buildingId, new Decimal(power));
    };

    private handleBuildingPriority = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        const buildingId = this.readString(data.buildingId);
        const priority = this.readNumber(data.priority);
        if (!buildingId || priority === null) return;
        this.buildingManager.setPriority(buildingId, new Decimal(priority));
    };

    private handleBuildingMaintenance = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        const buildingId = this.readString(data.buildingId);
        if (!buildingId || typeof data.enabled !== "boolean") return;
        this.buildingManager.setMaintenanceEnabled(buildingId, data.enabled);
    };

    private handleBuildingUpgrade = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        const buildingId = this.readString(data.buildingId);
        if (!buildingId) return;
        this.buildingManager.upgrade(buildingId);
    };

    private handleConstructionCancel = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        const buildingId = this.readString(data.buildingId);
        if (!buildingId) return;
        this.buildingManager.cancelBuild(buildingId);
    };

    private handleConstructionPriority = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        const buildingId = this.readString(data.buildingId);
        const priority = this.readNumber(data.priority);
        if (!buildingId || priority === null) return;
        this.buildingManager.setConstructionPriority(
            buildingId,
            new Decimal(priority)
        );
    };

    private handlePopulationFoodPolicy = (payload?: unknown): void => {
        const data = this.readPayload(payload);
        if (!this.isFoodPolicy(data.policy)) return;
        this.populationSystem.setFoodPolicy(data.policy);
    };

    private readPayload(payload: unknown): Record<string, unknown> {
        return payload !== null && typeof payload === "object"
            ? (payload as Record<string, unknown>)
            : {};
    }

    private readString(value: unknown): string | null {
        return typeof value === "string" && value.length > 0 ? value : null;
    }

    private readNumber(value: unknown): number | null {
        if (typeof value === "number" && Number.isFinite(value)) {
            return value;
        }
        if (typeof value === "string" && value.trim() !== "") {
            const parsed = Number(value);
            return Number.isFinite(parsed) ? parsed : null;
        }
        return null;
    }

    private isFoodPolicy(value: unknown): value is FoodPolicy {
        return value === "economy" || value === "normal" || value === "abundant";
    }

    public serialize(): EconomySnapshot {
        const resourcesData = this.resourcesManager.serializeForStore();
        const buildingsData = this.buildingManager.serializeForStore().buildingsManager;
        const population = this.populationSystem.serializeForStore().population;
        const warnings = this.collectWarnings(population);

        return {
            resources: resourcesData.resourcesManager.resources,
            balanceHistory: resourcesData.resourcesManager.balanceHistory,
            balanceHistoryLength: Number(resourcesData.resourcesManager.balanceHistoryLength),
            resourceBreakdown: this.serializeResourceBreakdown(),
            buildings: buildingsData.buildings,
            constructionProjects: buildingsData.constructionProjects,
            population,
            warnings
        };
    }

    /** Разбивка баланса по зданиям в формате снимка (docs/ui.md §6.1.1). */
    private serializeResourceBreakdown(): Record<
        string,
        BuildingResourceBreakdown[]
    > {
        const breakdown = this.buildingManager.getResourceBreakdown();
        const result: Record<string, BuildingResourceBreakdown[]> = {};
        for (const [resourceId, entries] of Object.entries(breakdown)) {
            result[resourceId] = entries.map((entry) => ({
                buildingId: entry.buildingId,
                name: entry.name,
                produces: entry.produces.toFixed(2),
                consumes: entry.consumes.toFixed(2),
                maintenanceCost: entry.maintenanceCost.toFixed(2)
            }));
        }
        return result;
    }

    public serializeForSave(): Record<string, any>{
        return{
            economy:{
            "resourcesManager": this.resourcesManager.serializeForSave(),
            ...this.buildingManager.serializeForSave(),
            population: this.populationSystem.serializeForSave().population
            }
        }
    }
    public deserializeForSave(data: Record<string, any>): void{
        const economyData = data.economy;
        if (!economyData) return;

        if (economyData.resourcesManager) {
        this.resourcesManager.deserializeForSave(economyData.resourcesManager);
        }

        if (economyData.buildingsManager) {
            this.buildingManager.deserializeForSave({
                buildingsManager: economyData.buildingsManager
            });
        }

        // Население загружается после зданий: провайдеры жилья и спроса на
        // рабочих должны видеть восстановленные здания.
        if (economyData.population) {
            this.populationSystem.deserializeForSave({
                population: economyData.population
            });
        }
    }

    /** Отписки от команд: вызывается при явном уничтожении системы. */
    public dispose(): void {
        this.tickSubscribeOff();
        for (const off of this.commandSubscribeOffs) {
            off();
        }
        this.commandSubscribeOffs = [];
    }

    /** Агрегирует предупреждения населения для верхней панели без дублей. */
    private collectWarnings(
        population: Record<string, { warnings: PopulationWarning[] }>
    ): PopulationWarning[] {
        const warnings = new Set<PopulationWarning>();
        for (const snapshot of Object.values(population)) {
            for (const warning of snapshot.warnings) {
                warnings.add(warning);
            }
        }
        return Array.from(warnings);
    }
}
