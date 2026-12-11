import { Logger } from "@nestjs/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExclusiveSync } from "./exclusive-sync.js";

describe("ExclusiveSync", () => {
  const log = vi.spyOn(Logger.prototype, "log");
  const logError = vi.spyOn(Logger.prototype, "error");

  beforeEach(() => {
    log.mockImplementation(() => undefined);
    logError.mockImplementation(() => undefined);
  });

  afterEach(() => {
    log.mockReset();
    logError.mockReset();
  });

  function createExclusiveSync(): ExclusiveSync {
    return new ExclusiveSync(new Logger("Essai"), "du référentiel d'essai");
  }

  it("lance la synchronisation et attend sa fin", async () => {
    const sync = vi.fn<() => Promise<void>>().mockResolvedValue();

    await createExclusiveSync().run(sync);

    expect(sync).toHaveBeenCalledOnce();
    expect(log).not.toHaveBeenCalled();
    expect(logError).not.toHaveBeenCalled();
  });

  it("ignore et journalise l'appel qui arrive pendant une synchronisation", async () => {
    const exclusiveSync = createExclusiveSync();
    let finish: () => void = () => undefined;
    const first = exclusiveSync.run(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const second = vi.fn<() => Promise<void>>().mockResolvedValue();

    await exclusiveSync.run(second);

    expect(second).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledExactlyOnceWith(
      "Synchronisation du référentiel d'essai déjà en cours : appel ignoré.",
    );

    finish();
    await first;
  });

  it("accepte un nouvel appel une fois la synchronisation finie", async () => {
    const exclusiveSync = createExclusiveSync();
    const sync = vi.fn<() => Promise<void>>().mockResolvedValue();

    await exclusiveSync.run(sync);
    await exclusiveSync.run(sync);

    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("journalise une erreur avec sa pile, sans la lever", async () => {
    const error = new Error("a répondu 503");

    await expect(createExclusiveSync().run(() => Promise.reject(error))).resolves.toBeUndefined();

    expect(logError).toHaveBeenCalledExactlyOnceWith(
      "La synchronisation du référentiel d'essai a échoué.",
      error.stack,
    );
  });

  it("libère le verrou après une erreur", async () => {
    const exclusiveSync = createExclusiveSync();
    const sync = vi.fn<() => Promise<void>>().mockResolvedValue();

    await exclusiveSync.run(() => Promise.reject(new Error("a répondu 503")));
    await exclusiveSync.run(sync);

    expect(sync).toHaveBeenCalledOnce();
  });
});
