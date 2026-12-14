# Matchday 27 media

## No. 27

The body and idle, walk, jog and sprint animations in `public/capture/runner.glb` come from Quaternius [Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) and [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), both CC0. The source for these assets was the [compressed bundle documented by Benedict Yiga](https://github.com/bdyiga/BDY-Portfolio-Website#13s-model). All other animations were stripped with glTF Transform and unused data pruned. The Stetson kit, gesture blending and football retargeting are implemented in this project. The figure is an interpretation, with no personal scan or performance capture of Levi.

The penalty uses the [CMU Graphics Lab Motion Capture Database, subject 10, trial 01](https://mocap.cs.cmu.edu/search.php?subjectnumber=10). The collection of the data in this database was supported by NSF Grant #0196217. To rebuild the direction tracks, save [10.asf](https://mocap.cs.cmu.edu/subjects/10/10.asf) and [10_01.amc](https://mocap.cs.cmu.edu/subjects/10/10_01.amc) as `.cache/athlete/10.asf` and `.cache/athlete/10.amc` and run `python3 scripts/retarget-kick.py` with NumPy and SciPy. The derived clip takes every other frame from 551 to 647 and plays at 45 samples per second for a readable follow-through.

## Setting and sound

The DeLand view uses the project’s [USDA NAIP aerial photograph](../public/aerial/spec-martin.jpg) from October 2025. The [image metadata](../public/aerial/metadata.json) records the source and scale. The 3D stands, buildings, traffic and supporters are interpretations. The journey uses text cards. The crowd chant is an original simulation.

Run node scripts/render-chant.mjs to generate public/capture/hatters.mp3. Run node scripts/render-player-stills.mjs to refresh the reduced-motion shots. Set BASE_URL for a different local port.
