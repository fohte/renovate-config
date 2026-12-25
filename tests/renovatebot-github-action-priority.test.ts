import { expect, it } from 'vitest'

import { describeWithRenovate } from './helpers/with-renovate'

describeWithRenovate(
  'prioritize renovatebot/github-action updates',
  {
    fixtures: [
      'renovatebot-github-action-minor-automerge/.github/workflows/test.yml',
    ],
    mockGitHubRepos: [
      { name: 'renovatebot/github-action', tags: ['v1.0.0', 'v2.0.0'] },
      { name: 'docker/build-push-action', tags: ['v1.0.0', 'v1.1.0'] },
    ],
  },
  (ctx) => {
    it('should process its major update before a minor update of another action', () => {
      expect(
        ctx.getBranches().map((b) => ({
          automerge: b.automerge,
          upgrades: b.upgrades?.map((u) => ({
            depName: u.depName,
            updateType: u.updateType,
          })),
        })),
      ).toEqual([
        {
          automerge: false,
          upgrades: [
            { depName: 'renovatebot/github-action', updateType: 'major' },
          ],
        },
        {
          automerge: false,
          upgrades: [
            { depName: 'docker/build-push-action', updateType: 'minor' },
          ],
        },
      ])
    })
  },
)
