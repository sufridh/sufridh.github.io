# Methods, literature and limits

How this study was set up, what earlier research it builds on, how each result on this site was computed, which hypotheses have been tested so far, and what the data cannot show.

**Status.** This is a personal, exploratory study and it is not peer reviewed. The definitions were fixed during a pilot on 13–16 Dec, and the results below use all eighteen nights in FollowBoard's archive (13–30 Dec), the whole event. No night was set aside beforehand as a test set, except where a model is fitted on some nights and checked on later ones (section 4.7). Read the results as patterns to test further, not as confirmed findings.

## 1. Research questions and hypotheses

The study treats VCR STORY's streamers the way an urban researcher treats GPS traces from a city's residents. It asks three questions.

- **RQ1.** How do players' activity spaces shape who meets whom, within and between factions?

- **RQ2.** Do players who host many meetings, or who sit between groups in the meeting network, hold more power?

- **RQ3.** Did movement and meeting patterns change after the gang leadership lottery of 15 December?

A hypothesis counts as unsupported if its estimate has the wrong sign or its 95% interval includes no effect. The table gives each hypothesis and where it stands now.

| Hypothesis | What it predicts | Status | Result so far |
|---|---|---|---|
| H1a | Ties within a faction are stronger than where and when its members go would produce on their own. | Partly tested | Players were near each other 1.57–3.12 times as much as the time-shifted baseline gives, on every night. The same-faction share beat the place-and-hour baseline by at most 3 points and was not above it on 7 of the 16 main nights; on the best-tracked player-nights it was not above it on any night. So most same-faction contact comes from sharing workplaces and bases. |
| H1b | Meetings between factions are more frequent in contested areas than in a faction's core area, given that both are present. | Not tested | Turf maps and shared core land exist (section 4.8), but the encounter model per cell and hour has not been fitted. One related pattern: Capella and SHENRIR met 14% less often than their places and hours predict. |
| H1c | Overlap of two players' activity spaces on one day predicts a new tie the next day, beyond faction and earlier ties. | Not tested | Activity spaces are computed, but the dyad-level model has not been fitted. |
| H1d | Pairs with an earlier tie meet sooner and more often; for strangers, each meeting raises the chance of meeting again. | Partly tested | Over the eighteen nights, pairs that met four or more times met again the next day 53–83% of the time, against 6–15% for pairs that did not meet. Faction and workplace are not controlled yet, and the relational event model has not been fitted. |
| H2 | Betweenness and hosting share on one day go with more outcome-based power the next day, allowing for role, audience size and visibility. | Not tested | Betweenness is computed for all 268 players, but it rises with hours visible (ρ = 0.53). Outcome-based power has not been coded yet. |
| H3 | Reserved: defined only if a clear shift in power happens during the event. | Reserved | The 15 Dec lottery was described, not tested: gang members' same-group meeting share went from 0.16 to 0.55 (0.13 to 0.49 on the best-tracked player-nights). Gang labels were remade that night, so part of that jump comes from the new definitions. |

Some analyses on this site go beyond the original framework: the trip and road analysis, the traced land-use map, the model of how far trips follow the city's design, the nightly gang turf, and the link between police presence and hype moments. These were added during the work and are described as exploratory.

## 2. Literature review

How the papers were read: papers marked "(not read in full)" are cited from their abstract, a database record or a short summary. Their findings are not checked in detail. The others were read through a fetch tool's account of the full text (methods and results), not the text itself, so an exact figure from them should be checked in the paper before it is reused.

### 2.1 Virtual worlds as places to study social life

