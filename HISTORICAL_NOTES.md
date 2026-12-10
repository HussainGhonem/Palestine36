# Palestine 1936: historical notes, sources, and review plan

## Scope and current review status

This register describes the historical claims and modeling choices currently visible in the game. It is a research aid, not a completed scholarly audit. No historian or subject-matter expert has reviewed this build yet. Every claim below should be checked against the cited primary material and specialist scholarship before the project describes it as verified.

The game begins on 25 April 1936, six days after the general strike began. Its opening depicts the Arab Higher Committee as established later in April. The historical baseline is not a simulation of a sovereign Palestinian government: Palestine was under British Mandate rule. Player-controlled decisions, event chains, scores, and outcomes after the opening are game constructions. Any uprising, change in sovereignty, interim administration, or alternate outcome must be labeled **alternate history**.

The playable campaign runs through a fixed review date in August 1937 so it can show both the Peel Commission inquiry and report. The Commission arrived on 11 November 1936; its first session was held on 12 November. The report was issued in July 1937 (published 7 July in the cited chronology). The historical milestones are dated baseline items; campaign choices around them are fictional responses.

## Source register

### Primary and near-contemporary sources

1. **League of Nations, _Mandate for Palestine_ (1922), approved 24 July 1922.** Primary legal text defining the Mandate framework and British authority. Consult the League of Nations Treaty Series / UNISPAL text. Relevant to the distinction between political organizations and governmental authority; it does not validate the game's invented governing metrics.
2. **Government of Palestine, _A Survey of Palestine_ (1946), prepared for the Anglo-American Committee of Inquiry.** Near-contemporary official reference with historical, administrative, demographic, and economic material. Use the relevant chapters and statistical tables, with attention to dates, units, territorial coverage, and the report's institutional perspective. This is later than 1936 and is not itself proof of 1936 borders or values.
3. **Government of Palestine, _Report by His Majesty's Government on the Administration of Palestine and Trans-Jordan_ (annual reports, including 1936).** Official administrative record useful for dates, public administration, security, trade, and Mandate policy. The report reflects the mandatory government's point of view and should be compared with other records.
4. **British Colonial Office and Palestine administration records, 1936 onward (The National Archives, UK; CO 733 and related series).** Primary correspondence, reports, and district records. File-level references must be added for each event claim; series-level citations alone are insufficient.
5. **League of Nations, _Statistical Year-Book_ and official Palestine statistical abstracts for the relevant years.** Primary/official tables for currency, population, trade, prices, and public finance. Verify table definitions and convert units explicitly before using any figure.
6. **Contemporary Arabic and Hebrew newspapers and organizational records** (including _Filastin_, _al-Difa‘_, _Haaretz_, and records of the Arab Higher Committee, Jewish Agency, labor organizations, and local committees). Use dated issues or archival catalogue records for claims about public debate and organizational action. Newspapers have political and editorial positions; identify them in citations.
7. **Map source currently used in the interface:** Wikimedia Commons, “Map of Mandatory Palestine in 1946 with districts, cities and towns” (SVG). This supplies a 1946 outline/map reference only. It does not verify 1936 district borders. Record the map author, underlying source, license, and exact file revision in the asset credits before release.
8. **League of Nations, _Report of the Palestine Royal Commission_ (Cmd. 5479, July 1937), summary distributed 30 November 1937.** Primary source for the Commission's own terms of reference, analysis, and recommendations. It is an official British commission report and must be paired with Palestinian and Jewish testimony and scholarship; it is not neutral narration. Digital copy: https://unispal.un.org/pdfs/08E38A718201458B052565700072B358.pdf.
9. **PalQuest, Interactive Encyclopedia of the Palestine Question, overall chronology.** Secondary reference chronology listing the Commission inquiry (11 November 1936–24 January 1937) and report (7 July 1937); use as a guide to primary records, not as a replacement for them. https://www.palquest.org/en/overallchronology-grid?nid=9721.
10. **Government of Palestine, _Report by His Majesty's Government on the Administration of Palestine and Trans-Jordan for 1936_ (Cmd. 5513, 1937), section “Public Security.”** Official contemporary report states that the Arab Higher Committee was established on 25 April. Use with Palestinian political records and scholarship because the colonial administration's account reflects its institutional perspective. Digital scan: https://israeled.org/wp-content/uploads/2014/10/1936-LON.pdf.

### Secondary scholarship for cross-checking

8. **Ted Swedenburg, _Memories of Revolt: The 1936–1939 Rebellion and the Palestinian National Past_ (University of Minnesota Press, 1995).** Social history and memory of the revolt; useful for rural participation and narrative balance.
9. **Matthew Hughes, _Britain's Pacification of Palestine: The British Army, the Colonial State, and the Arab Revolt, 1936–1939_ (Cambridge University Press, 2019).** Specialist study of British military and coercive policy; use alongside Palestinian accounts and sources.
10. **Waleed Khalidi, ed., _All That Remains: The Palestinian Villages Occupied and Depopulated by Israel in 1948_ (Institute for Palestine Studies, 1992).** Useful for village names and later geography, but not a substitute for 1936 administrative boundary records.
11. **Yehoshua Porath, _The Palestinian Arab National Movement, 1929–1939: From Riots to Rebellion_ (Frank Cass, 1977).** Political organizations and leadership; compare with newer scholarship and contemporary Arabic sources.
12. **Government of Palestine, _A Survey of Palestine_ (1946), and the official 1936 annual report** should be triangulated with published economic histories and original statistical tables before any numeric historical claim is made. The current project has no claim-level citations for its starting GDP, budget, population weights, poll scores, or resource outputs.

