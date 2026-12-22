import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const MAX_RELAY_RECORDS = 32;
const SAFE_SYMBOL = /^[A-Z0-9]{1,12}$/;

export class ReplayGuard {
  #stateFile;
  #records = new Map();
  #loaded = false;

  constructor(stateFile) {
    this.#stateFile = stateFile;
  }

  async load() {
    if (this.#loaded) return;
    try {
      const text = await readFile(this.#stateFile, 'utf8');
      const state = JSON.parse(text);
      if (state === null || typeof state !== 'object' || Array.isArray(state) || Object.keys(state).length > MAX_RELAY_RECORDS) {
        throw new Error('Invalid replay state');
      }
      for (const [relayId, record] of Object.entries(state)) {
        if (!Number.isSafeInteger(record?.sequence) || record.sequence < 1 || !/^[a-f0-9]{64}$/.test(record.digest)) {
          throw new Error('Invalid replay state record');
        }
        const timestamps = record.timestamps ?? {};
        if (timestamps === null || typeof timestamps !== 'object' || Array.isArray(timestamps)) throw new Error('Invalid replay timestamps');
        for (const [symbol, timestamp] of Object.entries(timestamps)) {
          if (!SAFE_SYMBOL.test(symbol) || !Number.isSafeInteger(timestamp) || timestamp < 0) throw new Error('Invalid replay timestamp');
        }
        this.#records.set(relayId, { sequence: record.sequence, digest: record.digest, timestamps });
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw new Error('Replay state unavailable or corrupt');
    }
    this.#loaded = true;
  }

  inspect(relayId, sequence, digest, sourceTimes = {}) {
    const previous = this.#records.get(relayId);
    if (!previous || sequence > previous.sequence) {
      if (previous) {
        for (const [symbol, timestamp] of Object.entries(sourceTimes)) {
          if (timestamp < (previous.timestamps[symbol] ?? 0)) return 'timestamp-replay';
        }
      }
      return 'new';
    }
    if (sequence < previous.sequence) return 'replay';
    return digest === previous.digest ? 'duplicate' : 'conflict';
  }

  async commit(relayId, sequence, digest, sourceTimes = {}) {
    await this.load();
    const previous = this.#records.get(relayId);
    if (previous && sequence <= previous.sequence) throw new Error('Replay state changed during commit');
    if (!previous && this.#records.size >= MAX_RELAY_RECORDS) throw new Error('Replay relay limit reached');

    const next = new Map(this.#records);
    next.set(relayId, {
      sequence,
      digest,
      timestamps: { ...(previous?.timestamps ?? {}), ...sourceTimes },
    });
    const serialized = JSON.stringify(Object.fromEntries(next));
    const directory = dirname(this.#stateFile);
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const temporary = `${this.#stateFile}.${process.pid}.${Date.now()}.tmp`;
    try {
      await writeFile(temporary, serialized, { encoding: 'utf8', mode: 0o600, flag: 'wx' });
      await rename(temporary, this.#stateFile);
      this.#records = next;
    } catch {
      throw new Error('Replay state could not be persisted');
    }
  }
}
