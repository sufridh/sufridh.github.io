# VCR STORY map: traced land cover, building use (LBCS) and planning blocks

Everything here is traced from FollowBoard's display map (3145 × 4096 px, about 3 m per pixel). Nothing comes from Rockstar's game files. Map image © Rockstar Games, redrawn by FollowBoard and used with permission. Coordinates are GTA V game metres (x east, y north). The GeoPackage stores them with a local engineering CRS named "GTA V world coordinates (metres)".

## Files
- `vcr_landuse.gpkg`, with these layers:
  - `buildings`: 1,717 building footprints;
  - `land_cover`: 10 physical classes;
  - `network_centrelines`: freeway, arterial, local street, track and rail;
  - `planning_blocks`: block zoning;
  - `landmarks`: 213 points with descriptions;
  - `od_zones_500m`: zones carrying the land-use attributes used in the gravity model;
  - `field_dictionary`.
- `buildings.csv`, `zoning_blocks.csv` and `landmarks.csv`: the same attribute tables without geometry.
- `field_dictionary.csv`: what each field means.
- `accuracy.csv`: per-class precision and recall from 400 check points.
- `gravity_landuse.csv`: OD gravity model with building-use pull terms.
- `landcover_map.png`, `zoning_map.png` and `downtown_buildings.png`.

## 1. Land cover
1. Each pixel is given the class of its nearest map-legend colour in CIELAB, and a 3 × 3 majority filter follows. The classes are building, paved lot, road, freeway/highway, unpaved track, water, open grass, hill vegetation, sand/desert and railway.
2. Context rules:
   - cream is kept as freeway only where it is at least 5 px wide;
   - cream blended with sand or grass goes back to road;
   - map label text (neutral grey 150–185) and its white halos are removed;
   - thin building-coloured rims of rivers become water;
   - long, thin dark lines become railway.
3. To get sharp shapes, each class is blurred (σ 0.8 px), upscaled 4× bicubic and traced at the 0.5 level. Buildings are then squared off:
   - an outline filling 85% or more of its rotated bounding box becomes that rectangle (65% for small buildings);
   - other outlines are put on a grid aligned with the building's own axis and simplified.
4. Each class carries an LBCS Site Development Character code: 6000 buildings, 4000 lots, 5300 roads and rail, 1000 natural land, and 7100 grass inside town parks.

**Accuracy.** There were 400 points, 40 per class, each labelled by eye from 5× chips.
- First-pass agreement was 70%.
- Most disagreements were shades I misjudged by eye, such as two greens or two greys. In 99 of 121 disagreements, the pixel's own colour was an exact legend colour of the class the classifier gave.
- After checking each disagreement against the legend colour, agreement is 94.5% over the 400 points, and 98.5% weighted by each class's share of the map.
- Every class reaches at least 85% precision on that check. Roads are lowest at 85% and tracks next at 87.5%, both from edge blends.

## 2. Network and blocks
- Centrelines come from skeletons of each line class. Streets drawn 15 m or wider are arterials.
- Planning blocks are the areas enclosed by roads, freeways, rail and water (1,022 blocks). Blocks over 10 ha are split into a developed part (buildings and lots plus 25 m) and an undeveloped remainder.

## 3. Building use (LBCS Function)
Each building takes its use from the first source that applies:
1. **VCR group.** Stops of 2+ min (13–20 Dec) are linked to the nearest building within 20 m. A building counts as run by a group when it has 2+ stop-hours and one labelled group holds 40%+ of them, or 25%+ with 5+ hours. A business, police, EMS or mechanic group's busiest building is also counted if it holds 3+ hours.
   - Codes follow the group's label: Restaurants 2500, Supermarket 2150, Card shop 2134, Pachinko parlour 5300, Police 6400, EMS 6500, Mechanics 2110, Taxi 4100, Real estate 2300.
   - Food businesses named only in Japanese get 2500 from their names; their confidence is medium.
   - Gang and crew bases get 6800 (clubhouse), the closest LBCS fit.
   - 65 buildings are VCR-run.