These sources are starting points. Page, chapter, table, archive-folio, issue/date, and stable catalogue or digital links still need to be attached to each claim in the ledger below. Do not treat a bibliography entry as proof of every fact in the game.

## Claim and mechanic ledger

| In-game claim or system | Current implementation / claim | Evidence status and next check |
|---|---|---|
| Opening date | 25 April 1936 (`gameState.js`) | A contemporary 1936 administration report dates the strike to 19 April and committee establishment to 25 April. Compare the report with Arab Higher Committee records, contemporary press, and scholarship; add page/issue citations. |
| Peel Commission | Arrived 11 November 1936; first session 12 November; inquiry concluded 24 January 1937; report published 7 July 1937 | The Commission report verifies it was appointed in August 1936 and gives its terms of reference, but the exact arrival/session/inquiry-close/report-publication dates still require a precise primary press/administrative citation. The chronology above is a secondary date guide. |
| Arab Higher Committee | Opening headline says it was formed later in April | Verify exact formation date, membership, and remit from contemporary records and Porath/Khalidi; avoid treating it as a state cabinet. |
| British Mandate | Note says British authorities retained governmental and security powers | Check against the 1922 Mandate text and 1936 annual report; distinguish formal authority from local political influence. |
| Historical map | 1946 Palestine outline is used with eight named/simplified gameplay districts | **Not verified for 1936.** Compare 1936 Palestine Government administrative maps, district/subdistrict lists, municipal boundaries, and gazette notices. Publish an overlay and list every mismatch before calling borders verified. The eight groupings (Galilee, Acre, Jerusalem, Haifa, Gaza, Nablus, Jaffa, Hebron) are gameplay regions, not asserted 1936 administrative units. |
| Demographic population and weights | `gameState.js` assigns population estimates and weights to farmers, townspeople, Christians, and Jewish communities | No claim-level citations. Verify census year, categories, territorial scope, and denominator with the 1931 census and 1936 estimates; avoid presenting game weights as demographic proportions. |
| Palestine pound | Interface states parity with sterling | Verify against Mandate monetary legislation and contemporary banking/treasury records. Currency parity is an exchange/legal relationship, not evidence for the game's USD conversion or purchasing power. |
| Treasury and economy | Starting funds P£5.0M, GDP P£82.4M, receipts/outlays, liabilities and growth are assigned in code | **Modeled values.** No source identified for these figures. Keep explicitly labeled “modeled”; do not describe as measured GDP, committee funds, or Mandate accounts. Define period, price basis, units, and boundaries if a historical calibration is attempted. |
| District resources and development | Citrus, olive oil, soap, grain, port/trade and infrastructure values affect simulation | Broadly plausible economic categories are not source validation. Check district-level output/trade against official agricultural and trade tables and period maps. Avoid invented precision. |
| Headlines and social posts | Some are seeded or generated from gameplay actions/events | Separate documented event headlines from generated narrative. Every historical dated claim needs a citation; simulated headlines should be labeled “campaign report” or “simulated.” Audit outlet names, attribution, and loaded verbs. |
| Event descriptions/outcomes | `events.js`, `simulation.js`, and `actions.js` include scripted and stochastic events | Treat as authored scenarios unless directly tied to a cited historical event. Add `historical`, `interpretive`, or `alternate-history` source metadata to each event. Have reviewers check framing and outcome plausibility. |
| Campaign objectives and endings | Both perspectives are assessed at a fixed August 1937 review: support >=45, organizing/relief >=35, intercommunal trust >=30 | Entirely modeled victory criteria, not historical judgment. They do not represent the wishes of either community; review thresholds with subject-matter readers. Leadership continuity failure remains an early loss condition. |
| Difficulty | Story: costs ×0.80, gains ×1.20, routed event penalties ×0.75; Normal: all ×1.00; Hard: costs/penalties ×1.15, gains ×0.90; Brutal: costs/penalties ×1.35, gains ×0.75 | Gameplay modifiers, not historical properties. Costs and gains affect actions using the campaign difficulty helpers; event penalties are multiplied only where explicitly routed through the penalty helper. Other event effects are unchanged. |
| Regional contacts and networks | Modeled contact indices, reporting, information sharing, and civic meetings have campaign effects | These are gameplay mechanics, not historical records of delegations, meetings, recognition, or measured relationships. Their starting indices and changes are not sourced historical data. |
| Approval / polls | 0–100 approval and demographic approval are game state, not sourced polling | No representative modern polling existed for this construct. Rename as “modeled support” and publish formula/assumptions; do not imply historical survey data. |
| Mandate Pressure | Uses revolutionary pressure/fervor and labels it Mandate pressure | Abstract pressure combines unlike things and may imply a measurable index or a single Mandate actor. Rename to a transparent model label, publish constituent variables, and have a historian review causal assumptions. |
| Leadership Strain | 0–100 stress value in `game.realm.stress`; affects character trait events in the general engine | Abstract game variable, not a historical figure. It risks psychologizing political leadership. Label modeled and document effects; consider removing from historical campaign if reviewers judge it misleading. |
| Figures and portraits | Character records contain historical and invented figures; portraits are sourced from local filenames | Build an inventory of every person, identify historical vs fictional, cite birth/death/role claims, and record portrait provenance, rights, and whether an image is authentic or illustrative. Do not use generated composites as archival portraits without clear labeling. |
| Alternate-history outcomes | Armed uprising, victory, suppression and interim-administration events are player/system outcomes | Mark all such paths as **alternate history** in UI, logs, saves, and exported reports. Do not imply the game predicts what would have happened. |

