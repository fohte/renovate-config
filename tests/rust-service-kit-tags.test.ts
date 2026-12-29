import { expect, it } from 'vitest'

import type { RenovateTestContext } from './helpers/renovate-test-context'
import { describeWithRenovate } from './helpers/with-renovate'

const RECENT_RELEASE = new Date().toISOString()

function summarize(ctx: RenovateTestContext) {
  const proposedUpdates = ctx
    .getPackageFile('cargo', 'Cargo.toml')
    .deps.flatMap((dependency) =>
      (dependency.updates ?? []).map((update) => ({
        depName: dependency.depName,
        currentValue: dependency.currentValue,
        newValue: update.newValue,
        newVersion: update.newVersion,
        updateType: update.updateType,
        pendingChecks: update.pendingChecks ?? false,
      })),
    )
    .sort((left, right) =>
      (left.depName ?? '').localeCompare(right.depName ?? ''),
    )

  const branches = ctx
    .getBranches()
    .filter(
      (branch) =>
        branch.upgrades?.some((upgrade) => upgrade.depName !== undefined) ??
        false,
    )
    .map((branch) => ({
      automerge: branch.automerge === true,
      upgrades: (branch.upgrades ?? []).map(
        ({ depName, newVersion, updateType }) => ({
          depName,
          newVersion,
          updateType,
        }),
      ),
    }))
    .sort((left, right) =>
      (left.upgrades[0]?.depName ?? '').localeCompare(
        right.upgrades[0]?.depName ?? '',
      ),
    )

  return { proposedUpdates, branches }
}

describeWithRenovate(
  'fohte/service-kit Rust tags',
  {
    fixtures: [],
    inlineFiles: {
      'Cargo.toml':
        '[package]\nname = "test-service-kit-tags"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\nfohte-service-kit = { git = "https://github.com/fohte/service-kit", tag = "rust-v0.1.1" }\nserde = "1.0.0"\n',
    },
    mockGitHubRepos: [
      {
        name: 'fohte/service-kit',
        tags: ['rust-v0.1.1', 'rust-v0.1.2', 'node-v0.1.3'],
        releaseTimes: { 'rust-v0.1.2': RECENT_RELEASE },
      },
    ],
    mockCrates: [{ name: 'serde', versions: ['1.0.0', '1.0.1'] }],
    additionalConfigs: ['rust.json5'],
  },
  (ctx) => {
    it('proposes one immediate Rust tag update and preserves other Cargo updates', () => {
      expect(summarize(ctx)).toEqual({
        proposedUpdates: [
          {
            depName: 'fohte-service-kit',
            currentValue: 'rust-v0.1.1',
            newValue: 'rust-v0.1.2',
            newVersion: 'rust-v0.1.2',
            updateType: 'patch',
            pendingChecks: false,
          },
          {
            depName: 'serde',
            currentValue: '1.0.0',
            newValue: '=1.0.1',
            newVersion: '1.0.1',
            updateType: 'pin',
            pendingChecks: false,
          },
        ],
        branches: [
          {
            automerge: true,
            upgrades: [
              {
                depName: 'fohte-service-kit',
                newVersion: 'rust-v0.1.2',
                updateType: 'patch',
              },
            ],
          },
          {
            automerge: true,
            upgrades: [
              { depName: 'serde', newVersion: '1.0.1', updateType: 'pin' },
            ],
          },
        ],
      })
    })
  },
)