Researchers have long argued that online worlds can work as laboratories for social science, because every action leaves a record ([Bainbridge 2007](https://doi.org/10.1126/science.1146930) (not read in full)). The main caution comes from the "mapping principle": a pattern seen in a virtual world says something about offline life only if behaviour in one setting maps onto the other, and that has to be shown, not assumed ([Williams 2010](https://doi.org/10.1111/j.1468-2885.2010.01371.x) (not read in full)). Each game's rules also steer what players do and can confound a result, and players are not a random sample of people ([Ducheneaut 2009](https://doi.org/10.1007/978-1-84882-825-4_11) (not read in full)). Even so, large virtual societies have reproduced familiar economic and social patterns, such as macroeconomic behaviour ([Castronova et al. 2009](https://doi.org/10.1177/1461444809105346) (not read in full)) and networks of friendship, trade and enmity that each have their own structure ([Szell, Lambiotte & Thurner 2010](https://doi.org/10.1073/pnas.1004008107) (not read in full)). Online games can also act as "third places" for informal sociability ([Steinkuehler & Williams 2006](https://doi.org/10.1111/j.1083-6101.2006.00300.x) (not read in full)), though many players play near others rather than with them ([Ducheneaut et al. 2006](https://doi.org/10.1145/1124772.1124834) (not read in full)).

Closest to this study is work on movement inside virtual worlds. In the space game Pardus, players moved between sectors in short hops, kept returning to the same few places, and their movement was shaped by social and economic areas as well as by distance ([Szell et al. 2012](https://doi.org/10.1038/srep00457)). In Second Life, logs of 84,208 avatars sampled every 10 s showed that avatars gather at a few hotspots and that contacts there can last a long time ([Liang et al. 2009](https://doi.org/10.1007/s11042-009-0304-x); the preprint was read). Studies of World of Warcraft found that players spend most of their time in a few zones and hotspots ([Pittman & GauthierDickey 2007](https://doi.org/10.1145/1326257.1326262) (not read in full); [Miller & Crowcroft 2009](https://doi.org/10.1109/netgames.2009.5446226) (not read in full)), and that contact patterns follow the purpose of a place more than the world it is in ([Machado et al. 2010](https://doi.org/10.1007/978-3-642-11743-5_4) (not read in full)).

These worlds give players goals through game mechanics: quests, battles, trade. A roleplay server is different. The game supplies a city and very little else, and the social order, jobs and conflicts come from rules that players write and enforce. That makes it closer to a city whose residents produce their own institutions, which is the angle this study takes.

### 2.2 Livestreaming and GTA roleplay

Twitch streams have been described as virtual third places where communities form around a streamer and its chat ([Hamilton, Garretson & Kerne 2014](https://doi.org/10.1145/2556288.2557048) (not read in full); [Taylor 2018](https://doi.org/10.1515/9780691184975) (not read in full)). On GTA roleplay itself, the research found here is small and mostly qualitative. A study of the Brazilian server Cidade Alta, based on Twitch streams, press reports and the server's in-game news, describes a world of player jobs, strict rules and a demanding whitelist. It argues that being together with others was the main draw of its events, and that the server turned streamers into celebrities ([Moritzen & Ferreira 2022](https://doi.org/10.29146/ecops.v25i1.27863)). A German chapter treats streamed roleplay as mediatised theatre ([Krell & Herold 2025](https://doi.org/10.1007/978-3-658-46326-7_5) (not read in full)), and a recent paper places roleplay servers at the most institutionalised end of how GTA Online players build their own social order ([Burbach 2026](https://doi.org/10.56250/4147) (not read in full)). Work on finding exciting moments in live streams from viewers' collective chat behaviour ([Song, Park & Cha 2021](https://doi.org/10.1140/epjds/s13688-021-00295-6) (not read in full)) is close to what FollowBoard's hype marks do.

**Gap.** No study found in OpenAlex, Consensus or SciSpace measures where roleplayers actually are, who they meet, or how a roleplay city's space is used. This study adds that with position data.

### 2.3 Being in the same place, and social ties

Time geography holds that people's paths through space and time limit whom they can meet ([Hägerstrand 1970](https://doi.org/10.1111/j.1435-5597.1970.tb01464.x) (not read in full)). Data on co-presence have since been used to infer ties. In the Reality Mining study, phones logged nearby Bluetooth devices (about 5 m) every 5 minutes for 94 people over nine months. Being close outside work hours and off campus identified 95% of mutual friendships, while being close at work did not; people also misremembered how much time they spent near others ([Eagle, Pentland & Lazer 2009](https://doi.org/10.1073/pnas.0900282106)). In Flickr photos, the chance that two people were friends rose steeply with the number of distinct places and days on which both took photos, and a shuffled control removed the effect ([Crandall et al. 2010](https://doi.org/10.1073/pnas.1006155107)). Wearable sensors have measured face-to-face contact directly at a range of 1–2 m ([Cattuto et al. 2010](https://doi.org/10.1371/journal.pone.0011596) (not read in full)).

Two lessons carry over. First, repeated co-presence is a strong signal, which is why repeat meetings are tested (H1d). Second, much co-presence comes from shared workplaces rather than chosen ties, which is why each result is compared with a baseline that keeps places and hours (section 4.3). The finding that same-faction contact here is mostly explained by place matches the gap Eagle and colleagues found between work and off-hours proximity. Weak ties across groups matter for how information and opportunity spread ([Granovetter 1973](https://doi.org/10.1086/225469) (not read in full)).

### 2.4 Mobility and activity space

Large phone datasets show that each person's range, measured by radius of gyration, varies widely between people, and that people return to the same few places on daily cycles ([González, Hidalgo & Barabási 2008](https://doi.org/10.1038/nature06958)). Later work finds that mobility has nested scales ([Alessandretti, Aslak & Lehmann 2020](https://doi.org/10.1038/s41586-020-2909-1) (not read in full); review in [Barbosa et al. 2018](https://doi.org/10.1016/j.physrep.2018.01.001) (not read in full)). Who people are exposed to depends on where they go, not only where they live: in US cities, income segregation measured at the places people visit was linked to their mobility habits ([Moro et al. 2021](https://doi.org/10.1038/s41467-021-24899-8)). Activity spaces here use kernel home ranges from animal ecology ([Worton 1989](https://doi.org/10.2307/1938423) (not read in full)), their overlap uses the UDOI index ([Fieberg & Kochanny 2005](https://doi.org/10.2193/0022-541x%282005%2969%5B1346:qhotio%5D2.0.co;2) (not read in full)), and stops follow the stay-point idea of [Li et al. 2008](https://doi.org/10.1145/1463434.1463477) (not read in full). Any result tied to areas can change with the grid or zones chosen ([Fotheringham & Wong 1991](https://doi.org/10.1068/a231025) (not read in full)), and with which context is assumed to affect a person ([Kwan 2012](https://doi.org/10.1080/00045608.2012.687349) (not read in full)).

### 2.5 Territory, gangs and power

Gang territory has been modelled like animal territory. In Los Angeles's Hollenbeck area, a competition model built from gangs' activity centres placed boundaries between them, and violence clustered near those boundaries ([Brantingham et al. 2012](https://doi.org/10.1111/j.1745-9125.2012.00281.x)). In Chicago, gang murders formed a network in which killings were often answered in kind, and gangs with neighbouring turf were more likely to kill each other ([Papachristos 2009](https://doi.org/10.1086/597791)). Later work put rivalry networks and territory side by side ([Radil, Flint & Tita 2010](https://doi.org/10.1080/00045600903550428) (not read in full); [Tita & Radil 2011](https://doi.org/10.1007/s10940-011-9136-8) (not read in full)) and weighed geography against networks ([Papachristos, Hureau & Braga 2013](https://doi.org/10.1177/0003122413486800) (not read in full)). Conflict is thought to rise where rank between groups is unclear ([Gould 2003](https://doi.org/10.7208/chicago/9780226305516.001.0001) (not read in full)), and power in networks is often linked to brokerage, sitting between groups that are otherwise apart ([Burt 2004](https://doi.org/10.1086/421787) (not read in full)), measured by betweenness ([Freeman 1977](https://doi.org/10.2307/3033543) (not read in full)). The title's idea that space is produced by social practice comes from Lefebvre's *The Production of Space* (1991) (not read in full).

VCR's gangs are performed: streamers play them for an audience, under server rules. The territorial models above give expectations to compare against, such as shared edges, contested land and bases, but a match would not mean the same causes are at work.

### 2.6 Flows, gravity and designed land use

Trip counts between zones are modelled with gravity models, which can be derived from entropy maximisation ([Wilson 1967](https://doi.org/10.1016/0041-1647%2867%2990035-4) (not read in full)) and fitted as Poisson regressions ([Flowerdew & Aitkin 1982](https://doi.org/10.1111/j.1467-9787.1982.tb00744.x) (not read in full)). The radiation model offers an alternative without fitted distance terms ([Simini et al. 2012](https://doi.org/10.1038/nature10856) (not read in full)); it has not been tried here. Concentration of time in a few blocks is shown with a Lorenz curve ([Lorenz 1905](https://doi.org/10.1080/15225437.1905.10503443) (not read in full)). Land use is coded with the American Planning Association's Land-Based Classification Standards (LBCS).

## 3. Data

- **Positions.** FollowBoard's public archive for VCR STORY 2026 gives each live streamer's in-game position about every 12 s, from 16:30 or 18:00 to 03:00 JST. Over 13–30 Dec, the whole event, this is 3,781,873 positions from 268 players. On 21–22 Dec FollowBoard tracked few streamers, so those nights are thin and are left out of the trip models.

- **Who is visible.** A position exists only while a streamer was live and archived. In the pilot, police were visible for 68–74% of busy time at the median, EMS for 65–83% and crews for 44–61%.

- **Groups.** Factions are FollowBoard's daily labels, captured when each day's archive was built, so they can lag changes in the game. Gang labels were remade on 15 Dec.

- **Hype moments.** FollowBoard marks times when several streamers' chats spiked together: 895 moments matched to positions on 16–20 and 23–30 Dec.

- **Heists.** Outcomes for 16 heists on 16–19 Dec come from an unofficial fan record kept by @Sanzou3506.

- **Map.** FollowBoard's display map (3,145 × 4,096 px, about 3 m per pixel), used with permission. Map image © Rockstar Games. Building and service locations from public FiveM configuration files. No Rockstar game files were extracted.

## 4. Methods

### 4.1 Positions, distance and speed

Positions are put on a 15 s grid for meetings and turf. Distance is summed between consecutive positions up to 60 s apart. Jumps faster than 75 m/s are treated as teleports or respawns and dropped. Speeds are averages over 8 to 20 s.

### 4.2 Meetings

A meeting is two players within 10 m of each other for 2 minutes or more, with gaps of up to 60 s bridged. Over the eighteen nights there are 69,440 meetings. Being close does not prove that two players talked; a video check is set up (section 5).

### 4.3 Chance baselines

Each "more than chance" result is compared with 1,000 shuffled versions of the data.

- **Time-shifted.** Each player's whole track is moved in time by at least 30 minutes, wrapping around the night. Each person keeps their own places and rhythm, but the timing between people is broken. This tests whether people are together at the same moments more than their separate routines would give.

- **Place and hour.** People are swapped among those in the same 100 m block in the same clock hour. This keeps where and when everyone was and tests whether who meets whom goes beyond that.

With 1,000 runs, the smallest possible p-value is 0.001.

### 4.4 Meeting network and brokerage

Players are nodes and meetings are ties, weighted by the number of meetings. Betweenness is computed with distance = 1 / meetings, normalised and shown as a percentage ([Brandes 2001](https://doi.org/10.1080/0022250x.2001.9990249) (not read in full)). The 13–30 Dec network has 268 nodes, 16,354 pairs and a density of 0.46. Outside share is the share of a player's meetings with people from other groups. Repeat meetings are counted as the chance of meeting on the next day, by how often a pair met on the day before.

### 4.5 Activity space and range

Radius of gyration is the spread of a player's positions around their average position over one day. Median values: crews 1,115 m, police 906 m, businesses 751 m, EMS 702 m, mechanics 534 m. Kernel activity spaces (95% range and 50% core) are computed on a 50 m grid. Hotspots are found with the Gi* statistic on 100 m cells ([Getis & Ord 1992](https://doi.org/10.1111/j.1538-4632.1992.tb00261.x) (not read in full)).

### 4.6 Trips and roads

A stop is staying within 40 m for 2 minutes or more, and a trip is 100 m or more of movement between two stops. The framework had planned 50 m and 5 minutes, after [Li et al. 2008](https://doi.org/10.1145/1463434.1463477) (not read in full); shorter stops were used because many roleplay scenes are brief. There are 62,428 trips, 3,658 of which contain a teleport and are left out of the counts. The median trip is 0.84 km and 36% start and end in the same 500 m zone. Trip ends are counted in 500 m zones. Each trip is matched to the road network traced from the map (4,558 segments between 3,208 junctions), and 62,077 trips were matched. Road use is compared with each segment's position in the network by rank correlation. Trips that cross a pause in a stream keep their start and end, but part of the route is missing.

### 4.7 Land use and the design model

Land cover is classified from the map's legend colours and traced into shapes. A check of 400 points (40 per class) found 94.5% agreement. Each of the 1,717 buildings gets an LBCS use from the first source that applies: a VCR group that runs it (64 buildings, from where groups stop), an in-game service nearby, a named site, or the building's form. Planning blocks are the areas enclosed by roads, rail and water.

The design model asks how much of where players go follows the city as designed. It is a Poisson gravity model of 37,398 trips between 125 zones of 500 m, with an effect for each origin, log distance, and destination pull from the designed land use only (in-game services, named sites and building form, with VCR use left out). It is fitted on 13–16 Dec and tested on 17–20, 23–24 and 25–30 Dec. The share explained is 1 − deviance ÷ deviance of an origin-only model. On new nights the designed land use explains 75%, 68% and 72%, against 51%, 47% and 49% for distance alone; adding VCR-run buildings raises this to 77%, 69% and 73%. Each zone's arrivals divided by the arrivals predicted from design give its excess, with 95% intervals from 200 resamples of player-nights; a zone counts as above design when the lower bound exceeds 1.25. Fifteen zones are above design and take 38% of arrivals against 17% expected. All five gang bases are in them.

### 4.8 Gang turf

For each gang and night, members' positions on 15 s snapshots are counted on a 50 m grid and smoothed with a Gaussian kernel (sigma 100 m). The core is the densest set of cells holding 50% of the total. A gang counts on nights with 3 or more members on the map. A gang's base is the 100 m cell where its members were most often over 15–20 Dec. Gang core land fell from 1.97 km² on 15 Dec to 1.00 km² on 18 Dec, then was 1.22–1.63 km² a night on 23–30 Dec. Each night, 14–34% of it lay in two or more gangs' cores.

### 4.9 Lottery night

Player-days with at least one visible hour on 13–14 Dec are compared with 15–30 Dec by Mann–Whitney U tests. This is descriptive: there are only two nights before the lottery, and the gang labels changed that night.

### 4.10 Heists and hype

Heists were found from positions: a gang's members gathering at the jewellery store or Union Depository while police converged on it, 16–19 Dec. Each hype moment is matched to everyone's positions on a 15 s grid at that minute. For gang members, the chance of being part of a hype moment is compared by the number of police within 150 m, using an odds ratio between members at the same moment. With four or more police nearby the odds ratio is 2.17 (95% interval 1.85–2.53); it is 1.87 (1.32–2.56) on 23–24 Dec and 2.09 (1.70–2.58) on 25–30 Dec. With three or more gang-mates nearby it is 0.87 (0.77–0.97).

## 5. Checks and robustness

| Check | Plan | Status |
|---|---|---|
| Meetings vs video | 150 clips coded blind: 100 meetings and 50 near misses. Targets: at least 70% of meetings show interaction, under 30% of near misses do, and agreement between coders of κ ≥ 0.70 ([Cohen 1960](https://doi.org/10.1177/001316446002000104) (not read in full)). | Set up, not coded |
| Position error | FollowBoard positions within 25 m of the position seen on stream. | Not done |
| Land-cover tracing | 400 check points, 40 per class. | Done: 94.5% |
| Design model on new nights | Fit on 13–16 Dec, test on 17–20, 23–24 and 25–30 Dec. | Done |
| Zone size | Design excess with 250 m, 500 m and 1 km zones and with planning blocks. The gang-base excess holds at 250 m, 500 m and in blocks, and fades at 1 km. | Done |
| Tracking gaps | The main results rerun on player-nights with under 30% and under 20% of tracked time in gaps over 60 s (1,784 and 894 of 3,205). Contact above chance holds (1.40–3.16×), repeat meetings hold (4+ meetings: 50–100% next day, against 8–34%), the lottery jump holds but is smaller (0.13 → 0.49), and the busiest zone pairs stay the same (Spearman 0.95). The small same-group excess over the place-and-hour baseline disappears. | Done |
| Meeting thresholds | 5, 10 and 25 m; 1, 2 and 5 minutes. | Not done |
| Grid size, HQs, visibility | 50, 100 and 200 m grids; HQ cells removed; well-visible players only; top 10% of streamers removed. | Not done |
| Many tests | False discovery rate control across hypotheses ([Benjamini & Hochberg 1995](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x) (not read in full)). | Not applied yet |
| Planned models | Negative binomial model per cell and hour (H1b); stochastic actor-oriented models ([Snijders et al. 2010](https://doi.org/10.1016/j.socnet.2009.02.004) (not read in full)) and relational event models ([Butts 2008](https://doi.org/10.1111/j.1467-9531.2008.00203.x) (not read in full)) for H1c–H1d; mixed model for H2; Moran's I on residuals. | Not done |

## 6. Limitations and threats to validity

- **Only streamers are seen.** Players who do not stream, and streamers while offline, are invisible. Meetings with them are missed, and groups with fewer streamers look less social and smaller.

- **Visibility differs by role.** Police and EMS are visible more of the time than crews. Brokerage rises with hours visible (ρ = 0.53), so some of it is exposure. Exposure is not yet adjusted for.

- **Close is not the same as interacting.** Until the video check is done, a meeting means being within 10 m for 2 minutes.

- **No pre-registered test set.** The definitions came from the pilot and all nights were then used, so most results are exploratory. The design model is the exception, with fitting and testing on different nights.

- **Labels and lottery.** Faction labels can lag the game, and the gang labels changed on 15 Dec. The lottery comparison has only two nights before it.

- **Thin and uneven nights.** 16 Dec was shorter, and 21–22 Dec tracked few players.
- **Tracking gaps.** FollowBoard logs a streamer about every 12 s, but at the median 28% of a player-night's tracked time sits in gaps over 60 s, and 47% of trips cross such a gap. Meetings in a gap are missed, and routes and road counts are lower bounds. The main results hold on the best-tracked player-nights (section 5).

- **Circularity.** VCR-run buildings are defined from the same stops that make the trips. The designed-only model avoids this, but the VCR terms are descriptive.

- **Map tracing.** Joined buildings are drawn as one block, there are no heights, and uses from building form (most buildings) are guesses.

- **Hype and heists.** Hype marks chat activity, not what happened in the game, and busy places have more streamers and so more chances of a hype moment. Heist outcomes come from a fan record.

- **Scale and context.** Results tied to grids or zones can change with their size, and only the zone-size check has been run.

- **A performed city.** VCR is improvised theatre for an audience, played under server rules. By the mapping principle, its patterns cannot be read as patterns of real cities without evidence that they map across. They describe how a roleplay community uses a shared virtual city.

## 7. Ethics and data use

- The data are public broadcasts as archived by FollowBoard, which gave permission to use its data and map. Players appear by their streamer or character names, as FollowBoard shows them.

- Results are about characters and groups inside the game, not about the people who play them.

- No stream recordings were downloaded. The video check links to the public recordings at set times. X (Twitter) was not scraped.

- The key that says which video clips are meetings is kept out of the public repository and unopened until coding is done.

- Map image © Rockstar Games, redrawn by FollowBoard and used with permission. No Rockstar game files were extracted.

## 8. References

"(not read in full)" marks works cited from an abstract, database record or short summary.

- Alessandretti L, Aslak U, Lehmann S (2020). The scales of human mobility. *Nature*. [doi:10.1038/s41586-020-2909-1](https://doi.org/10.1038/s41586-020-2909-1) (not read in full)

- Bainbridge WS (2007). The scientific research potential of virtual worlds. *Science*. [doi:10.1126/science.1146930](https://doi.org/10.1126/science.1146930) (not read in full)

- Barbosa H et al. (2018). Human mobility: models and applications. *Physics Reports*. [doi:10.1016/j.physrep.2018.01.001](https://doi.org/10.1016/j.physrep.2018.01.001) (not read in full)

- Benjamini Y, Hochberg Y (1995). Controlling the false discovery rate. *J R Stat Soc B*. [doi:10.1111/j.2517-6161.1995.tb02031.x](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x) (not read in full)

- Brandes U (2001). A faster algorithm for betweenness centrality. *J Math Sociol*. [doi:10.1080/0022250x.2001.9990249](https://doi.org/10.1080/0022250x.2001.9990249) (not read in full)

- Brantingham PJ, Tita GE, Short MB, Reid SE (2012). The ecology of gang territorial boundaries. *Criminology*. [doi:10.1111/j.1745-9125.2012.00281.x](https://doi.org/10.1111/j.1745-9125.2012.00281.x)

- Burbach J (2026). Soziale Aneignung in offenen digitalen Spielräumen. *IU Discussion Papers*. [doi:10.56250/4147](https://doi.org/10.56250/4147) (not read in full)

- Burt RS (2004). Structural holes and good ideas. *Am J Sociol*. [doi:10.1086/421787](https://doi.org/10.1086/421787) (not read in full)

- Butts CT (2008). A relational event framework for social action. *Sociol Methodol*. [doi:10.1111/j.1467-9531.2008.00203.x](https://doi.org/10.1111/j.1467-9531.2008.00203.x) (not read in full)

- Castronova E et al. (2009). As real as real? Macroeconomic behavior in a large-scale virtual world. *New Media & Society*. [doi:10.1177/1461444809105346](https://doi.org/10.1177/1461444809105346) (not read in full)

- Cattuto C et al. (2010). Dynamics of person-to-person interactions from distributed RFID sensor networks. *PLoS ONE*. [doi:10.1371/journal.pone.0011596](https://doi.org/10.1371/journal.pone.0011596) (not read in full)

- Cohen J (1960). A coefficient of agreement for nominal scales. *Educ Psychol Meas*. [doi:10.1177/001316446002000104](https://doi.org/10.1177/001316446002000104) (not read in full)

- Crandall DJ et al. (2010). Inferring social ties from geographic coincidences. *PNAS*. [doi:10.1073/pnas.1006155107](https://doi.org/10.1073/pnas.1006155107)

- Ducheneaut N (2009). Massively multiplayer online games as living laboratories: opportunities and pitfalls. In *Online Worlds*, Springer. [doi:10.1007/978-1-84882-825-4_11](https://doi.org/10.1007/978-1-84882-825-4_11) (not read in full)

- Ducheneaut N, Yee N, Nickell E, Moore RJ (2006). "Alone together?" Exploring the social dynamics of massively multiplayer online games. *CHI*. [doi:10.1145/1124772.1124834](https://doi.org/10.1145/1124772.1124834) (not read in full)

- Eagle N, Pentland A, Lazer D (2009). Inferring friendship network structure by using mobile phone data. *PNAS*. [doi:10.1073/pnas.0900282106](https://doi.org/10.1073/pnas.0900282106)

- Fieberg J, Kochanny CO (2005). Quantifying home-range overlap: the importance of the utilization distribution. *J Wildl Manage*. [doi:10.2193/0022-541X(2005)69[1346:QHOTIO]2.0.CO;2](https://doi.org/10.2193/0022-541x%282005%2969%5B1346:qhotio%5D2.0.co;2) (not read in full)

- Flowerdew R, Aitkin M (1982). A method of fitting the gravity model based on the Poisson distribution. *J Reg Sci*. [doi:10.1111/j.1467-9787.1982.tb00744.x](https://doi.org/10.1111/j.1467-9787.1982.tb00744.x) (not read in full)

- Fotheringham AS, Wong DWS (1991). The modifiable areal unit problem in multivariate statistical analysis. *Environ Plan A*. [doi:10.1068/a231025](https://doi.org/10.1068/a231025) (not read in full)

- Freeman LC (1977). A set of measures of centrality based on betweenness. *Sociometry*. [doi:10.2307/3033543](https://doi.org/10.2307/3033543) (not read in full)

- Getis A, Ord JK (1992). The analysis of spatial association by use of distance statistics. *Geogr Anal*. [doi:10.1111/j.1538-4632.1992.tb00261.x](https://doi.org/10.1111/j.1538-4632.1992.tb00261.x) (not read in full)

- González MC, Hidalgo CA, Barabási A-L (2008). Understanding individual human mobility patterns. *Nature*. [doi:10.1038/nature06958](https://doi.org/10.1038/nature06958)

- Gould RV (2003). *Collision of Wills: How Ambiguity about Social Rank Breeds Conflict*. University of Chicago Press. [doi:10.7208/chicago/9780226305516.001.0001](https://doi.org/10.7208/chicago/9780226305516.001.0001) (not read in full)

- Granovetter MS (1973). The strength of weak ties. *Am J Sociol*. [doi:10.1086/225469](https://doi.org/10.1086/225469) (not read in full)

- Hägerstrand T (1970). What about people in regional science? *Pap Reg Sci Assoc*. [doi:10.1111/j.1435-5597.1970.tb01464.x](https://doi.org/10.1111/j.1435-5597.1970.tb01464.x) (not read in full)

- Hamilton WA, Garretson O, Kerne A (2014). Streaming on Twitch: fostering participatory communities of play within live mixed media. *CHI*. [doi:10.1145/2556288.2557048](https://doi.org/10.1145/2556288.2557048) (not read in full)

- Krell F, Herold M (2025). +1 RP: Mediatisierte Theatralität in Livestreaming-Rollenspielen. In *Filmische Dokumentarismen*, Springer VS. [doi:10.1007/978-3-658-46326-7_5](https://doi.org/10.1007/978-3-658-46326-7_5) (not read in full)

- Kwan M-P (2012). The uncertain geographic context problem. *Ann Assoc Am Geogr*. [doi:10.1080/00045608.2012.687349](https://doi.org/10.1080/00045608.2012.687349) (not read in full)

- Lefebvre H (1991). *The Production of Space*. Blackwell. (not read in full)

- Li Q et al. (2008). Mining user similarity based on location history. *ACM SIGSPATIAL GIS*. [doi:10.1145/1463434.1463477](https://doi.org/10.1145/1463434.1463477) (not read in full)

- Liang H, De Silva RN, Ooi WT, Motani M (2009). Avatar mobility in user-created networked virtual worlds: measurements, analysis, and implications. *Multimed Tools Appl*. [doi:10.1007/s11042-009-0304-x](https://doi.org/10.1007/s11042-009-0304-x) (preprint read)

- Lorenz MO (1905). Methods of measuring the concentration of wealth. *Publ Am Stat Assoc*. [doi:10.1080/15225437.1905.10503443](https://doi.org/10.1080/15225437.1905.10503443) (not read in full)

- Machado FVK, Santos M, Almeida VAF, Guedes DO (2010). Characterizing mobility and contact networks in virtual worlds. In *Facets of Virtual Environments*, Springer. [doi:10.1007/978-3-642-11743-5_4](https://doi.org/10.1007/978-3-642-11743-5_4) (not read in full)

- Miller JL, Crowcroft J (2009). Avatar movement in World of Warcraft battlegrounds. *NetGames*. [doi:10.1109/netgames.2009.5446226](https://doi.org/10.1109/netgames.2009.5446226) (not read in full)

- Moritzen K, Ferreira EM (2022). "Salve o teu carnaval": cena gamer, GTA Roleplay e o carnaval do Cidade Alta. *Revista ECO-Pós*. [doi:10.29146/ecops.v25i1.27863](https://doi.org/10.29146/ecops.v25i1.27863)

- Moro E, Calacci D, Dong X, Pentland A (2021). Mobility patterns are associated with experienced income segregation in large US cities. *Nat Commun*. [doi:10.1038/s41467-021-24899-8](https://doi.org/10.1038/s41467-021-24899-8)

- Papachristos AV (2009). Murder by structure: dominance relations and the social structure of gang homicide. *Am J Sociol*. [doi:10.1086/597791](https://doi.org/10.1086/597791)

- Papachristos AV, Hureau DM, Braga AA (2013). The corner and the crew: the influence of geography and social networks on gang violence. *Am Sociol Rev*. [doi:10.1177/0003122413486800](https://doi.org/10.1177/0003122413486800) (not read in full)

- Pittman D, GauthierDickey C (2007). A measurement study of virtual populations in massively multiplayer online games. *NetGames*. [doi:10.1145/1326257.1326262](https://doi.org/10.1145/1326257.1326262) (not read in full)

- Radil SM, Flint C, Tita GE (2010). Spatializing social networks: using social network analysis to investigate geographies of gang rivalry, territoriality, and violence in Los Angeles. *Ann Assoc Am Geogr*. [doi:10.1080/00045600903550428](https://doi.org/10.1080/00045600903550428) (not read in full)

- Simini F, González MC, Maritan A, Barabási A-L (2012). A universal model for mobility and migration patterns. *Nature*. [doi:10.1038/nature10856](https://doi.org/10.1038/nature10856) (not read in full)

- Snijders TAB, van de Bunt GG, Steglich CEG (2010). Introduction to stochastic actor-based models for network dynamics. *Social Networks*. [doi:10.1016/j.socnet.2009.02.004](https://doi.org/10.1016/j.socnet.2009.02.004) (not read in full)

- Song H, Park K, Cha M (2021). Finding epic moments in live content through deep learning on collective decisions. *EPJ Data Sci*. [doi:10.1140/epjds/s13688-021-00295-6](https://doi.org/10.1140/epjds/s13688-021-00295-6) (not read in full)

- Steinkuehler CA, Williams D (2006). Where everybody knows your (screen) name: online games as "third places". *J Comput-Mediat Commun*. [doi:10.1111/j.1083-6101.2006.00300.x](https://doi.org/10.1111/j.1083-6101.2006.00300.x) (not read in full)

- Szell M, Lambiotte R, Thurner S (2010). Multirelational organization of large-scale social networks in an online world. *PNAS*. [doi:10.1073/pnas.1004008107](https://doi.org/10.1073/pnas.1004008107) (not read in full)

- Szell M, Sinatra R, Petri G, Thurner S, Latora V (2012). Understanding mobility in a social petri dish. *Sci Rep*. [doi:10.1038/srep00457](https://doi.org/10.1038/srep00457)

- Taylor TL (2018). *Watch Me Play: Twitch and the Rise of Game Live Streaming*. Princeton University Press. [doi:10.1515/9780691184975](https://doi.org/10.1515/9780691184975) (not read in full)

- Tita GE, Radil SM (2011). Spatializing the social networks of gangs to explore patterns of violence. *J Quant Criminol*. [doi:10.1007/s10940-011-9136-8](https://doi.org/10.1007/s10940-011-9136-8) (not read in full)

- Williams D (2010). The mapping principle, and a research framework for virtual worlds. *Commun Theory*. [doi:10.1111/j.1468-2885.2010.01371.x](https://doi.org/10.1111/j.1468-2885.2010.01371.x) (not read in full)

- Wilson AG (1967). A statistical theory of spatial distribution models. *Transportation Research*. [doi:10.1016/0041-1647(67)90035-4](https://doi.org/10.1016/0041-1647%2867%2990035-4) (not read in full)

- Worton BJ (1989). Kernel methods for estimating the utilization distribution in home-range studies. *Ecology*. [doi:10.2307/1938423](https://doi.org/10.2307/1938423) (not read in full)

Data sources: FollowBoard, VCR STORY 2026 map and factions (followboard.jp/events/vcr-story-2026); cf-room.com/vcr-story; American Planning Association, Land-Based Classification Standards. Literature found with OpenAlex, Consensus and SciSpace on 25 Dec 2026; every DOI above was checked against OpenAlex.