## Review checklist for historians and subject-matter reviewers

Commission at least two independent reviewers: (1) a historian of Mandate Palestine and Palestinian Arab politics, and (2) a historian or researcher specializing in Jewish communities and institutions in Mandate Palestine. Add a third reviewer for economic/history-of-statistics claims and a cartographer/GIS specialist for boundaries. Ask reviewers to disclose relevant perspective and conflicts, and pay them for substantive review where feasible.

For each event, person, statistic, and date, reviewers should record: exact in-game text; whether it is factual, interpretive, or counterfactual; primary source and page/folio/issue; secondary corroboration; confidence; corrections; and whether a viewpoint or community is omitted. Preserve conflicting interpretations in notes rather than forcing false consensus.

Review these specifically:

- Date and description of the strike, formation and membership of the Arab Higher Committee, and British administrative/security actions.
- Representation of Arab Higher Committee, National Defence Party, Istiqlal, labor groups, rural communities, Palestinian Christians, Jewish Agency, Jewish labor and civic bodies, and Mandate officials.
- In-game options and consequences for civic organizing, strikes, detention, armed action, intercommunal relations, public order, and relief.
- Every newspaper headline, social post, generated event, character quotation, and purportedly historical outcome for loaded language, unsupported claims, and single-source framing.
- Exact event dates and scenario descriptions, including whether historical events reliably trigger on their calendar dates for every perspective and when a turn advances across a date.
- Whether the two playable perspectives receive comparable event variety, actions, character depth, portraits, success criteria, and loss criteria. The current code appears asymmetric: the Arab Higher Committee path has strike/uprising mechanics while the Jewish Agency path emphasizes civic organizing; the latter also receives less developed loss/ending logic. This is an audit finding, not a completed balance review.
- Whether formulas convert political legitimacy, support, security, or well-being into simplistic meters. Ask whether a mechanic should be relabeled, contextualized, redesigned, or removed.

Do not state that a human review has occurred until named reviewers have completed it and their agreed corrections are recorded.

## Cartographic verification plan

1. Obtain a dated 1936 administrative map or official boundary schedule from Palestine Government records; record archival reference and map scale/projection.
2. Obtain georeferenced modern GIS layers only as aids, not substitutes for period records. Identify historical place-name variants and boundary changes.
3. Compare the 1946 SVG outline and all eight game regions with 1936 districts, subdistricts, municipalities, and village jurisdictions. Record line-by-line changes and uncertain locations.
4. Publish a comparison map, source/license attribution, and a limitations note. Until completed, call the displayed districts “gameplay regions” and do not claim historically accurate borders.

## Care guidelines for violence and civilian suffering

- Do not frame civilian harm, deaths, displacement, detention, or deprivation as a resource to farm, optimize, or trade for bonuses.
- Avoid celebratory language, kill counts as score, casualty thresholds as victory conditions, and rewards for attacks that predictably endanger civilians.
- When violence must be represented, use restrained language, explain uncertainty and source limits, distinguish civilians from combatants, and show effects on families and communities rather than only force readiness.
- Do not invent precise casualty figures. Attribute estimates, date ranges, definitions, and uncertainty; explain when records disagree.
- Include civilian protection, refusal, de-escalation, medical aid, negotiation, and relief as meaningful choices, without implying that affected communities are responsible for the violence inflicted on them.
- Provide content notices and allow players to avoid graphic or casualty-detail screens. Avoid graphic imagery.
- Have affected-community readers and historians review violence-related language and mechanics, with an option to recommend removal rather than merely tonal edits.
- Audit achievements, feedback, and end states to ensure they do not praise civilian suffering or turn it into an efficiency metric.

## Current data limitations

- The project does not presently provide a claim-level bibliography, page citations, or a formal review log.
- The map is explicitly based on a 1946 outline and is not a verified 1936 boundary map.
- Starting GDP, funds, local weights, support, strain, and pressure are modeled game values. Historical calibration has not been demonstrated.
- Several character profiles, relationships, portraits, events, and outcomes are authored or generated for gameplay and need to be marked as such.
- The two playable campaigns are not yet demonstrated to have equal depth or equivalent outcomes.