2. **In-game service** within 35 m, from public FiveM configs: QBCore qb-shops, qb-clothing, qb-banking, qb-cityhall, qb-policejob (stations and camera labels), qb-ambulancejob, qb-vehicleshop and qb-garages, plus LegacyFuel. That gives 176 points coded to LBCS, for example 2152 convenience store, 2116 gasoline service, 2200 bank and 2134 gun store.
3. **Named site** by distance: LSIA, the Sandy Shores airfield, Fort Zancudo, Bolingbroke prison and the Port of Los Santos.
4. **Building form:**
   - in a green or sandy yard → 1100 housing;
   - large footprint in the industrial south → 3000;
   - otherwise → 2000.
   These have low confidence.

Of the VCR-run buildings, 14 also match an in-game service. Their VCR use differs from the in-game use in 12 of those 14.

Block zoning takes the top-level use covering most of the block's building footprint. Unbuilt blocks are undeveloped, or parks (5000) where open grass sits among buildings.

## 4. Gravity model with building-use pull
- The model is a Poisson gravity model of 19,954 inter-zonal trips between 94 zones of 500 m, with origin fixed effects and log distance.
- Destination terms are log(1 + footprint ha) by use, which leave out VCR-run buildings, and log(1 + count) of in-game services and of VCR-run buildings by role.
- 95% intervals come from 200 bootstrap resamples of player-nights.
- Adding land use cuts the deviance from 35952 to 13749, a drop of 61.8%.

Estimates:
- distance -0.87 (95% CI -0.90 to -0.83);
- general sales or services footprint 0.54 (95% CI 0.46 to 0.62);
- housing 0.40 (95% CI 0.30 to 0.50);
- industry 0.43 (95% CI 0.37 to 0.48);
- transport 1.29 (95% CI 1.12 to 1.42);
- in-game services 0.81 (95% CI 0.74 to 0.87);
- VCR-run businesses 0.83 (95% CI 0.79 to 0.86);
- VCR police, EMS and mechanics 0.53 (95% CI 0.49 to 0.58);
- VCR gang bases 0.12 (95% CI 0.06 to 0.19);
- institutions -5.27 (95% CI -6.17 to -4.14). Only 5 zones have any institutional footprint, so this term rests on very little and should not be read on its own.

## Limits
- The map draws joined buildings as one block, so footprints are building groups, not single buildings, and there are no heights.
- Use from building form (1,363 buildings) is a guess from shape and setting.
- The FiveM config coordinates are modders' placements, close to the vanilla game but not checked in game.
- VCR-run buildings are defined from the same stops that make the trips. Their pull is partly built in, so read the VCR terms as descriptive.


## 5. Strengthening checks (designed land use only, held-out nights, robustness)
**Designed-only model.** Every building's use is taken from the game alone: an in-game service, else a named site, else its form. VCR use is ignored. The model is fitted on 13–16 Dec and tested on 17–20 Dec. On the test nights, origin effects are refitted while the trained terms are held fixed. Share of variation explained on the held-out nights (`gravity_model_comparison.csv`):
- distance only: 49%;
- adding designed land use: 72%;
- adding VCR-run buildings as well: 74%.

So most of where people go follows the city's design, with no circularity. VCR-run buildings add about 2 points on new nights.

**Where VCR goes beyond the design** (`zone_excess_over_design.csv`). Each zone's arrivals are divided by the arrivals the designed-only model predicts, with 95% intervals from 200 player-night resamples.
- 13 zones are significantly above design (lower bound over 1.25×). They take 40% of arrivals against 18% expected.
- 7 of the 13 hold a VCR group base, including all five gang bases: Paulownia Crane 9.4×, Foxy Tempest 7.5×, SHENRIR 3.9× and Capella 1.8×, with Snow Rabbit sharing a zone with Cafe de Cass at 1.4×.
- The Mechanic zone (2.2×), ふわ★りぃむ (3.3×) and the Supermarket event (1.7×) are also above design.
- The Card shop, Police and Restaurants, and Pachislot zones are about as designed. Those businesses sit where the design already pulls people.
- 55 zones get less than the design predicts.

**VCR-run rule robustness** (`vcr_rule_robustness.csv`). The link distance was set to 10, 20 or 30 m, and the group share to 0.3, 0.4 or 0.5.
- VCR-run buildings range from 43 to 94.
- Gang bases always differ from the designed use, because the game has no clubhouse use. Leaving them out, 44–58% of VCR-run buildings take a top-level use different from the designed one.
- For VCR shop businesses that figure is 25–38%: they mostly occupy buildings the game designs as commercial.
- For police and EMS it is 89–96%: they spread into buildings designed for other uses.


