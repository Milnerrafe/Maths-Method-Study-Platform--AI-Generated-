# Release versioning

## Scheme

- **Version format:** `1.<deployment>.<commit>`. The major version is `1` because the application has been publicly released.
- **Commit releases:** each commit increments the final digit. Commit 43 is tagged `v1.3.43`; subsequent commit tags use the current deployment number and the chronological commit number.
- **User deployments:** each push to Fedora that changes the user-facing application, including a media-only catalog deployment, increments the second digit. Deployment 4 is `v1.4.43`.
- **Historical tags:** the existing `v0.x` tags are retained as superseded historical tags. New commit and deployment tags use the `1.x` scheme above.
- **GitHub:** tags are local only until a remote is configured; no GitHub release or push has been performed.

## 1.x commit releases

| Tag | Commit | Subject |
| --- | --- | --- |
| `v1.3.43` | `9617a54` | Harden secret ignores and deploy the next media batch |
| `v1.4.44` | `e2273f8` | Record the verified 1.4.43 user release |
| `v1.4.45` | `2f63308` | Register the completed Downey media batch |
| `v1.5.45` | `2f63308` | Register the completed Downey media batch and prepare the 1.5.45 user release |
| `v1.5.46` | `58dd99f` | Add reviewed rich lesson content, transcript metadata, animations, and semantic-search indexing |
| `v1.6.48` | `2d1ace4` | Encode all curated lesson videos locally |
| `v1.7.50` | `cdc2cb9` | Use local official YouTube thumbnails and supplied unit, hero, and app artwork |
| `v1.8.52` | `05e56ff` | Refine Carbon navigation, thumbnail badges, metadata, and the video player |
| `v1.9.55` | `16da538` | Add icon ContentSwitcher, User login icon, and lesson progress filtering |
| `v1.10.57` | `6c4a177` | Refine playback controls and add Safari artwork fallbacks |
| `v1.11.59` | `1cf395f` | Simplify the home grid, update study guide branding, and add hero-based social sharing artwork |

## 1.x user deployments

| Tag | Deployed commit | Note |
| --- | --- | --- |
| `v1.4.43` | `9617a54` | Security ignore rules, versioning update, and two additional local-video lesson links; verified on the public hostname |
| `v1.4.45` | `2f63308` | Completed Downey media batch and local-video catalog update; verified on the public hostname |
| `v1.5.45` | `2f63308` | Media catalog deployment with the 1.5.45 frontend version; verified on the public hostname |
| `v1.6.46` | `58dd99f` | Reviewed rich lesson content, transcript-grounded notes, animations, Desmos corrections, new local media, and rebuilt semantic search; verified on the public hostname |
| `v1.7.48` | `2d1ace4` | All 178 lessons use local encoded MP4s; 150 full-duration videos synced and the public browser audit passed |
| `v1.8.50` | `cdc2cb9` | Local official thumbnails, unit icons beside syllabus codes, supplied hero/app artwork, and PWA icon sizes; verified on the public hostname |
| `v1.9.52` | `05e56ff` | Thumbnail-frame unit/code badges, plain metadata, Carbon view/source toggles, custom player with integrated speed, and header contrast fixes; verified on the public hostname |
| `v1.10.55` | `16da538` | Icon-mode ContentSwitcher, User login icon, and All/Completed/Not completed lesson filtering; verified on the public hostname |
| `v1.11.57` | `6c4a177` | Icon playback-source switcher, header offline/YouTube actions, fullscreen and hover player behavior, Safari PNG fallbacks, and Continue progress-bar removal; verified on the public hostname |
| `v1.12.59` | `1cf395f` | Grid-only home page, Maths Methods Study Guide branding, and hero-derived Open Graph/Twitter sharing image; verified on the public hostname |

## Historical commit releases (v0.x scheme)

