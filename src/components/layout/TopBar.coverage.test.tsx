// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { TopBar } from "./TopBar";
import { resetGameStore } from "@/test/helpers/resetGameStore";

/**
 * Пробелы §4.1 и §7 docs/ui.md: кликабельный журнал-заглушка и подпанели
 * настроек и справки с кнопкой возврата в меню.
 * Панели сохранения/загрузки относятся к этапу 5 и здесь не проверяются.
 */
describe("TopBar: журнал и подпанели", () => {
    beforeEach(() => {
        resetGameStore();
    });

    it("открывает журнал событий по клику и закрывает его", () => {
        render(<TopBar />);

        fireEvent.click(screen.getByRole("button", { name: /Журнал событий/ }));

        expect(
            screen.getByRole("dialog", { name: "Журнал событий" })
        ).toBeInTheDocument();
        expect(screen.getByText("Событий пока нет")).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Закрыть" }));

        expect(
            screen.queryByRole("dialog", { name: "Журнал событий" })
        ).not.toBeInTheDocument();
    });

    it("открывает настройки и возвращает в меню", () => {
        render(<TopBar />);

        fireEvent.click(screen.getByRole("button", { name: "Меню" }));
        fireEvent.click(screen.getByRole("button", { name: "Настройки" }));

        expect(
            screen.getByRole("heading", { name: "Настройки" })
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Назад" }));

        expect(
            screen.getByRole("button", { name: "Продолжить" })
        ).toBeInTheDocument();
    });

    it("открывает справку и возвращает в меню", () => {
        render(<TopBar />);

        fireEvent.click(screen.getByRole("button", { name: "Меню" }));
        fireEvent.click(screen.getByRole("button", { name: "Справка об игре" }));

        expect(
            screen.getByRole("heading", { name: "Справка об игре" })
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole("button", { name: "Назад" }));

        expect(
            screen.getByRole("button", { name: "Продолжить" })
        ).toBeInTheDocument();
    });
});
