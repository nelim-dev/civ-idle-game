// @vitest-environment jsdom

import type { ComponentType } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { getGameLoop } from "@/logic/GameLoop";
import { useGameStore } from "@/store/gameStore";
import { resetGameStore } from "@/test/helpers/resetGameStore";
import { seedEconomy } from "@/test/helpers/seedEconomy";

type TopBarComponent = ComponentType<Record<string, never>>;

async function loadTopBar(): Promise<TopBarComponent> {
    const module = await vi.importActual<{ TopBar: TopBarComponent }>(
        "./TopBar"
    );
    return module.TopBar;
}

describe("TopBar", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("показывает номер хода и активную скорость", async () => {
        const TopBar = await loadTopBar();
        useGameStore.setState({ gameStep: 12, gameSpeed: 2 });

        render(<TopBar />);

        expect(screen.getByText(/Ход:\s*12/)).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "x2" })).toHaveAttribute(
            "aria-pressed",
            "true"
        );
    });

    it("кнопки скорости отправляют команду в GameLoop", async () => {
        const TopBar = await loadTopBar();
        const setSpeed = vi
            .spyOn(getGameLoop(), "setSpeed")
            .mockImplementation(() => undefined);

        render(<TopBar />);

        fireEvent.click(screen.getByRole("button", { name: "Пауза" }));
        expect(setSpeed).toHaveBeenLastCalledWith(0);

        fireEvent.click(screen.getByRole("button", { name: "x5" }));
        expect(setSpeed).toHaveBeenLastCalledWith(5);
    });

    it("показывает предупреждения по-русски", async () => {
        const TopBar = await loadTopBar();
        seedEconomy({ warnings: ["hunger", "civilWar"] });

        render(<TopBar />);

        expect(screen.getByText("Голод")).toBeInTheDocument();
        expect(screen.getByText("Гражданская война")).toBeInTheDocument();
    });

    it("открывает и закрывает панель меню", async () => {
        const TopBar = await loadTopBar();

        render(<TopBar />);

        fireEvent.click(screen.getByRole("button", { name: "Меню" }));
        expect(
            screen.getByRole("button", { name: "Продолжить" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Сохранить игру" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Загрузить игру" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Настройки" })
        ).toBeInTheDocument();
        expect(
            screen.getByRole("button", { name: "Справка об игре" })
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Продолжить" }));

        expect(
            screen.queryByRole("button", { name: "Продолжить" })
        ).not.toBeInTheDocument();
    });

    it("показывает заглушку журнала событий", async () => {
        const TopBar = await loadTopBar();

        render(<TopBar />);

        expect(screen.getByText("Событий пока нет")).toBeInTheDocument();
    });
});