| Tag | Commit | Subject |
| --- | --- | --- |
| `v0.0.1` | `9cb8cd3` | Initial commit |
| `v0.0.2` | `6264700` | Build Study Maths learning platform |
| `v0.0.3` | `de3c944` | Add local video encoding and simplify Carbon UI |
| `v0.0.4` | `c7f5545` | Curate relevant Eddie Woo videos for every dot point |
| `v0.0.5` | `f3cc5e2` | Limit video encoding to curated uploads |
| `v0.0.6` | `e20026b` | Make curriculum catalog updates atomic |
| `v0.0.7` | `44300eb` | Recover stale video encoder locks |
| `v0.0.8` | `3592cf3` | Verify local video playback at 3x speed |
| `v0.0.9` | `1efbc7c` | Add persistent 0.1 to 3x playback speed control |
| `v0.0.10` | `34be0de` | Link newly encoded lessons to local video streams |
| `v0.0.11` | `5d88b5e` | Link additional encoded lessons to local playback |
| `v0.0.12` | `fb61b9b` | Reduce Downey polling overhead during video encoding |
| `v0.0.13` | `a9ec128` | Document curated media pipeline and persistent playback |
| `v0.0.14` | `c7ecb3e` | Add Desmos calculators to graphing and calculus lessons |
| `v0.0.15` | `7972de1` | Link latest encoded videos to local playback |
| `v0.0.16` | `574bc0c` | Document Desmos calculator configuration |
| `v0.0.17` | `a06a129` | Fix accessibility issues and add axe regression audit |
| `v0.0.18` | `96880b3` | Add offline PWA widgets and synchronization |
| `v0.0.19` | `f361627` | Register encoded local lesson videos |
| `v0.0.20` | `67facd0` | Register newly encoded frequency videos |
| `v0.0.21` | `abf042e` | Wait for confirmed offline progress synchronization |
| `v0.0.22` | `979b08b` | Register encoded cumulative frequency video |
| `v0.0.23` | `97e3505` | Register logarithm laws video |
| `v0.0.24` | `ffe7b9a` | Improve maths rendering and mobile navigation |
| `v0.0.25` | `69dbf71` | Expand Desmos learning examples |
| `v0.0.26` | `fc223a0` | Register trigonometry and probability encodes |
| `v0.0.27` | `5a8c336` | Improve maths accessibility and search controls |
| `v0.0.28` | `5a5771f` | Add local semantic lesson search |
| `v0.0.29` | `8336f9e` | Speed up local video encoding |
| `v0.0.30` | `e65ea95` | Register second local video encoding batch |
| `v0.0.31` | `09acdb1` | Register third local video encoding batch |
| `v0.0.32` | `80bfe2a` | Cover maths, version, and mobile navigation in smoke tests |
| `v0.0.33` | `a4fd8c4` | Wait for maths content in browser smoke tests |
| `v0.0.34` | `f37a030` | Register unit-circle trigonometry encode |
| `v0.0.35` | `4565d05` | Register logarithmic derivative encode |
| `v0.0.36` | `69138da` | Document commit and deployment release versioning |
| `v0.0.37` | `15f95ca` | Add dedicated Search and Continue navigation |
| `v0.0.38` | `cf4e014` | Record verified 0.2.0 navigation deployment |
| `v0.0.39` | `9513556` | Register the next batch of local lesson videos |
| `v0.0.40` | `8b1bee2` | Read the expected version from package metadata |
| `v0.0.41` | `32b0ffb` | Wait for progress saves in browser smoke tests |

## Historical deployment releases (v0.x scheme)

| Tag | Deployed commit | Note |
| --- | --- | --- |
| `v0.1.0` | `4565d05` | Baseline current user deployment at scheme adoption |
| `v0.2.0` | `15f95ca` | Dedicated Search and Continue navigation, verified on the public hostname |
| `v0.3.0` | `9513556` | Thirteen additional local-video lesson links and 74 synced encoded videos, verified on the public hostname |

## Release process

1. After each commit, create an annotated commit tag `v1.<current-deployment>.<commit-number>` on that commit.
2. Before a user-facing deployment, set `frontend/package.json` and `frontend/package-lock.json` to `1.<next-deployment>.<commit-number>`.
3. Deploy and verify the application, then create the annotated user-release tag `v1.<next-deployment>.<commit-number>` on the deployed commit and record it in this file.
4. Media-only catalog updates count as user deployments and follow the same second-digit rule.
