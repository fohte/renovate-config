import { expect, it } from 'vitest'

import { describeWithRenovate } from './helpers/with-renovate'

describeWithRenovate(
  'raise the concurrent PR limit for automerged updates',
  {
    fixtures: ['devdeps-minor-automerge/package.json'],
    mockNpmPackages: [
      { name: 'test-pkg-devdeps-minor-stable', versions: ['1.0.0', '1.1.0'] },
      { name: 'test-pkg-devdeps-minor-0x', versions: ['0.1.0', '0.2.0'] },
    ],
    // The automerge rule comes from a preset listed after base.json5.
    additionalConfigs: ['node.json5'],
  },
  (ctx) => {
    it('should limit automerged updates to 10 and manual ones to 5', () => {
      expect(
        ctx.getBranches().map((b) => ({
          automerge: b.automerge,
          upgrades: b.upgrades?.map((u) => ({
            depName: u.depName,
            // Present in the report but missing from BranchCache's type.
            prConcurrentLimit:
              'prConcurrentLimit' in u ? u.prConcurrentLimit : undefined,
          })),
        })),
      ).toEqual([
        // lockFileMaintenance
        {
          automerge: true,
          upgrades: [{ depName: undefined, prConcurrentLimit: 10 }],
        },
        {
          automerge: false,
          upgrades: [
            { depName: 'test-pkg-devdeps-minor-0x', prConcurrentLimit: 5 },
          ],
        },
        {
          automerge: true,
          upgrades: [
            {
              depName: 'test-pkg-devdeps-minor-stable',
              prConcurrentLimit: 10,
            },
          ],
        },
      ])
    })
  },
)
