import { useGameStore } from "@/store/gameStore";
import type { ResourceData } from "@/shared/types/Resource";

interface ResourceItemProps {
    resource: ResourceData;
}

/** Классы строки таблицы: одна сетка для заголовка, групп и ресурсов. */
export const RESOURCE_ROW_CLASS =
    "grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 border-b border-border px-2 py-1 text-sm";

function toNumber(value: string | undefined): number {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
}

function formatBalance(income: string | undefined, expense: string | undefined): {
    value: number;
    text: string;
} {
    const value = toNumber(income) - toNumber(expense);
    const sign = value > 0 ? "+" : "";
    return { value, text: `${sign}${value.toFixed(2)}` };
}

/**
 * Прогноз — тоже подготовленная логикой величина в будущем; здесь она
 * вычисляется из уже переданных снимком count и баланса для отображения.
 */
function formatForecast(count: string, balance: number): string {
    if (balance >= 0) {
        return "—";
    }
    const countValue = toNumber(count);
    if (countValue <= 0) {
        return "0 ходов";
    }
    return `${Math.floor(countValue / Math.abs(balance))} ходов`;
}

export function ResourceItem({ resource }: ResourceItemProps) {
    const balanceHistory = useGameStore(
        (state) => state.economy.balanceHistory[resource.id]
    );
    const lastEntry = balanceHistory?.[balanceHistory.length - 1];

    // В реальном снимке balance и forecast уже подготовлены логикой.
    // Резервный расчёт нужен только для старых снимков без этих полей.
    const fallbackBalance = formatBalance(
        lastEntry?.income,
        lastEntry?.expense
    );
    const balance = lastEntry?.balance
        ? { value: toNumber(lastEntry.balance), text: lastEntry.balance }
        : fallbackBalance;
    const forecast =
        lastEntry?.forecast ?? formatForecast(resource.count, balance.value);
    const balanceTooltip = lastEntry
        ? `Доход: ${lastEntry.income} | Расход: ${lastEntry.expense}`
        : "Нет данных";
    const icon = resource.icon || "?";

    return (
        <div role="row" className={RESOURCE_ROW_CLASS}>
            <div role="cell" className="flex items-center gap-2">
                <span aria-hidden="true">{icon}</span>
                <span className="font-medium" title={resource.description}>
                    {resource.name}
                </span>
            </div>
            <div role="cell">
                {resource.count} / {resource.storage}
            </div>
            <div role="cell">{resource.storage}</div>
            <div
                role="cell"
                title={balanceTooltip}
                className={
                    balance.value < 0
                        ? "text-danger"
                        : balance.value > 0
                          ? "text-success"
                          : "text-muted"
                }
            >
                {balance.text}
            </div>
            <div role="cell" className="text-muted">
                {forecast}
            </div>
        </div>
    );
}
