import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { createInputTracker } from '@/tools/build/inputs';
import { createTemporaryRepository, removeTemporaryRepositories } from '@/tools/testing/repository';

afterEach(removeTemporaryRepositories);

describe('createInputTracker', () => {
  it('recusa entrada sem carimbo em vez de tratá-la como inalterada', async () => {
    const root = createTemporaryRepository({ 'a.ts': '1', 'b.ts': '2' });
    const tracker = createInputTracker(root);
    await tracker.track(join(root, 'a.ts'));

    expect(await tracker.findChanged([join(root, 'a.ts')])).toStrictEqual([]);
    await expect(tracker.findChanged([join(root, 'b.ts')])).rejects.toThrow('sem carimbo');
    await expect(tracker.hashTracked([join(root, 'b.ts')])).rejects.toThrow('sem carimbo');
  });
});