## 6. Zone-system robustness (`zone_system_robustness.csv`, `zone_system_robustness.png`)
The design-only gravity model and the excess check were rerun on road-bounded blocks (422 zones) and on 250 m (220), 500 m (91) and 1 km (37) grids. The method was the same throughout: origin effects concentrated out, fitted on 13–16 Dec and tested on 17–20 Dec, with 200 player-night resamples for the excess intervals.
- **Distance decay holds on every zone system:** exponent −0.90 to −1.07.
- **Designed land use always beats distance alone on held-out nights:**
  - blocks: 30% against 12%;
  - 250 m: 42% against 32%;
  - 500 m: 71% against 48%;
  - 1 km: 87% against 58%.
- **The individual land-use coefficients do not hold.** Housing, transport and institutions change sign between systems, so read land use as a set, not term by term.
- **All five gangs have their base in an above-design zone on blocks, 250 m and 500 m;** only 2 of 5 at 1 km, where the bases are averaged in with large designed areas. The gang finding holds from block scale up to 500 m.
- **VCR businesses depend on scale.** At block and 250 m scale, the police station, Pachinko parlour, Card shop and most cafés are above design too. At 500 m and 1 km they fall back to "about as designed". Businesses pick districts the design already favours, then concentrate into single buildings well beyond it. Gangs create pull at every scale up to 500 m.


## 7. Road network (vcr_road_network.gpkg; also road_segments, road_junctions and road_crossings in vcr_landuse.gpkg)

All lines are polylines; road areas stay as polygons in `land_cover`. `network_centrelines` in vcr_landuse.gpkg now holds the retraced lines described here.

Steps
1. **Roads drawn over roads.** On the source map one road is painted over another where they cross, which cut the lower one in two. Before tracing, freeway pixels were carried across streets, tracks and rail painted over them (morphological closing, 13 px), and street pixels across freeways and rail (15 px). Each class was then traced to a centreline separately, so a freeway and a street that cross keep running as two lines.
2. Line ends within 9 m were snapped into one junction. Railway lines were set apart in `rail_lines`.
3. **Bridges.** Line ends of the same class that face each other across a gap (within 35 degrees and 12 m sideways; up to 110 m for freeways, 70 m arterials, 50 m local streets, 40 m tracks, with non-freeway bridges over 40 m having to cross another road) were joined: 198 bridges, 27 of them on freeways. A freeway end that had been snapped onto a street at such a gap was detached from it. `bridged_m` records these lengths.
4. **Other breaks.** Remaining dead ends were joined to the nearest road within 30 m (884 joins; 8 that crossed a building or water were dropped). In town (5+ buildings within 200 m) a street meets a freeway only at a freeway line's end, which is a ramp end, never part-way along it; outside town, highways may have junctions with streets and tracks. `gap_joined_m` records these lengths.
5. **Crossings.** Where two streets cross with no junction, a junction was added (16, `made_at_crossing`). Where a freeway crosses any other road away from a junction, the two are taken to be at different levels: no junction, and the point is stored in `road_crossings` (49).
6. Chains through two-arm junctions of one class were merged; 9 tracing stubs were removed; lines were straightened (3 m tolerance, 4 m for freeways and arterials), corners rounded and the last 12 m into each junction drawn straight. Every line starts at its from_node and ends at its to_node.
7. Result: 4,558 segments (arterial 95.7 km, freeway 64.9 km, local street 182.9 km, unpaved track 103.4 km), 3,208 junctions and 49 grade-separated crossings. The main network holds 95% of road length.

Segment and junction ids are new in this version; they do not match the earlier export.

Attributes: geometry (length, straightness, bearing), topology (junction ids and degrees, dead ends, component), setting (area type from building cover within 250 m, 500 m OD zone, nearest landmark, buildings and checked VCR buildings within 30 m), network position (length-weighted betweenness on the main network, 1,500 sampled origins, seed 42) and VCR use.

VCR use: 38,088 of 38,279 trip paths (13 to 24 Dec 2026, 12 nights) were densified every 10 m and each point matched to the nearest segment within 20 m. A trip counts once per segment. Counts are split by mode, role and top gang.

Checks: the busiest segments sit beside the police stations, Pillbox hospital and the mechanic shop (busiest: 7,333 trips over 12 nights). Use and betweenness agree only weakly (Spearman 0.26 on the main network). Median trips per segment: arterial 270.5, freeway 36, local street 37, unpaved track 1.

