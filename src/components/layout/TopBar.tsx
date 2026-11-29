'use client';

import { useState } from "react";
import { getGameLoop } from "@/logic/GameLoop";
import { getGameManager } from "@/logic/GameManager";
import { useGameStore } from "@/store/gameStore";
import { WARNING_LABELS, warningLabel } from "@/components/warnings";
import type { PopulationWarning } from "@/shared/types/Economy";

const SPEED_OPTIONS = [1, 2, 5] as const;

type MenuView = "main" | "settings" | "eventSettings" | "help";

function createDefaultNotifications(): Record<PopulationWarning, boolean> {
    return Object.fromEntries(
        (Object.keys(WARNING_LABELS) as PopulationWarning[]).map((key) => [
            key,
            true
        ])
    ) as Record<PopulationWarning, boolean>;
}

/**
 * Верхняя панель: логотип, журнал событий, номер хода, скорость,
 * предупреждения и меню. Команды уходят через фасад GameManager/GameLoop,
 * store только читается.
 */
export function TopBar() {
    const gameStep = useGameStore((state) => state.gameStep);
    const gameSpeed = useGameStore((state) => state.gameSpeed);
    const warnings = useGameStore((state) => state.economy.warnings ?? []);
    const [journalOpen, setJournalOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [menuView, setMenuView] = useState<MenuView>("main");
    const [notifications, setNotifications] = useState(createDefaultNotifications);
    const [savedNotifications, setSavedNotifications] = useState(
        createDefaultNotifications
    );

    const send = (command: string, payload?: unknown) => {
        getGameManager().send(command, payload);
    };

    const openMenu = () => {
        setMenuView("main");
        setMenuOpen(true);
    };

    const closeMenu = () => {
        setMenuOpen(false);
        setMenuView("main");
    };

    return (
        <header className="relative flex max-h-[10vh] flex-wrap items-center gap-3 overflow-visible border-b border-border bg-panel px-3 py-2 text-sm">
            <span className="font-bold text-accent">🏛️ Цивилизация</span>

            <button
                type="button"
                aria-label="Журнал событий"
                className="rounded border border-border px-2 py-1 text-muted hover:border-foreground"
                onClick={() => setJournalOpen(true)}
            >
                {journalOpen ? "Журнал событий" : "Событий пока нет"}
            </button>

            <span className="font-medium">Ход: {gameStep}</span>

            <div className="flex items-center gap-1" aria-label="Скорость игры">
                <button
                    type="button"
                    className="rounded border border-border px-2 py-1 hover:border-foreground"
                    onClick={() => getGameLoop().setSpeed(0)}
                >
                    Пауза
                </button>
                {SPEED_OPTIONS.map((speed) => (
                    <button
                        key={speed}
                        type="button"
                        aria-pressed={gameSpeed === speed}
                        className={`rounded border px-2 py-1 ${
                            gameSpeed === speed
                                ? "border-success bg-success text-background"
                                : "border-border hover:border-foreground"
                        }`}
                        onClick={() => getGameLoop().setSpeed(speed)}
                    >
                        {`x${speed}`}
                    </button>
                ))}
                <button
                    type="button"
                    className="rounded border border-border px-2 py-1 hover:border-foreground"
                    onClick={() => getGameLoop().startFastForward(100, 100)}
                >
                    100 шагов
                </button>
            </div>

            {warnings.length > 0 && (
                <div className="flex flex-wrap gap-2 text-danger">
                    {warnings.map((warning) => (
                        <span key={warning}>{warningLabel(warning)}</span>
                    ))}
                </div>
            )}

            <button
                type="button"
                className="ml-auto rounded border border-border px-2 py-1 hover:border-foreground"
                onClick={menuOpen ? closeMenu : openMenu}
            >
                Меню
            </button>

            {journalOpen && (
                <div
                    role="dialog"
                    aria-label="Журнал событий"
                    className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4"
                >
                    <div className="flex max-h-[80vh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded border border-border bg-panel p-4">
                        <h2 className="text-lg font-bold">Журнал событий</h2>
                        <p className="text-muted">Событий пока нет</p>
                        <button
                            type="button"
                            className="self-end rounded border border-border px-2 py-1"
                            onClick={() => setJournalOpen(false)}
                        >
                            Закрыть
                        </button>
                    </div>
                </div>
            )}

            {menuOpen && (
                <div
                    role="dialog"
                    aria-label="Меню"
                    className="absolute right-3 top-full z-20 flex w-64 flex-col gap-2 rounded border border-border bg-panel p-3 shadow-lg"
                >
                    {menuView === "main" && (
                        <>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={closeMenu}
                            >
                                Продолжить
                            </button>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => send("saveGame")}
                            >
                                Сохранить игру
                            </button>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => send("loadGame")}
                            >
                                Загрузить игру
                            </button>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => setMenuView("settings")}
                            >
                                Настройки
                            </button>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => setMenuView("help")}
                            >
                                Справка об игре
                            </button>
                        </>
                    )}

                    {menuView === "settings" && (
                        <>
                            <h2 className="text-lg font-bold">Настройки</h2>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => setMenuView("eventSettings")}
                            >
                                Настройки событий
                            </button>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => {
                                    setSavedNotifications(notifications);
                                    setMenuView("main");
                                }}
                            >
                                Сохранить изменения
                            </button>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => {
                                    setNotifications(savedNotifications);
                                    setMenuView("main");
                                }}
                            >
                                Отмена
                            </button>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => setMenuView("main")}
                            >
                                Назад
                            </button>
                        </>
                    )}

                    {menuView === "eventSettings" && (
                        <>
                            <h2 className="text-lg font-bold">
                                Настройки событий
                            </h2>
                            <p className="text-sm text-muted">
                                Система событий появится позже; пока список
                                предупреждений.
                            </p>
                            <div className="flex flex-col gap-1">
                                {(
                                    Object.keys(
                                        WARNING_LABELS
                                    ) as PopulationWarning[]
                                ).map((warning) => (
                                    <label
                                        key={warning}
                                        className="flex items-center gap-2"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={notifications[warning]}
                                            onChange={(event) =>
                                                setNotifications((current) => ({
                                                    ...current,
                                                    [warning]:
                                                        event.target.checked
                                                }))
                                            }
                                        />
                                        <span>{WARNING_LABELS[warning]}</span>
                                    </label>
                                ))}
                            </div>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => setMenuView("settings")}
                            >
                                Назад
                            </button>
                        </>
                    )}

                    {menuView === "help" && (
                        <>
                            <h2 className="text-lg font-bold">
                                Справка об игре
                            </h2>
                            <p className="text-sm text-muted">
                                Содержание справки уточняется.
                            </p>
                            <button
                                type="button"
                                className="rounded border border-border px-2 py-1 text-left hover:border-foreground"
                                onClick={() => setMenuView("main")}
                            >
                                Назад
                            </button>
                        </>
                    )}
                </div>
            )}
        </header>
    );
}
