'use client';

import { getGameManager } from "@/logic/GameManager";
import { useGameStore } from "@/store/gameStore";
import { warningLabel } from "@/components/warnings";
import type { FoodPolicy, PopulationSnapshot } from "@/shared/types/Economy";

/** Покрытия и ставки показываем с двумя знаками после запятой. */
function format2(value: string): string {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed.toFixed(2) : value;
}

/** Покрытие приходит из логики долей 0..1; UI только переводит в проценты. */
function coveragePercent(value: string): number {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return 0;
    return Math.max(0, Math.min(100, Math.round(parsed * 100)));
}

function CoverageBar({ label, value }: { label: string; value: string }) {
    const percent = coveragePercent(value);

    return (
        <div className="flex flex-col gap-1">
            <span className="text-sm text-muted">{label}</span>
            <div
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="h-2 w-full overflow-hidden rounded bg-border"
            >
                <div
                    className="h-full bg-success"
                    style={{ width: `${percent}%` }}
                />
            </div>
        </div>
    );
}

function PopulationCard({ population }: { population: PopulationSnapshot }) {
    const sendFoodPolicy = (policy: FoodPolicy) => {
        getGameManager().send("population:foodPolicy", { policy });
    };

    return (
        <article className="flex flex-col gap-2 rounded border border-border bg-panel p-4">
            <div>
                <h2 className="text-lg font-bold">{population.name}</h2>
                {population.description && (
                    <p className="text-sm text-muted">
                        {population.description}
                    </p>
                )}
            </div>

            <div className="grid grid-cols-1 gap-1 md:grid-cols-2">
                <div>Численность: {population.count}</div>
                <div>
                    Жильё: {population.housingRequired} /{" "}
                    {population.housingCapacity}
                </div>
                <div>
                    Удовлетворённость: {format2(population.satisfaction)}
                </div>
                <div>Еда: {format2(population.foodCoverage)}</div>
                <div>Вода: {format2(population.waterCoverage)}</div>
                <div>
                    Покрытие жилья: {format2(population.housingCoverage)}
                </div>
                <div>Рост: {format2(population.currentGrowth)}</div>
                <div>Смертность: {format2(population.currentMortality)}</div>
                <div>Бунт: {format2(population.currentRebellion)}</div>
                <div>
                    Рабочие: {population.employedWorkers} занято /{" "}
                    {population.unemployedWorkers} свободно
                </div>
                <div>
                    Доступные рабочие: {format2(population.availableWorkers)}
                </div>
                <div>
                    Кулдаун гражданской войны: {population.civilWarCooldown}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                <CoverageBar
                    label="Покрытие еды"
                    value={population.foodCoverage}
                />
                <CoverageBar
                    label="Покрытие воды"
                    value={population.waterCoverage}
                />
                <CoverageBar
                    label="Покрытие жилья"
                    value={population.housingCoverage}
                />
            </div>

            {population.warnings.length > 0 && (
                <div className="flex flex-wrap gap-2 text-danger">
                    {population.warnings.map((warning) => (
                        <span key={warning}>{warningLabel(warning)}</span>
                    ))}
                </div>
            )}

            <label className="flex items-center gap-2">
                <span>Политика питания</span>
                <select
                    aria-label="Политика питания"
                    value={population.foodPolicy}
                    className="rounded border border-border bg-background px-2 py-1"
                    onChange={(event) =>
                        sendFoodPolicy(event.target.value as FoodPolicy)
                    }
                >
                    <option value="economy">50%</option>
                    <option value="normal">100%</option>
                    <option value="abundant">150%</option>
                </select>
            </label>
        </article>
    );
}

/** Вкладка «Население»: широкие карточки по каждому типу населения. */
export function PopulationTab() {
    const population = useGameStore(
        (state) => state.economy.population ?? {}
    );
    const types = Object.values(population);

    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-xl font-bold">Население</h1>
            {types.map((type) => (
                <PopulationCard key={type.id} population={type} />
            ))}
        </div>
    );
}
