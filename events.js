// ============================================================
// events.js
// Palestine 1936 — political, community, and character event engine
//
// Supports:
// • Consequential, condition-triggered events
// • Conditional events
// • Multi-stage event chains
// • Political organizing and campaign choices
// • Births / children / generational milestones
// • Character deaths / succession
// • Political scandals
// • Media
// ============================================================


// ============================================================
// SAFE HELPERS
// ============================================================

function clamp(value, min = 0, max = 100) {
    return Math.max(min, Math.min(max, value));
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function getCharacter(id) {
    if (id === null || id === undefined) return null;
    return game.characters?.find(c => c.id === id) || null;
}

function getHeadId() {
    const activePlayer = game.characters?.find(c => c.isPlayer && !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive"));
    if (activePlayer) return activePlayer.id;

    if (game.dynasty?.headId) {
        const head = game.characters?.find(c => c.id === game.dynasty.headId && !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive"));
        if (head) return head.id;
    }

    if (game.realm?.rulerId) {
        const ruler = game.characters?.find(c => c.id === game.realm.rulerId && !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive"));
        if (ruler) return ruler.id;
    }

    const fallback = game.characters?.find(c => !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive"));
    return fallback ? fallback.id : 1;
}

function getHeirId() {
    const currentHeadId = getHeadId();
    if (game.dynasty?.heirId) {
        const heir = game.characters?.find(c => c.id === game.dynasty.heirId && c.id !== currentHeadId && !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive"));
        if (heir) return heir.id;
    }

    const candidate = game.characters?.find(c => c.id !== currentHeadId && (c.role?.includes("successor") || c.role?.includes("Heir") || c.type === "family") && !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive"));
    return candidate ? candidate.id : 2;
}

function getRulerCharacter() {
    const activePlayer = game.characters?.find(c => c.isPlayer && !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive"));
    if (activePlayer) return activePlayer;

    const headId = getHeadId();
    const head = getCharacter(headId);
    if (head && !game.isCharacterDeceased(head) && (head.status === "Active" || head.status === "Alive")) return head;

    return game.characters?.find(c => !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive")) || null;
}

function getHeirCharacter() {
    const heirId = getHeirId();
    const heir = getCharacter(heirId);
    if (heir && !game.isCharacterDeceased(heir) && (heir.status === "Active" || heir.status === "Alive")) return heir;

    const currentHeadId = getHeadId();
    return game.characters?.find(c => c.id !== currentHeadId && c.type === "family" && !game.isCharacterDeceased(c) && (c.status === "Active" || c.status === "Alive")) || null;
}

function changeApproval(amount) {
    if (!game.realm) return;
    game.realm.approval = clamp((game.realm.approval || 0) + amount);
    game.realm.approvalEventModifier = clamp(
        (game.realm.approvalEventModifier || 0) + amount,
        -30,
        30
    );
}

function logEvent(message) {
    if (typeof log === "function") {
        log(message);
    } else {
        console.log(message);
    }
}


// ============================================================
function triggerEventModal(ev) {

    if (!ev) return;

    if (typeof setSpeed === "function") {
        setSpeed(0);
    }

    game.activeEvent = ev;

    const catEl = document.getElementById("event-modal-category");
    const titleEl = document.getElementById("event-modal-title");
    const descEl = document.getElementById("event-modal-desc");
    const ctxEl = document.getElementById("event-modal-context");

    if (catEl) {
        catEl.innerText = (ev.category || "STATE DISPATCH").toUpperCase();
        catEl.style.color = ev.severity === "Critical" ? "var(--danger)" : "var(--accent-gold)";
    }

    if (titleEl) {
        titleEl.innerText = ev.title;
    }

    if (descEl) {
        descEl.innerText = ev.desc;
    }

    if (ctxEl) {
        ctxEl.innerText = ev.severity ? `Event Severity: ${ev.severity.toUpperCase()}` : "";
    }

    const choicesBox = document.getElementById("event-modal-choices");

    if (choicesBox) {
        choicesBox.innerHTML = ev.choices.map((choice, idx) => `
            <div style="margin-bottom:8px;">
                <button class="choice-btn action-btn primary" style="width:100%; text-align:left; padding:10px 14px;" onclick="resolveEventChoice(${idx})">
                    👉 ${choice.text}
                </button>
                ${choice.consequenceText ? `<div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px; margin-left:6px;">${choice.consequenceText}</div>` : ''}
            </div>
        `).join("");
    }

    const modal = document.getElementById("event-modal");
    if (modal) {
        modal.style.display = "flex";
    }
}


// ============================================================
// RESOLVE EVENT
// ============================================================

function resolveEventChoice(idx) {

    const event = game.activeEvent;
    let undoSnapshot = null;
    let resolvedSuccessfully = false;

    if (
        event &&
        event.choices &&
        event.choices[idx]
    ) {

        try {

            undoSnapshot = typeof beginCampaignAction === 'function'
                ? beginCampaignAction(`event choice: ${event.title}`)
                : null;
            event.choices[idx].act();

            // Log resolved event into historical chronicle
            if (!game.history) game.history = { timeline: [], legacyPoints: 0, events: [] };
            if (!game.history.events) game.history.events = [];
            game.history.events.push({
                id: event.id,
                date: new Date(game.date),
                title: event.title,
                choiceText: event.choices[idx].text,
                category: event.category || "Political",
                perspective: game.theme?.playerCommunity || null,
                historicalStatus: String(event.category || '').toLowerCase().includes('historical') ? 'historical date; simulated choice' : 'simulated event'
            });
            if (game.theme?.id === 'palestine-1936') {
                game.history.playerActions ||= [];
                game.history.playerActions.push({ date: new Date(game.date).toISOString(), title: `Event: ${event.title}`, choiceText: event.choices[idx].text });
                if (event.provinceId != null) {
                    const province = game.provinces?.find(item => String(item.id) === String(event.provinceId));
                    if (province) {
                        province.eventHistory ||= [];
                        province.eventHistory.push({
                            date: new Date(game.date).toISOString(),
                            type: 'simulated event',
                            text: `${event.title}: ${event.choices[idx].text}`
                        });
                    }
                }
            }
            if (game.theme?.id === 'palestine-1936' && event.id && String(event.id).startsWith('palestine36_')) {
                game.theme.campaignConsequences ||= [];
                game.theme.campaignConsequences.push({
                    dueMonth: (Number(game.totalMonthsPassed) || 0) + 2,
                    eventId: event.id,
                    choiceText: event.choices[idx].text,
                    type: event.choices[idx].delayedEffectType ||
                        (event.id.includes('clinic') || event.id.includes('school') ? 'services' : event.id.includes('market') ? 'trust' : 'organization')
                });
            }

            // Auto-generate newspaper reaction story
            if (typeof publishEventNewspaperStory === 'function') {
                publishEventNewspaperStory(event, event.choices[idx]);
            }
            resolvedSuccessfully = true;

        } catch (error) {

            console.error(
                "Event resolution error:",
                event.id,
                error
            );
        }
    }

    const modal =
        document.getElementById(
            "event-modal"
        );

    if (modal) {
        modal.style.display = "none";
    }

    game.activeEvent = null;

    // Persist the choice immediately so its gameplay effects survive reloads.
    if (!game.resetting && typeof saveGame === "function") {
        saveGame();
    }

    if (typeof updateUI === "function") {
        updateUI();
    }
    if (
        game.theme?.id === 'palestine-1936' &&
        game.date >= new Date(1937, 7, 25) &&
        typeof processPalestineCampaignEnding === 'function'
    ) {
        const eventQueue = game.aiDirector?.eventQueue || [];
        if (eventQueue.length && typeof triggerEventModal === 'function') {
            triggerEventModal(eventQueue.shift());
        } else {
            processPalestineCampaignEnding();
        }
    }
    if (resolvedSuccessfully && typeof completeCampaignAction === 'function') {
        completeCampaignAction(undoSnapshot);
    }
}

function publishEventNewspaperStory(event, choice) {
    if (!game.media) return;
    const campaignLeadership = game.theme?.playerCommunity === "jewish-agency" ? "Jewish Agency leaders" : "Arab Higher Committee leaders";
    const headline = `${event.title.toUpperCase()}: COMMUNITY DECISION ANNOUNCED`;
    const story = `${campaignLeadership} responded to ${event.title}. Their decision: "${choice.text}".`;

    if (game.media.stateOutlet) {
        game.media.stateOutlet.headline = headline;
        game.media.stateOutlet.leadStory = story;
    }
}


// ============================================================
// DYNASTY CHILD GENERATOR
// ============================================================

function spawnDynastyChild() {

    const parent =
        getHeirCharacter() ||
        getRulerCharacter() ||
        game.characters?.find(
            c =>
                c.type === "family" ||
                c.dynastyMember
        );

    const spouse = parent && typeof game.getSpouse === "function"
        ? game.getSpouse(parent)
        : parent && parent.spouseId
            ? getCharacter(parent.spouseId)
            : null;
    const mother = [parent, spouse].find(c => c?.gender === "Female") || null;
    const father = [parent, spouse].find(c => c?.gender === "Male") || null;
    const parentIds = [parent, spouse]
        .filter(Boolean)
        .map(c => c.id)
        .filter((id, index, ids) => ids.indexOf(id) === index);

    const gender = Math.random() < 0.5 ? "Male" : "Female";
    const culture = parent?.culture || (parent?.religion === "Jewish" ? "Jewish" : parent?.houseId === "house_valerian" ? "British" : "Palestinian Arab");
    const jewishAgency = game.theme?.playerCommunity === "jewish-agency";
    const child = game.generateCharacter({
        culture,
        type: "family",
        houseId: parent?.houseId || (jewishAgency ? "house_jewish_agency" : "house_rashid"),
        role: "Community Leadership Family Member",
        age: 0,
        gender,
        parentId: father ? father.id : (!mother && parent ? parent.id : null),
        motherId: mother ? mother.id : null,
        parents: parentIds,
        opinion: 75,
        ambitionGoal: "Serve the community and build political influence",
        secretAmbition: "Earn the trust of local leaders",
        traits: [randomChoice(["Charismatic", "Cautious", "Ambitious", "Idealistic", "Calm", "Diplomatic"])]
    });

    child.dynastyMember = true;

    child.potential =
        randomInt(40, 95);

    child.education = null;

    child.career = null;

    [parent, spouse].filter(Boolean).forEach(parentCharacter => {
        parentCharacter.children ||= [];
        if (!parentCharacter.children.includes(child.id)) {
            parentCharacter.children.push(child.id);
        }
    });

    logEvent(
        `A new member of the community leadership family has been born: ${child.name}.`
    );

    return child;
}


// ============================================================
// GENERATIONAL MILESTONES
// ============================================================

function processGenerationalMilestones() {

    if (!game.characters) return;

    game.characters.forEach(character => {

        if (
            character.status !== "Active"
        ) {
            return;
        }

        // Age 5
        if (
            character.age === 5 &&
            !character.milestones?.includes("age5")
        ) {

            character.milestones ||= [];

            character.milestones.push(
                "age5"
            );

            character.traits.push(
                randomChoice([
                    "Curious",
                    "Bold",
                    "Quiet",
                    "Empathetic"
                ])
            );

            logEvent(
                `${character.name} has reached childhood and begins developing a distinct personality.`
            );
        }


        // Age 16
        if (
            character.age === 16 &&
            !character.milestones?.includes("age16")
        ) {

            character.milestones ||= [];

            character.milestones.push(
                "age16"
            );

            const education =
                randomChoice([
                    "Civic Leadership Institute",
                    "Jerusalem University",
                    "Foreign University",
                    "Political Academy",
                    "Scientific Institute"
                ]);

            character.education =
                education;

            logEvent(
                `${character.name} has begun studying at ${education}.`
            );
        }


        // Age 18
        if (
            character.age === 18 &&
            !character.milestones?.includes("age18")
        ) {

            character.milestones ||= [];

            character.milestones.push(
                "age18"
            );

            const career =
                randomChoice([
                    "Military",
                    "Diplomacy",
                    "Politics",
                    "Business",
                    "Academia",
                    "Intelligence"
                ]);

            character.career =
                career;

            character.role =
                `${career} Candidate`;

            character.politicalInfluence =
                randomInt(5, 20);

            logEvent(
                `${character.name} has entered public life as a ${career} candidate.`
            );
        }


        // Age 25
        if (
            character.age === 25 &&
            !character.milestones?.includes("age25")
        ) {

            character.milestones ||= [];

            character.milestones.push(
                "age25"
            );

            if (
                character.type === "family"
            ) {

                character.marriageEligible =
                    true;

                logEvent(
                    `${character.name} has reached adulthood and may now form a family.`
                );
            }
        }


        // Age 30
        if (
            character.age === 30 &&
            !character.milestones?.includes("age30")
        ) {

            character.milestones ||= [];

            character.milestones.push(
                "age30"
            );

            character.politicalInfluence =
                (character.politicalInfluence || 0) +
                randomInt(10, 25);

            logEvent(
                `${character.name} has entered full political maturity.`
            );
        }
    });
}


// ============================================================
// NATURAL DEATH / SUCCESSION
// ============================================================

function processCharacterDeaths() {

    if (!game.characters) return;

    game.characters.forEach(character => {

        if (
            character.status !== "Active"
        ) {
            return;
        }

        let deathChance = 0;

        if (character.age >= 70) {
            deathChance += 0.015;
        }

        if (character.age >= 80) {
            deathChance += 0.04;
        }

        if (character.health < 30) {
            deathChance += 0.02;
        }

        if (
            character.age >= 90
        ) {
            deathChance += 0.15;
        }

        if (
            Math.random() < deathChance
        ) {

            if (typeof killCharacter === "function") {
                killCharacter(character, "Natural Causes");
            } else {
                character.status = "Deceased";
            }

            logEvent(
                `${character.name} has died at the age of ${character.age}.`
            );

            if (
                character.id === game.realm?.rulerId ||
                character.id === game.dynasty?.headId ||
                character.isPlayer
            ) {
                triggerSuccession();
            }
        }
    });
}


function triggerSuccession() {
    const currentLeader = getRulerCharacter();
    if (typeof evaluateSuccessionContest === "function") {
        evaluateSuccessionContest(currentLeader || { isPlayer: true, name: "Former Committee Leader" });
    }
}


// ============================================================
// REVOLUTION VICTORY
// ============================================================

function resolvePalestineRoleplayChoice(choiceId) {
    const jewishCampaign = game.theme?.playerCommunity === "jewish-agency";
    const campaign = jewishCampaign
        ? (game.theme.jewishCampaign || (game.theme.jewishCampaign = { support: 48, security: 35, diplomacy: 35, relief: 0 }))
        : null;
    const gain = typeof applyDifficultyGain === 'function' ? applyDifficultyGain : value => value;
    const penalty = typeof applyDifficultyPenalty === 'function' ? applyDifficultyPenalty : value => value;
    const changeSupport = amount => {
        if (jewishCampaign) {
            campaign.support = Math.max(0, Math.min(100, (Number(campaign.support) || 0) + amount));
        } else {
            game.revolution.popularSupport = Math.max(0, Math.min(100, (Number(game.revolution.popularSupport) || 0) + amount));
        }
    };
    const changeOrganization = amount => {
        if (jewishCampaign) {
            campaign.relief = Math.max(0, Math.min(100, (Number(campaign.relief) || 0) + amount));
        } else {
            game.revolution.organization = Math.max(0, Math.min(100, (Number(game.revolution.organization) || 0) + amount));
        }
    };
    const choices = {
        fundClinic: () => {
            const cost = typeof applyDifficultyCost === 'function' ? applyDifficultyCost(0.2) : 0.2;
            if (game.realm.treasury < cost) {
                log(`The clinic could not be funded: ${formatCampaignMoney(cost)} is required at this difficulty.`);
                return;
            }
            game.realm.treasury -= cost;
            changeOrganization(gain(5));
            changeSupport(gain(2));
            game.theme.communityRelations = Math.min(100, (Number(game.theme.communityRelations) || 35) + gain(4));
            const operatingClinicProject = (game.projects || []).find(project => project.type === 'clinics');
            const operatingClinic = operatingClinicProject?.instances?.find(instance =>
                instance.effectsApplied && instance.status === 'maintained'
            );
            const clinicDistrict = operatingClinic
                ? game.provinces?.find(province => String(province.id) === String(operatingClinic.provinceId))
                : null;
            if (clinicDistrict) {
                clinicDistrict.healthAccess = Math.min(100, (Number(clinicDistrict.healthAccess) || 0) + 2);
                operatingClinic.serviceQuality = Math.min(1, (Number(operatingClinic.serviceQuality) || 0) + 0.05);
            }
            if (typeof recordPalestineConduct === "function") recordPalestineConduct("Funded shared medical relief", -5);
            log(clinicDistrict
                ? `Community funds supplied the clinic in ${clinicDistrict.name}; its service capacity and intercommunal trust improved.`
                : "Community funds supported a shared medical relief effort; intercommunal trust improved.");
        },
        protectOwnFunds: () => {
            changeSupport(-penalty(1));
            game.theme.communityRelations = Math.max(0, (Number(game.theme.communityRelations) || 35) - penalty(2));
            log("Organizers reserved the available funds for their own community services.");
        },
        supportWorkers: () => {
            changeSupport(gain(3));
            changeOrganization(gain(2));
            game.realm.gdp = Math.max(20, game.realm.gdp - 0.05);
            if (typeof recordPalestineConduct === "function") recordPalestineConduct("Supported a labor stoppage", 12);
            log("Organizers backed the workers' stoppage; community support rose as local trade slowed.");
        },
        mediateWorkers: () => {
            if (jewishCampaign) campaign.diplomacy = Math.min(100, (Number(campaign.diplomacy) || 0) + gain(4));
            else game.dynasty.influence = Math.min(100, (Number(game.dynasty.influence) || 0) + gain(4));
            game.realm.stability = Math.min(100, game.realm.stability + 1);
            if (typeof recordPalestineConduct === "function") recordPalestineConduct("Mediated a labor dispute", -3);
            log("Community leaders opened mediation and helped keep essential services operating.");
        },
        petitionCommission: () => {
            if (jewishCampaign) campaign.diplomacy = Math.min(100, (Number(campaign.diplomacy) || 0) + gain(5));
            else game.dynasty.influence = Math.min(100, (Number(game.dynasty.influence) || 0) + gain(5));
            changeSupport(gain(1));
            game.realm.legitimacy = Math.min(100, game.realm.legitimacy + 1);
            if (typeof recordPalestineConduct === "function") recordPalestineConduct("Petitioned the Mandate Commission", -4);
            log("A civic delegation presented its case to the Mandate Commission.");
        },
        jointMarket: () => {
            game.theme.communityRelations = Math.min(100, (Number(game.theme.communityRelations) || 35) + gain(8));
            changeSupport(gain(2));
            if (typeof recordPalestineConduct === "function") recordPalestineConduct("Supported intercommunal cooperation", -6);
            log("Local representatives agreed to coordinate civilian market access and essential supplies.");
        },
        declineJointMarket: () => {
            game.theme.communityRelations = Math.max(0, (Number(game.theme.communityRelations) || 35) - penalty(3));
            log("Representatives declined the joint initiative; the local groups continued separate arrangements.");
        }
    };
    const applyChoice = choices[choiceId];
    if (!applyChoice) {
        log("The community event choice could not be applied.");
        return;
    }
    applyChoice();
    if (typeof updateUI === "function") updateUI();
}

function processPalestineRoleplayEvents() {
    if (game.theme?.id !== "palestine-1936" || game.activeEvent) return;
    game.theme.roleplayEventState ||= { nextAtMonth: 2, sequence: 0 };
    const state = game.theme.roleplayEventState;
    game.theme.campaignConsequences ||= [];
    const gain = typeof applyDifficultyGain === 'function' ? applyDifficultyGain : value => value;
    const dueConsequences = game.theme.campaignConsequences.filter(item => item.dueMonth <= (Number(game.totalMonthsPassed) || 0));
    game.theme.campaignConsequences = game.theme.campaignConsequences.filter(item => item.dueMonth > (Number(game.totalMonthsPassed) || 0));
    dueConsequences.forEach(item => {
        if (item.type === 'services') {
            if (game.theme.jewishCampaign) game.theme.jewishCampaign.relief = Math.min(100, (game.theme.jewishCampaign.relief || 0) + gain(2));
            else game.revolution.organization = Math.min(100, (game.revolution.organization || 0) + gain(2));
            game.monthActions ||= [];
            game.monthActions.push({ headline: 'COMMUNITY SERVICE FOLLOW-UP', lead: 'A previously chosen relief initiative has a continuing modeled effect on local service capacity. This follow-up is simulated.' });
        } else if (item.type === 'trust') {
            game.theme.communityRelations = Math.min(100, (Number(game.theme.communityRelations) || 35) + gain(2));
        } else if (item.type === 'influence') {
            if (game.theme.jewishCampaign) game.theme.jewishCampaign.diplomacy = Math.min(100, (game.theme.jewishCampaign.diplomacy || 0) + gain(2));
            else game.dynasty.influence = Math.min(100, (game.dynasty.influence || 0) + gain(2));
        } else {
            if (game.theme.jewishCampaign) game.theme.jewishCampaign.relief = Math.min(100, (game.theme.jewishCampaign.relief || 0) + gain(2));
            else game.revolution.organization = Math.min(100, (game.revolution.organization || 0) + gain(2));
        }
    });
    if ((Number(game.totalMonthsPassed) || 0) < (Number(state.nextAtMonth) || 2)) return;
    if (game.aiDirector?.eventQueue?.length) return;

    const eventCycle = [
        {
            id: "palestine36_shared_clinic",
            title: "A Local Clinic Requests Shared Supplies",
            desc: "A neighborhood clinic serving residents from nearby communities reports a shortage of basic supplies. Organizers must decide whether to pool scarce funds or reserve them for their own services.",
            choices: [
                { text: `Contribute to shared medical relief (${formatCampaignMoney(applyDifficultyCost(0.2))})`, delayedEffectType: 'services', act: () => resolvePalestineRoleplayChoice("fundClinic") },
                { text: "Reserve funds for our own services", delayedEffectType: 'organization', act: () => resolvePalestineRoleplayChoice("protectOwnFunds") }
            ]
        },
        {
            id: "palestine36_labor_stoppage",
            title: "Workers Debate a Local Stoppage",
            desc: "Workers at a major local employer debate a short stoppage over wages and safety. Community organizers weigh solidarity against the cost of disrupting trade and daily services.",
            choices: [
                { text: "Support the workers' stoppage", delayedEffectType: 'organization', act: () => resolvePalestineRoleplayChoice("supportWorkers") },
                { text: "Mediate and keep essential services running", delayedEffectType: 'trust', act: () => resolvePalestineRoleplayChoice("mediateWorkers") }
            ]
        },
        {
            id: "palestine36_mandate_petition",
            title: "The Mandate Commission Invites Petitions",
            desc: "A public commission is collecting testimony about representation, local services, and security. The invitation offers a formal channel, but organizers disagree about its likely value.",
            choices: [
                { text: "Prepare a civic petition", delayedEffectType: 'influence', act: () => resolvePalestineRoleplayChoice("petitionCommission") },
                { text: "Decline and focus on local organizing", delayedEffectType: 'organization', act: () => resolvePalestineRoleplayChoice("protectOwnFunds") }
            ]
        },
        {
            id: "palestine36_shared_market",
            title: "Neighbors Propose a Shared Market Agreement",
            desc: "Local traders ask community representatives to coordinate civilian access to the market and protect the flow of essential goods during a tense period.",
            choices: [
                { text: "Support the joint civilian agreement", delayedEffectType: 'trust', act: () => resolvePalestineRoleplayChoice("jointMarket") },
                { text: "Keep separate community arrangements", delayedEffectType: 'organization', act: () => resolvePalestineRoleplayChoice("declineJointMarket") }
            ]
        },
        {
            id: "palestine36_school_fund",
            title: "A School Committee Requests Support",
            desc: "Teachers and parents request help keeping classes open while household incomes and public services are under strain. This is a modeled local dilemma, not a documented named event.",
            choices: [
                { text: "Provide a small shared grant", consequenceText: "Modeled immediate cost; civic relief and trust improve.", delayedEffectType: 'services', act: () => resolvePalestineRoleplayChoice("fundClinic") },
                { text: "Ask local associations to coordinate support", consequenceText: "Modeled organization improves; no immediate grant is spent.", delayedEffectType: 'organization', act: () => resolvePalestineRoleplayChoice("supportWorkers") }
            ]
        },
        {
            id: "palestine36_transport_disruption",
            title: "Transport Disruption Affects Essential Goods",
            desc: "Merchants and residents report delays affecting food and household supplies. Organizers weigh public coordination against limited funds. This scenario is illustrative, not a claim about a specific dated incident.",
            choices: [
                { text: "Coordinate civilian market access", consequenceText: "Modeled trust and access improve; requires cooperation.", delayedEffectType: 'trust', act: () => resolvePalestineRoleplayChoice("jointMarket") },
                { text: "Focus resources on our own district network", consequenceText: "Modeled organization improves while intercommunal trust may not.", delayedEffectType: 'organization', act: () => resolvePalestineRoleplayChoice("protectOwnFunds") }
            ]
        },
        {
            id: "palestine36_mandate_arrest_report",
            title: "Reports of Detention Reach Community Organizers",
            desc: "Families ask organizers to help locate detainees and communicate with Mandate officials. Details are uncertain in this fictionalized event; it does not represent a sourced historical incident.",
            choices: [
                { text: "Document reports and seek legal assistance", consequenceText: "Modeled political capacity improves; use restrained reporting.", delayedEffectType: 'influence', act: () => resolvePalestineRoleplayChoice("petitionCommission") },
                { text: "Prioritize family relief and verified information", consequenceText: "Modeled relief and trust improve.", delayedEffectType: 'services', act: () => resolvePalestineRoleplayChoice("fundClinic") }
            ]
        }
    ];
    const template = eventCycle[state.sequence % eventCycle.length];
    const province = game.provinces?.find(item => String(item.id) === String(game.selectedProvinceId));
    const delayedEffectLabels = {
        services: 'local service capacity',
        organization: 'organizing or relief capacity',
        trust: 'intercommunal trust',
        influence: 'political influence'
    };
    const event = {
        ...template,
        ...(province ? {
            provinceId: province.id,
            title: `${template.title} — ${province.name}`,
            desc: `${template.desc} This simulated report is localized to ${province.name}; it is not a claim about a specific historical incident.`
        } : {}),
        choices: template.choices.map(choice => ({
            ...choice,
            consequenceText: [
                choice.consequenceText,
                `A small modeled ${delayedEffectLabels[choice.delayedEffectType]} follow-up is scheduled in two months.`
            ].filter(Boolean).join(' ')
        }))
    };
    state.sequence += 1;
    state.nextAtMonth = (Number(game.totalMonthsPassed) || 0) + 2 + Math.floor(Math.random() * 2);
    game.aiDirector ||= {};
    game.aiDirector.eventQueue ||= [];
    game.aiDirector.eventQueue.push(event);
}

function processEventsMonthly() {

    if (!game) return;

    // Events created by the simulation (AI, elections, milestones, etc.)
    // must enter the same playable modal pipeline as random events.
    if (!game.aiDirector || !Array.isArray(game.aiDirector.eventQueue)) {
        if (!game.aiDirector) game.aiDirector = {};
        game.aiDirector.eventQueue = [];
    }

    // --------------------------------------------
    // 1. Generations
    // --------------------------------------------

    processGenerationalMilestones();

    // --------------------------------------------
    // 2. Death
    // --------------------------------------------

    processCharacterDeaths();

    processPalestineRoleplayEvents();

    // --------------------------------------------
    // 4. Queued consequential event
    // --------------------------------------------

    if (!game.activeEvent && game.aiDirector.eventQueue.length > 0) {
        const queuedEvent = game.aiDirector.eventQueue.shift();
        if (queuedEvent && Array.isArray(queuedEvent.choices)) {
            triggerEventModal(queuedEvent);
            return;
        }
    }

    // Generic random events are disabled. Gameplay-relevant incidents are queued by
    // the systems that cause them (war, succession, economy, politics, and dynasty).
}


// ============================================================
// EXPORT / GLOBAL COMPATIBILITY
// ============================================================
//
// This file is designed for direct browser execution.
// Functions intentionally remain global so existing
// simulation.js / ui.js / actions.js can call them.
//
// Main functions:
// • triggerEventModal(event)
// • resolveEventChoice(index)
// • processEventsMonthly()
// • spawnDynastyChild()
// • triggerSuccession()
//
// ============================================================
