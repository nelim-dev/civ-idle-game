// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import Home from "./page";
import { resetGameStore } from "@/test/helpers/resetGameStore";

vi.mock("@/integration/storeBridge", () => ({
    initStoreBridge: vi.fn()
}));

vi.mock("@/logic/GameLoop", () => ({
    getGameLoop: () => ({ start: vi.fn() })
}));

/**
 * Пробел §5 docs/ui.md: левая навигация и переключение вкладок.
 * Composition root замокан, чтобы тест не запускал цикл и bridge.
 */
describe("Home: навигация по вкладкам", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("открывает ресурсы по умолчанию и переключает вкладки", () => {
        render(<Home />);

        const resources = screen.getByRole("button", { name: "Ресурсы" });
        expect(resources).toHaveAttribute("aria-pressed", "true");
        expect(
            screen.getByRole("heading", { name: "Ресурсы" })
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Здания" }));

        expect(resources).toHaveAttribute("aria-pressed", "false");
        expect(
            screen.getByRole("heading", { name: "Здания" })
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Население" }));

        expect(
            screen.getByRole("heading", { name: "Население" })
        ).toBeInTheDocument();
    });
});
