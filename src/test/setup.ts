import * as matchers from "@testing-library/jest-dom/matchers";
import { resetGameSingletons } from "./helpers/resetGameSingletons";

// Ручная регистрация матчеров: точка входа /vitest не сработала
// в этой конфигурации Vitest 4.
expect.extend(matchers as unknown as Parameters<typeof expect.extend>[0]);

afterEach(() => {
    vi.useRealTimers();
    resetGameSingletons();
    if (typeof localStorage !== "undefined") {
        localStorage.clear();
    }
});
