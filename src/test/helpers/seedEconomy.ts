import type { EconomySnapshot } from "@/shared/types/Economy";
import { useGameStore } from "@/store/gameStore";
import { makeEconomySnapshot } from "@/test/fixtures/economySnapshot";

/**
 * Тестовый шов: наполняет store фикстурой снимка.
 * В продакшене setState вызывается только в storeBridge.
 */
export function seedEconomy(
    overrides: Partial<EconomySnapshot> = {}
): EconomySnapshot {
    const economy = makeEconomySnapshot(overrides);
    useGameStore.setState({ economy });
    return economy;
}