Limits
- No street names, one-way rules, speed limits, lanes or heights: the source map does not show them. Which road is on top at a crossing is not known; the data only records that freeway crossings have no junction.
- Divided freeways are drawn as two carriageways, so some freeway stretches appear as long loops, and a few elevated freeway pieces downtown stay separate where the map breaks them.
- Ramps are traced as freeway. A ramp that ends near a street was joined to it; a few may be joined where the game has no connection, or missed where it has one.
- Matching within 20 m can credit a trip to a street running under or beside a freeway, so freeway counts are likely too low and the streets below too high.


## 8. Update to 12 nights (13–24 Dec 2026) and tidy map layers (25 Dec)

**Designed-only model on 12 nights** (`gravity_model_comparison.csv`, `zone_excess_over_design.csv`; the 13–20 Dec versions are kept as `*_13to20.csv` in the work folder). Same model as section 5, now on 24,186 inter-zonal trips between 106 zones of 500 m (13–24 Dec; teleports and the thin 21–22 Dec left out). Fit nights stay 13–16 Dec.
- Held-out 17–20 Dec: distance only 50%, designed land use 73%, adding VCR-run buildings 75%.
- Held-out 23–24 Dec, nights added after the model was first built: 46%, 66% and 67%.
- 12 zones are significantly above design; they take 38% of arrivals against 17% expected. 7 of the 12 hold a VCR group base, including all five gang bases: Paulownia Crane 9.8×, Foxy Tempest 7.7×, SHENRIR 4.1×, Capella 1.8×, Snow Rabbit (sharing a zone with Cafe de Cass) 1.4×.
- VCR-run buildings are still defined from 13–20 Dec stops, and the zone-system check (section 6) was not rerun.

**Tidy layers for maps.**
- `land_cover_tidy`: each non-building class (paved lot, water, grass, hill vegetation, sand) unioned, closed and opened by 3 m, simplified to 1 m, patches under 60 m² dropped. Buildings come from the squared `buildings` layer, roads from the centreline network. `land_cover` keeps the unsmoothed tracing.
- `zoning_blocks` (also `zoning_blocks_road_bounded.csv`): faces enclosed by the cleaned road centrelines, rail lines and the coastline, clipped to land (1,149 faces). Each takes the LBCS top-level designed use with the largest building footprint. Faces over 10 ha are split into a built part (within 35 m of buildings, smoothed by 15 m) and an unbuilt rest; unbuilt faces and parts take park (5000) or undeveloped (9000) from the earlier `planning_blocks`. 1,406 pieces in all. `planning_blocks` is kept unchanged, and the zone-system check in section 6 used it.

## 9. Update to all 18 nights (13–30 Dec 2026) (31 Dec)

The event ended on 31 Dec at 01:00 JST, so the archive now holds every night (13–30 Dec; 21–22 Dec stay thin).

**Road use.** 62,077 of 62,428 trip paths were matched to the road network with the same rules as section 7 (densified every 10 m, nearest segment within 20 m, a trip counts once per segment). `vcr_trips` and the other `vcr_*` fields in `vcr_road_network.gpkg` and in the road layers of `vcr_landuse.gpkg` now cover 18 nights, and `vcr_trips_per_night` divides by 18. Median trips per segment: arterial 444, freeway 87, local street 85, unpaved 4. Busiest segments: beside the police stations and the mechanic shop (12,362 trips). Use and betweenness agree weakly (Spearman 0.27). Tracking gaps hide parts of some routes, so all counts are a lower bound.

**Designed-only model on 18 nights** (`gravity_model_comparison.csv`, `zone_excess_over_design.csv`; the 12-night versions are kept as `*_13to24.csv`). Same model as section 8: 37,398 inter-zonal trips between 125 zones of 500 m, fitted on 13–16 Dec. Share explained on held-out nights by the designed land use: 75% (17–20 Dec), 68% (23–24 Dec) and 72% (25–30 Dec), against 51%, 47% and 49% for distance alone; adding VCR-run buildings gives 77%, 69% and 73%. 15 zones are above design (lower 95% bound over 1.25) and take 38% of arrivals against 17% expected; all five gang bases are among them (Paulownia Crane 10.0×, Foxy Tempest 7.1×, SHENRIR 4.5×, Capella 1.6×, Snow Rabbit 1.5×). VCR-run buildings are still defined from 13–20 Dec stops.
