'use client';

import { getGameManager } from "@/logic/GameManager";
import { useGameStore } from "@/store/gameStore";

/** Лимит отображения очереди; сама очередь в логике не ограничена. */
const MAX_VISIBLE_PROJECTS = 8;
/** Приоритет проекта: 1 — самый высокий, 0 — самый низкий (§7.1). */
const PRIORITY_OPTIONS = Array.from({ length: 31 }, (_, index) => index);

/**
 * Очередь строительства: проекты, прогресс, требуемый BuildPower,
 * приоритет и отмена. Показывает не более 8 проектов.
 */
export function ConstructionQueue() {
    const projects = useGameStore(
        (state) => state.economy.constructionProjects ?? []
    );
    const buildings = useGameStore((state) => state.economy.buildings ?? {});
    const visibleProjects = projects.slice(0, MAX_VISIBLE_PROJECTS);

    return (
        <section className="flex min-h-[20vh] max-h-[25vh] flex-col gap-2">
            <h2 className="text-lg font-bold">Очередь строительства</h2>
            {visibleProjects.length === 0 ? (
                <p className="text-muted">Очередь пуста</p>
            ) : (
                <ul className="flex flex-1 flex-col gap-2 overflow-y-auto">
                    {visibleProjects.map((project) => {
                        const buildingId = project.buildingId;
                        const name =
                            typeof buildings[buildingId]?.name === "string"
                                ? (buildings[buildingId].name as string)
                                : buildingId;

                        return (
                            <li
                                key={buildingId}
                                className="flex flex-wrap items-center gap-3 rounded border border-border p-2"
                            >
                                <span className="font-medium">{name}</span>
                                <span>{project.count} шт.</span>
                                <span>
                                    Прогресс: {project.progress} /{" "}
                                    {project.requiredPower}
                                </span>
                                <label className="flex items-center gap-1">
                                    <span>Приоритет</span>
                                    <select
                                        aria-label="Приоритет проекта"
                                        value={project.priority}
                                        className="w-16 rounded border border-border bg-background px-1"
                                        onChange={(event) =>
                                            getGameManager().send(
                                                "construction:priority",
                                                {
                                                    buildingId,
                                                    priority: Number(
                                                        event.target.value
                                                    )
                                                }
                                            )
                                        }
                                    >
                                        {PRIORITY_OPTIONS.map((option) => (
                                            <option key={option} value={option}>
                                                {option}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <span>
                                    Осталось ходов:{" "}
                                    {project.expectedTurns ?? "—"}
                                </span>
                                <button
                                    type="button"
                                    className="ml-auto rounded border border-danger px-2 py-1"
                                    onClick={() =>
                                        getGameManager().send(
                                            "construction:cancel",
                                            { buildingId }
                                        )
                                    }
                                >
                                    Отменить
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}
