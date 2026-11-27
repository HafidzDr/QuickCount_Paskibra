const locks = new Map<string, Promise<void>>();

export async function withUserLock<T>(userId: string, fn: () => Promise<T> | T): Promise<T> {
  const prev = locks.get(userId) || Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((res) => {
    release = res;
  });
  locks.set(userId, prev.then(() => next));

  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}
