# Valle de Guadalupe · regional eligibility

## Decision

Keep this entry in the atlas as `kind: "region"`. There is no OpenCities place patch for it. It spans several settlements and vineyards over a 29.6 km study window. Reusing a single town's ID or its population for that region would misrepresent both the place and the upstream data model. See the [dated perimeter and settlement analysis](../../sources/valle-de-guadalupe/README.md).

The [pinned eligibility function](https://github.com/william-wei-zhu/opencities/blob/1fa64e24ff311b095699b372ec57b5050f212b74/packages/opencities/src/builder/places.mjs#L6-L32) accepts towns with at least 5,000 people, college towns and major protected parks. It rejects a regional kind. The [ordinary reach](https://github.com/william-wei-zhu/opencities/blob/1fa64e24ff311b095699b372ec57b5050f212b74/packages/opencities/src/builder/places.mjs#L114) caps out at 6 km, short of this area's 14.8 km half-width. A viticulture planning instrument does not establish protected-park status. Do not add populations from different settlements or classify the sector as a park.

## Local check

Run from the project root with the recorded upstream checkout present.

```sh
git -C work/oc rev-parse HEAD
node --input-type=module -e "import {qualifies} from './work/oc/packages/opencities/src/builder/places.mjs'; console.log(qualifies({name:'Valle de Guadalupe',kind:'region'}))"
```

Check the revision against [the pipeline pins](../../pipeline/versions.json) before relying on that result. Recheck the live index, open issues, claims and pull requests for the plan name, Valle de Guadalupe, Francisco Zarco and Villa de Juárez before any future contribution. The independent [México 3D draft](../mexico-3d/baja-valle-de-guadalupe.draft.json) is an atlas record pending a reviewed public URL.

## Draft question for future review

Would you consider a regional area crossing multiple communities under the 2018 IMIP program, or would you prefer a separately researched qualifying town with its own center, population source, reach and tour?

This question is a local draft only. No issue, claim or pull request has been sent.
