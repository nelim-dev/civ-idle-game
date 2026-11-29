import { useGameStore } from "@/store/gameStore";
import { makeEconomySnapshot } from "@/test/fixtures/economySnapshot";

/** Сбрасывает Zustand-store между компонентными тестами. */
export function resetGameStore(): void {
    useGameStore.setState({
        gameStep: 0,
        gameSpeed: 1,
        economy: makeEconomySnapshot()
    });
}
