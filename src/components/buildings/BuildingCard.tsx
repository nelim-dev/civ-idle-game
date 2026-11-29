'use client';

import { useState } from "react";
import { getGameManager } from "@/logic/GameManager";
import { useGameStore } from "@/store/gameStore";

interface BuildingCardProps {
    buildingId: string;
}

function readString(value: unknown, fallback = ""): string {
    if (typeof value === "string") return value;
    if (typeof value === "number") return String(value);
    return fallback;
}

function readNumber(value: unknown, fallback = 0): number {
    const parsed = typeof value === "number" ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}

function readRecord(value: unknown): Record<string, unknown> {
    return value !== null && typeof value === "object"
        ? (value as Record<string, unknown>)
        : {};
}

function formatRates(rates: Record<string, unknown>): string {
    const parts = Object.entries(rates).map(
        ([resourceId, amount]) => `${resourceId} ${readString(amount)}`
    );
    return parts.length > 0 ? parts.join(", ") : "—";
}

/**
 * Карточка группы зданий: сверху состояние и предпросмотр производства,
 * снизу управление. Все значения берутся из снимка store, команды уходят
 * через фасад GameManager.
 */
export function BuildingCard({ buildingId }: BuildingCardProps) {
    const building = useGameStore(
        (state) => state.economy.buildings?.[buildingId]
    );
    const resources = useGameStore((state) => state.economy.resources);
    const [count, setCount] = useState(1);

    if (!building) return null;

    const send = (command: string, payload: unknown) => {
        getGameManager().send(command, payload);
    };

    const name = readString(building.name, buildingId);
    const icon = readString(building.icon) || "?";
    const category = readString(building.category, "—");
    const owned = readString(building.owned, "0");
    const level = readString(building.level, "0");
    const efficiency = readString(building.efficiency, "0");
    const decayLevel = readString(building.decayLevel, "0");
    const hp = readString(building.hp, "0");
    const maxHp = readString(building.maxHp, "0");
    const power = readString(building.power, "0");
    const priority = readString(building.priority, "0");
    const maintenanceEnabled = building.maintenanceEnabled !== false;

    // Логика готовит effectivePower в снимке. Резервный расчёт нужен только
    // для старых снимков без поля.
    const effectivePower =
        readString(building.effectivePower) ||
        (readNumber(power) * readNumber(efficiency)).toFixed(2);
    const powerOptions = Array.from({ length: 21 }, (_, index) => index * 5);

    // Базовые ставки одного здания — для подсказки; суммарные потоки группы
    // приходят из снимка логики (docs/ui.md §6.2.2).
    const produces = readRecord(building.produces);
    const consumes = readRecord(building.consumes);
    const currentProduces = readRecord(building.currentProduces);
    const currentConsumes = readRecord(building.currentConsumes);
    const totalStorageBonus = readRecord(building.totalStorageBonus);
    const totalHousingCapacity = readString(building.totalHousingCapacity, "0");
    const cost = readRecord(building.cost);

    // Улучшение: кнопка видна всегда, доступность считает логика (§6.6).
    const canUpgrade =
        typeof building.canUpgrade === "boolean" ? building.canUpgrade : false;
    const upgradeReason = readString(building.upgradeReason, "");
    const upgradeCost = readRecord(building.upgradeCost);
    const upgradeReasonText: Record<string, string> = {
        research: "Требуется исследование улучшений",
        maxLevel: "Достигнут максимальный уровень",
        materials: "Недостаточно материалов",
        owned: "Нет построенных зданий"
    };
    const upgradeCostText = Object.entries(upgradeCost)
        .filter(([resourceId]) => resourceId !== "BuildPower")
        .map(([resourceId, amount]) => `${resourceId} ${readString(amount)}`)
        .join(", ");
    const upgradeTooltip =
        upgradeReasonText[upgradeReason] ??
        (upgradeCostText ? `Стоимость: ${upgradeCostText}` : "Улучшение недоступно");

    // BuildPower — поток, а не складской запас: в стоимость материалов
    // для подсказки он не входит.
    const costEntries = Object.entries(cost)
        .filter(([resourceId]) => resourceId !== "BuildPower")
        .map(([resourceId, amount]) => ({
            resourceId,
            perUnit: readNumber(amount),
            available: readNumber(resources[resourceId]?.count, 0)
        }));
    const requiredBuildPower = readString(
        building.requiredBuildPower,
        readString(cost.BuildPower, "0")
    );

    // Доступность постройки вычисляет логика и передаёт в снимке.
    // Для старых снимков без поля кнопка остаётся доступной.
    const canBuild =
        typeof building.canBuild === "boolean" ? building.canBuild : true;

    const tooltipLines = costEntries.map(
        (entry) =>
            `Материал: ${entry.resourceId} ${
                entry.perUnit * count
            } / ${entry.available}`
    );
    if (readNumber(requiredBuildPower) > 0) {
        tooltipLines.push(`BuildPower: требуется ${requiredBuildPower}`);
    }
    const costTooltip =
        tooltipLines.length === 0
            ? "Материалы не требуются"
            : tooltipLines.join("\n");

    return (
        <article className="flex flex-col gap-2 rounded border border-border bg-panel p-3">
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                    <span
                        aria-hidden="true"
                        className="flex h-10 w-10 items-center justify-center rounded border border-border text-lg"
                    >
                        {icon}
                    </span>
                    <h3 className="font-bold">{name}</h3>
                </div>
                <div>Категория: {category}</div>
                <div>В наличии: {owned}</div>
                <div>Уровень: {level}</div>
                <div>Эффективность: {efficiency}</div>
                <div>Эффективная мощность: {effectivePower}</div>
                <div>Износ: {decayLevel}</div>
                <div>
                    HP: {hp} / {maxHp}
                </div>
                <div title={formatRates(produces)}>
                    Производит: {formatRates(currentProduces)}
                </div>
                <div title={formatRates(consumes)}>
                    Потребляет: {formatRates(currentConsumes)}
                </div>
                <div>Склады: {formatRates(totalStorageBonus)}</div>
                <div>Жильё: {totalHousingCapacity}</div>
            </div>

            <div className="flex flex-col gap-2 border-t border-border pt-2">
                <label className="flex items-center gap-2">
                    <span>Мощность</span>
                    <select
                        aria-label="Мощность"
                        value={power}
                        className="w-20 rounded border border-border bg-background px-1"
                        onChange={(event) =>
                            send("building:power", {
                                buildingId,
                                power: Number(event.target.value)
                            })
                        }
                    >
                        {powerOptions.map((option) => (
                            <option key={option} value={option}>
                                {option}%
                            </option>
                        ))}
                    </select>
                </label>

                <label className="flex items-center gap-2">
                    <span>Приоритет</span>
                    <input
                        aria-label="Приоритет"
                        type="number"
                        min={0}
                        max={30}
                        step={1}
                        defaultValue={priority}
                        className="w-20 rounded border border-border bg-background px-1"
                        onChange={(event) =>
                            send("building:priority", {
                                buildingId,
                                priority: Number(event.target.value)
                            })
                        }
                    />
                </label>

                <label className="flex items-center gap-2">
                    <input
                        aria-label="Поддержание"
                        type="checkbox"
                        checked={maintenanceEnabled}
                        onChange={() =>
                            send("building:maintenance", {
                                buildingId,
                                enabled: !maintenanceEnabled
                            })
                        }
                    />
                    <span>Поддержание</span>
                </label>

                <label className="flex items-center gap-2">
                    <span>Количество</span>
                    <input
                        aria-label="Количество"
                        type="number"
                        min={1}
                        step={1}
                        value={count}
                        className="w-20 rounded border border-border bg-background px-1"
                        onChange={(event) =>
                            setCount(
                                Math.max(1, Math.trunc(Number(event.target.value)) || 1)
                            )
                        }
                    />
                </label>

                <div className="flex gap-2">
                    <button
                        type="button"
                        disabled={!canBuild}
                        title={costTooltip}
                        className="rounded border border-success px-2 py-1 disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() =>
                            send("building:build", { buildingId, count })
                        }
                    >
                        Построить
                    </button>
                    <button
                        type="button"
                        disabled={readNumber(owned) < count}
                        className="rounded border border-danger px-2 py-1 disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() =>
                            send("building:destroy", { buildingId, count })
                        }
                    >
                        Снести
                    </button>
                    <button
                        type="button"
                        disabled={!canUpgrade}
                        title={upgradeTooltip}
                        className="rounded border border-border px-2 py-1 disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() => send("building:upgrade", { buildingId })}
                    >
                        Улучшить
                    </button>
                </div>
            </div>
        </article>
    );
}
