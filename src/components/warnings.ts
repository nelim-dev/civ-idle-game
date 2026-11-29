import type { PopulationWarning } from "@/shared/types/Economy";

/**
 * Русские подписи предупреждений для UI.
 * Единый источник, чтобы верхняя панель и панель населения
 * не расходились в формулировках.
 */
export const WARNING_LABELS: Record<PopulationWarning, string> = {
    hunger: "Голод",
    waterShortage: "Нехватка воды",
    rebellion: "Бунт",
    strike: "Забастовка",
    civilWar: "Гражданская война"
};

export function warningLabel(warning: string): string {
    return WARNING_LABELS[warning as PopulationWarning] ?? warning;
}
