# VCR STORY trips and OD matrices, 13–24 Dec 2026

Every player's movement in FollowBoard's archive cut into trips between stops, with each trip's route snapped to FollowBoard's road network, and trips counted between 500 m zones.

![Road link loads and desire lines](../road_link_loads.png)

Trips using each road, the 30 busiest zone pairs and the gang bases, 13–24 Dec. Right: trip length on the road by role, and the busiest zone pairs.

## Definitions

- **Stop:** staying within 40 m for 2 minutes or more. **Trip:** 100 m or more of movement between two consecutive stops. Same rules as the player maps (Kuzuha 126 trips, Koyanagi Rou 111: both match).
- **Route:** each position step (about every 12 s) snapped to FollowBoard's road mask with FollowBoard's own rules; steps of 8 m/s or more follow roads, on-foot steps of 60 m or more are snapped more loosely.
- **Zones:** a 500 m grid in game metres (`zone` = x_y grid index). Names come from group bases inside the zone (most members first), then FollowBoard labels nearest the zone's trip ends.
- **Flags:** `teleport` = the trip contains a jump faster than 80 m/s (respawn, hospital, admin move); left out of the OD tables and road loads. `gap` = the record pauses for over 60 s inside the trip; its ends are kept, but the paused part of the route is missing. `thin_night` = 21 or 22 Dec, when only 23 and 16 streamers were tracked (23 and 24 Dec are full nights again).

## Headline numbers

- 38,279 trips between 51,904 stops; 1,614 with a teleport, 18,436 with a pause, 18,229 clean.
- 36,665 trips in the OD tables, over 106 zones and 1,643 zone pairs; 33.6% stay inside one zone.
- Median clean trip: 0.89 km on the road, 1.8 minutes; median detour (road ÷ straight line between the two stops) 1.63.
- Median 3.9 trips per visible hour per player-night.
- By role (clean trips): median road length mechanics 0.61 km, businesses 0.83 km, police 0.84 km, gang members 0.94 km, ems 1.11 km, unlabelled 1.15 km.
- Busiest zone pair: Card shop · Legion Square ↔ Police · Restaurants, 1,544 trips. The 30 busiest pairs hold 47% of trips between zones.

## Files

- `trips.csv`: one row per trip: player, night, role, gang, start and end time (JST), origin and destination point (game metres), zones and names, road length, straight length, straight-step length, detour, mode, flags.
- `od_by_player.csv`: trips per player and night, origin zone → destination zone (teleports left out).
- `od_matrix_all.csv`, `od_by_role.csv`, `od_by_gang.csv`: the same summed over everyone, by role, and by gang. Long format (origin, destination, trips); pivot to a square matrix if needed.
- `zones.csv`: zone id, grid index, centre (metres and map pixels), trip-end centroid, name and number of trip ends.
- `trip_stats_by_role.csv`, `top_od_pairs_by_role.csv`: the summaries above.

## Limits

- Positions exist only while a streamer was live and archived. Half the trips (48%) contain a pause over 60 s in the record (median longest pause 144 s), so their routes and road lengths are incomplete.
- Snapped routes are 21% longer than the straight steps between position points. The plan's check expected under 15%. About half the steps stay straight under FollowBoard's rule; the snapped half are the steps that cut across blocks (turning corners), with a median of 1.21 × the straight step. So the extra length is mostly real road geometry, plus some staircase effect from the pixel grid.
- 500 m grid lines can split one place: the police station sits on the line between "Card shop · Legion Square" and "Police · Restaurants", so many police trips between those two zones are short moves around the station. Use the trip coordinates for place-level work.
- Roles are each night's FollowBoard label; "unlabelled" players had no label that night.
