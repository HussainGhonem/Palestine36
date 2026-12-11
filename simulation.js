// simulation.js – Full Propagation & Generational Lifecycle Engine
// Propagation Graph: PERSON -> FAMILY -> COURT -> GOVERNMENT -> SOCIETY -> ECONOMY -> WORLD -> HISTORY

let totalSurveillanceUpkeep = 0;
const MIN_WOUNDED_DURATION_MONTHS = 60;

function simulateDay(suppressDailyRender = false) {
    if (game.activeEvent || game.gameOver) return;
    if (typeof clearCampaignUndo === 'function') clearCampaignUndo();

    if (!(game.date instanceof Date) || isNaN(game.date.getTime())) {
        game.date = new Date(game.date || Date.now());
    }
    game.date.setDate(game.date.getDate() + 1);
    updatePalestinianOperationProgress();

    if (typeof processPalestineHistoricalTimeline === 'function') processPalestineHistoricalTimeline();

    const dateDisplay = document.getElementById('date-display');
    if (dateDisplay) {
        dateDisplay.innerText = game.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    if (game.date.getDate() !== 25) {
        if (!game.activeEvent) simulatePalestinianOperations();
        if (!suppressDailyRender) {
            saveGame();
            updateUI();
        }
        return;
    }

    simulateMonthlySystems();
}

function simulateMonth() {
    if (game.activeEvent || game.gameOver) return;
    if (!(game.date instanceof Date) || isNaN(game.date.getTime())) {
        game.date = new Date(game.date || Date.now());
    }

    const dayOfMonth = game.date.getDate();
    game.date.setDate(1);
    game.date.setMonth(game.date.getMonth() + 1);
    game.date.setDate(Math.min(dayOfMonth, new Date(game.date.getFullYear(), game.date.getMonth() + 1, 0).getDate()));
    if (typeof processPalestineHistoricalTimeline === 'function') processPalestineHistoricalTimeline();

    const dateDisplay = document.getElementById('date-display');
    if (dateDisplay) {
        dateDisplay.innerText = game.date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    simulateMonthlySystems();
}

function simulateMonthlySystems() {
    if (game.activeEvent || game.gameOver) return;
    game.monthActions = [];

    if (game.constitution?.emergencyActive) {
        game.constitution.emergencyMonths = (game.constitution.emergencyMonths || 0) + 1;
        game.realm.stability = Math.min(100, (game.realm.stability || 0) + 1);
        game.realm.approval = Math.max(0, (game.realm.approval || 0) - 1);
        game.politics.opposition = Math.min(100, (game.politics.opposition || 0) + 1);
    }

    // Generational Population Engine Tick
    simulatePopulation();

    // Process Delayed Second-Order Consequences Queue
    processDelayedEffects();

    // Propagation Graph Execution
    simulateAutonomousCharacters();
    simulateGovernorsAndProvinces();
    simulateRevolution();
    simulateRevolutionClashes();
    simulatePalestinianOperations();
    simulatePrisonSystem();
    simulateMacroEconomyAndCorporations();
    simulateColonies();
    simulateDemographicsAndElections();
    simulateParliamentTrust();
    simulateMilitaryAndGenerals();
    simulateProcurementPrograms();
    simulateWarManpower();
    simulateMilitaryOperations();
    simulateCharacterSystem();
    processCharacterBetrothals();
    simulateDiplomacyAndForeignPowers();
    simulateScandalsAndCorruption();
    simulateIntelligenceCases();   // Dynamic Intel Case Pipeline
    runNarrativeAIDirector();

    game.totalMonthsPassed = (game.totalMonthsPassed || 0) + 1;

    if (typeof processPalestineHistoricalTimeline === 'function') processPalestineHistoricalTimeline();

    // Monthly event processor
    processEventsMonthly();
    processPendingWarDecision();
    if (typeof processPalestineCampaignEnding === 'function') processPalestineCampaignEnding();

    publishWorldInformationEcosystem();

    // Auto-save state
    game.updateNationalPopulationMetrics?.();
    saveGame();
    updateUI();
}

function simulateCharacterSystem() {
    game.sanitizeState();
    const ruler = game.characters.find(character =>
        character.id === (game.dynasty?.headId || game.realm?.rulerId) && !game.isCharacterDeceased(character)
    );
    if (!ruler) return;

    const bloodlineEffects = (ruler.bloodlines || []).map(bloodline => game.characterBloodlines[bloodline]).filter(Boolean);
    const traitModifiers = game.getCharacterTraitModifiers(ruler);
    ruler.personalPrestige = (Number(ruler.personalPrestige) || 0) +
        (game.getCharacterStats(ruler).diplomacy || 0) * 0.01 +
        (traitModifiers.prestigeRate || 0) +
        bloodlineEffects.reduce((total, effect) => total + (effect.prestigeRate || 0), 0);
    ruler.personalWealth = Math.max(0, (Number(ruler.personalWealth) || 0) +
        (game.getCharacterStats(ruler).stewardship || 0) * 0.0005 +
        (traitModifiers.wealthRate || 0));
    ruler.piety = (Number(ruler.piety) || 0) + (game.getCharacterStats(ruler).learning || 0) * 0.1 +
        (traitModifiers.pietyRate || 0) +
        bloodlineEffects.reduce((total, effect) => total + (effect.pietyRate || 0), 0);

    const skills = game.getRealmCouncilSkills();
    game.technology ||= { military: 0, economic: 0, cultural: 0 };
    game.technology.military += Math.max(0, skills.martial) * 0.001;
    game.technology.economic += Math.max(0, skills.stewardship) * 0.001;
    game.technology.cultural += Math.max(0, skills.diplomacy + skills.learning) * 0.0005;
    game.realm.characterCounterIntrigue = Math.max(0, skills.intrigue);
    game.realm.characterResearch = Math.max(0, skills.learning);

    const members = game.characters.filter(character =>
        character.houseId === ruler.houseId && !game.isCharacterDeceased(character)
    );
    if (game.dynasty) {
        if (!Number.isFinite(Number(game.dynasty.legacyPrestige))) {
            game.dynasty.legacyPrestige = Number(game.dynasty.prestige) || 0;
        }
        const contribution = members.reduce((total, character) =>
            total + (Number(character.personalPrestige) || 0) * 0.05 + (Number(character.titleTier) || 0) * 25,
        0);
        game.dynasty.prestige = Math.round(game.dynasty.legacyPrestige + contribution);
    }
}

function simulateWarManpower() {
    const m = game.military;
    if (!m) return;
    m.activeOperations ||= [];
    const investmentEffects = getPublicInvestmentEffects();

    m.recruitmentRate = Math.max(0, Number(m.recruitmentRate) || 3000);
    m.manpower = Math.min(650000, (m.manpower || 0) + Math.round(m.recruitmentRate / 4));
    if (investmentEffects.militaryRatio < 1) {
        const underfunding = 1 - investmentEffects.militaryRatio;
        m.readiness = Math.max(0, (m.readiness || 0) - underfunding * 1.5);
        m.equipment = Math.max(0, (m.equipment || 0) - underfunding * 0.25);
    }

    m.woundedCohorts ||= [];
    const recoveryRate = 0.06 + ((m.medicalCapacity || 55) / 100) * 0.14;
    m.woundedCohorts.forEach(cohort => {
        cohort.monthsWounded = Math.max(0, Number(cohort.monthsWounded) || 0) + 1;
        if (cohort.monthsWounded >= MIN_WOUNDED_DURATION_MONTHS && cohort.count > 0) {
            const recovered = Math.min(cohort.count, Math.max(1, Math.round(cohort.count * recoveryRate)));
            cohort.count -= recovered;
        }
    });
    m.woundedCohorts = m.woundedCohorts.filter(cohort => cohort.count > 0);
    m.wounded = m.woundedCohorts.reduce((total, cohort) => total + cohort.count, 0);
    game.updateNationalPopulationMetrics?.();

    const activeWars = (game.diplomacy?.powers || []).filter(p => p.war);
    if (!activeWars.length) return;

    activeWars.forEach(power => {
        const campaign = getWarCampaign(power);
        const readinessPenalty = Math.max(0.35, (m.readiness || 100) / 100);
        const requestedDeaths = Math.round((90 + Math.random() * 260) / readinessPenalty * investmentEffects.soldierCasualtyMultiplier);
        const requestedWounded = Math.round(requestedDeaths * (2.8 + Math.random() * 1.8));
        const casualties = removeActiveMilitaryCasualties(requestedDeaths, requestedWounded);
        const { deaths, wounded } = casualties;
        const playerStrength = getPlayerWarStrength();
        const enemyLosses = Math.round(deaths * (playerStrength / Math.max(1, power.militaryStrength || 65)) * (0.8 + Math.random() * 0.4));
        const enemyStrength = (Number(power.militaryStrength) || 65) * (campaign.enemyReadiness / 100);
        const shift = Math.round((playerStrength - enemyStrength) / 15 + (Math.random() * 4 - 2));
        campaign.frontScore = Math.max(-100, Math.min(100, campaign.frontScore + shift));
        checkWarFrontOutcome(power, campaign);
        campaign.enemyReadiness = Math.max(0, campaign.enemyReadiness - enemyLosses / 1200);
        campaign.playerCasualties += deaths;
        campaign.woundedCasualties += wounded;
        campaign.enemyCasualties += enemyLosses;
        campaign.battlesWon += shift > 0 ? 1 : 0;
        campaign.battlesLost += shift < 0 ? 1 : 0;

        m.warExhaustion = Math.min(100, (m.warExhaustion || 0) + 0.8);
        m.readiness = Math.max(0, (m.readiness || 0) - 0.6);
        recordWarReport(power, {
            type: 'Front report',
            result: shift > 0 ? 'Ground gained' : shift < 0 ? 'Ground lost' : 'No change',
            detail: shift > 0
                ? `Our forces pushed forward by ${shift} front points.`
                : shift < 0
                    ? `Enemy pressure pushed our forces back by ${Math.abs(shift)} front points.`
                    : 'Neither side made a measurable frontline gain.',
            ownDeaths: deaths,
            ownWounded: wounded,
            enemyLosses,
            date: game.date?.toISOString?.() || String(game.date)
        });

        if (deaths >= 250) {
            game.realm.approval = Math.max(0, (game.realm.approval || 0) - 1);
        }
    });
}

function removeActiveMilitaryCasualties(requestedDeaths, requestedWounded) {
    const m = game.military;
    m.woundedCohorts ||= [];
    const totalManpower = Math.max(0, Number(m.manpower) || 0);
    const activeAvailable = Math.max(0, totalManpower - (Number(m.wounded) || 0));
    const deaths = Math.min(activeAvailable, Math.max(0, Math.floor(requestedDeaths)));
    const wounded = Math.min(
        Math.max(0, activeAvailable - deaths),
        Math.max(0, Math.floor(requestedWounded))
    );
    m.deaths = (m.deaths || 0) + deaths;
    m.wounded = (m.wounded || 0) + wounded;
    if (wounded > 0) m.woundedCohorts.push({ count: wounded, monthsWounded: 0 });
    m.manpower = Math.max(0, totalManpower - deaths);
    game.updateNationalPopulationMetrics?.();
    return { deaths, wounded };
}

function addPrisoners({ military = 0, revolutionaries = 0, civilians = 0 } = {}) {
    const prisons = game.prisons || (game.prisons = {});
    prisons.capacity = Math.max(0, Number(prisons.capacity) || 10000);
    prisons.militaryPrisoners = Math.max(0, Number(prisons.militaryPrisoners) || 0);
    prisons.revolutionaryPrisoners = Math.max(0, Number(prisons.revolutionaryPrisoners) || 0);
    prisons.civilianPrisoners = Math.max(0, Number(prisons.civilianPrisoners) || 0);

    const militaryTaken = Math.min(
        Math.max(0, Math.floor(military)),
        Math.max(0, (game.military.manpower || 0) - (game.military.wounded || 0))
    );
    game.military.manpower = Math.max(0, game.military.manpower - militaryTaken);
    game.military.mobilized = Math.max(0, (game.military.mobilized || 0) - militaryTaken);
    prisons.militaryPrisoners += militaryTaken;

    const revolutionaryTaken = Math.max(0, Math.floor(revolutionaries));
    const civilianTaken = Math.max(0, Math.floor(civilians));
    prisons.revolutionaryPrisoners += revolutionaryTaken;
    prisons.civilianPrisoners += civilianTaken;
    game.revolution.armedManpower = Math.max(0, (game.revolution.armedManpower || 0) - revolutionaryTaken);
    game.updateNationalPopulationMetrics?.();
    return { military: militaryTaken, revolutionaries: revolutionaryTaken, civilians: civilianTaken };
}

function registerPrisonerCharacter(character, category = 'revolutionaries') {
    if (!character || character.prisonRecordType) return false;
    const prisons = game.prisons || (game.prisons = { characterRecords: [] });
    prisons.characterRecords ||= [];
    if (!['military', 'revolutionaries', 'civilians'].includes(category)) category = 'civilians';
    const result = addPrisoners({ [category]: 1 });
    if (!result[category]) return false;
    character.prisonRecordType = category;
    prisons.characterRecords.push({ characterId: character.id, category });
    return true;
}

function captureMilitaryPrisoners(amount) {
    const captured = addPrisoners({ military: amount }).military;
    const m = game.military;
    if (m.manpower > 0) {
        const ratio = Math.min(1, captured / m.manpower);
        m.adultCivilianMobilized = Math.max(0, (m.adultCivilianMobilized || 0) * (1 - ratio));
        m.womenMobilized = Math.max(0, (m.womenMobilized || 0) * (1 - ratio));
    }
    return captured;
}

function calculateUprisingLossBreakdown(force, casualties, captureRate = 0.08) {
    const total = Math.min(Math.max(0, Math.floor(Number(force) || 0)), Math.max(0, Math.floor(Number(casualties) || 0)));
    const captured = Math.min(total, Math.round(total * Math.max(0, Math.min(0.35, captureRate))));
    const remaining = total - captured;
    const deaths = Math.min(remaining, Math.round(remaining * (0.12 + Math.random() * 0.10)));
    return { deaths, wounded: remaining - deaths, captured };
}

function simulateRevolutionClashes() {
    const r = game.revolution;
    const palestineScenario = game.theme?.id === "palestine-1936";
    if (palestineScenario && !r?.revolutionDeclared) return;
    if (r) {
        r.woundedRebels = Math.max(0, Number(r.woundedRebels) || 0);
        const rebelRecovery = Math.min(r.woundedRebels, Math.round(r.woundedRebels * 0.1));
        r.woundedRebels -= rebelRecovery;
        const mandateWounded = Math.max(0, Number(r.mandateSecurityWounded) || 0);
        const mandateRecovery = Math.min(mandateWounded, Math.round(mandateWounded * 0.1));
        r.mandateSecurityWounded = mandateWounded - mandateRecovery;
        r.mandateSecurityManpower = Math.max(0, Number(r.mandateSecurityManpower) || 0) + mandateRecovery;
    }
    if (!r || (!r.active && !r.civilWar) ||
        !['insurrection', 'revolution', 'civil_war'].includes(r.stage) && !r.civilWar) return;

    r.clashes ||= 0;
    r.governmentCasualties ||= 0;
    r.rebelCasualties ||= 0;
    r.governmentCaptives ||= 0;
    r.rebelCaptives ||= 0;
    if (!Number.isFinite(Number(r.armedManpower))) {
        r.armedManpower = Math.round(10000 + (r.armedSupport || 0) * 700);
    }

    const m = game.military;
    if (palestineScenario && !Number.isFinite(Number(r.mandateSecurityManpower))) r.mandateSecurityManpower = 25000;
    if (palestineScenario && !Number.isFinite(Number(r.mandateSecurityStrength))) r.mandateSecurityStrength = 65;
    const activeGovernmentForce = palestineScenario
        ? Math.max(0, Number(r.mandateSecurityManpower) || 0)
        : Math.max(0, m.manpower - m.wounded);
    const activeRebelForce = Math.max(0, r.armedManpower - r.woundedRebels);
    if (!activeGovernmentForce || !activeRebelForce) return;

    const investmentEffects = getPublicInvestmentEffects();
    const governmentMorale = Math.max(0.55, Math.min(1.25, 0.75 + (Number(r.mandateMorale ?? r.governmentResponse) || 0) / 300));
    const mandateEquipment = Math.max(0, Number(game.diplomacy?.powers?.find(power => power.id === "britain")?.militaryStrength) || 90);
    const governmentStrength = palestineScenario
        ? Math.max(0.25, (Number(r.mandateSecurityStrength) || 0) / 100 * (0.8 + mandateEquipment / 300) * governmentMorale)
        : Math.max(0.25, ((m.readiness || 0) + (m.equipment || 0) + (m.armyPower || 0)) / 300 * Math.max(0.35, Math.min(1.15, investmentEffects.militaryRatio)));
    const rebelMorale = Math.max(0.55, Math.min(1.35, 0.75 + (Number(r.fervor) || 0) / 250 + (Number(r.popularSupport) || 0) / 500));
    const rebelTraining = Math.max(0.7, Math.min(1.3, (0.85 + (Number(r.organization) || 0) / 250) * (0.8 + Math.max(0, Number(m.readiness) || 0) / 400 + Math.max(0, Number(m.equipment) || 0) / 250)));
    const rebelCommander = (game.characters || []).find(character => (r.leaders || []).includes(character.id));
    const commanderMartial = Number(rebelCommander?.stats?.martial ?? rebelCommander?.baseStats?.martial) || 0;
    const rebelLeadership = Math.max(0.8, Math.min(1.25, 0.9 + commanderMartial / 100));
    const rebelTechnology = 1 + Math.min(0.12, (Number(game.technology?.military) || 0) * 0.02);
    const rebelStrength = Math.max(0.2, (0.35 + (Number(r.armedSupport) || 0) / 100 + (Number(r.organization) || 0) / 125) * rebelMorale * rebelTraining * rebelLeadership * rebelTechnology);
    const district = palestineScenario && game.provinces?.length ? game.provinces[Math.floor(Math.random() * game.provinces.length)] : null;
    const terrainName = String(district?.name || "").toLowerCase();
    const rebelDefense = district?.rebelDefensivePosition ? 1.25 : /galilee|jerusalem|nablus|hebron/.test(terrainName) ? 1.1 : 1;
    const governmentDefense = district?.hasGarrison || r.mandateDefensivePosition ? 1.15 : 1;
    const ambushEffect = r.clashTactic === "ambush" ? 1.6 : 1;
    const governmentSupply = Math.max(0.7, Math.min(1.2, palestineScenario ? 0.85 + mandateEquipment / 300 : 0.85 + (Number(m.equipment) || 0) / 300));
    const rebelSupply = Math.max(0.65, Math.min(1.15, 0.7 + (Number(r.organization) || 0) / 300 + (Number(m.equipment) || 0) / 250));
    const intelligence = game.intelligenceSystem || {};
    const intelligenceEdge = palestineScenario
        ? Math.max(0.85, Math.min(1.15, 1 + ((Number(intelligence.domestic) || 0) - (Number(intelligence.counterIntel) || 0)) / 300))
        : 1;
    const forceBalance = Math.sqrt(activeRebelForce / activeGovernmentForce);
    const governmentEngagementRate = palestineScenario ? 0.025 + Math.random() * 0.04 : 0.04 + Math.random() * 0.08;
    const rebelEngagementRate = 0.08 + Math.random() * 0.12;
    const governmentEngaged = Math.max(1, Math.min(activeGovernmentForce, Math.round(activeGovernmentForce * governmentEngagementRate * Math.max(0.35, Math.min(1.5, forceBalance)))));
    const rebelEngaged = Math.max(1, Math.min(activeRebelForce, Math.round(activeRebelForce * rebelEngagementRate * Math.max(0.35, Math.min(1.5, 1 / forceBalance)))));
    const governmentLossRate = Math.max(0.002, Math.min(0.14, 0.025 * rebelStrength * rebelSupply * ambushEffect * intelligenceEdge / (Math.max(0.45, governmentStrength) * governmentDefense) * (Number(investmentEffects.soldierCasualtyMultiplier) || 1)));
    const rebelLossRate = Math.max(0.003, Math.min(0.2, 0.035 * governmentStrength * governmentSupply / (Math.max(0.35, rebelStrength) * rebelDefense * intelligenceEdge)));
    const governmentLossesRequested = Math.min(governmentEngaged, Math.round(governmentEngaged * governmentLossRate * (0.65 + Math.random() * 0.7)));
    const rebelLossesRequested = Math.min(rebelEngaged, Math.round(rebelEngaged * rebelLossRate * (0.65 + Math.random() * 0.7)));
    const governmentLossBreakdown = calculateUprisingLossBreakdown(governmentEngaged, governmentLossesRequested, 0.06 + Math.random() * 0.08);
    const rebelLossBreakdown = calculateUprisingLossBreakdown(rebelEngaged, rebelLossesRequested, 0.05 + Math.random() * 0.1);
    const { deaths: governmentDeaths, wounded: governmentWounded, captured: governmentCaptured } = governmentLossBreakdown;
    const { deaths: rebelDeaths, wounded: rebelWounded, captured: rebelsCaptured } = rebelLossBreakdown;
    const governmentLosses = palestineScenario
        ? { deaths: governmentDeaths, wounded: governmentWounded }
        : removeActiveMilitaryCasualties(governmentDeaths, governmentWounded);
    const capturedMilitary = palestineScenario ? governmentCaptured : captureMilitaryPrisoners(governmentCaptured);
    r.governmentDeaths = (Number(r.governmentDeaths) || 0) + governmentLosses.deaths;
    r.governmentWounded = (Number(r.governmentWounded) || 0) + governmentLosses.wounded;
    if (palestineScenario) {
        r.mandateSecurityManpower = Math.max(0, activeGovernmentForce - governmentDeaths - governmentWounded - governmentCaptured);
        r.mandateSecurityWounded = (Number(r.mandateSecurityWounded) || 0) + governmentWounded;
        r.mandateDeaths = (Number(r.mandateDeaths) || 0) + governmentDeaths;
        r.mandateWounded = (Number(r.mandateWounded) || 0) + governmentWounded;
    }
    r.armedManpower = Math.max(0, r.armedManpower - rebelDeaths);
    r.woundedRebels += rebelWounded;
    const capturedRebels = addPrisoners({ revolutionaries: rebelsCaptured }).revolutionaries;
    r.clashes += 1;
    r.governmentCasualties += governmentLosses.deaths + governmentLosses.wounded;
    r.rebelCasualties += rebelDeaths + rebelWounded;
    r.governmentCaptives += capturedMilitary;
    r.rebelCaptives += capturedRebels;
    r.deaths = (r.deaths || 0) + rebelDeaths;
    r.rebelDeaths = (Number(r.rebelDeaths) || 0) + rebelDeaths;
    r.rebelWounded = (Number(r.rebelWounded) || 0) + rebelWounded;
    r.lastClash = {
        date: game.date?.toISOString?.() || String(game.date),
        governmentDeaths: governmentLosses.deaths,
        governmentWounded: governmentLosses.wounded,
        governmentCaptured: capturedMilitary,
        rebelDeaths,
        rebelWounded,
        rebelCaptured: capturedRebels
    };
    r.frontScore = Math.max(-100, Math.min(100, (r.frontScore || 0) + (governmentLosses.deaths + governmentLosses.wounded + capturedMilitary > rebelDeaths + rebelWounded + capturedRebels ? -5 : 5)));
    game.military.warExhaustion = Math.min(100, (game.military.warExhaustion || 0) + 1.5);
    game.realm.stability = Math.max(0, (game.realm.stability || 0) - 1);
    if (capturedMilitary + capturedRebels > 0) game.realm.approval = Math.max(0, (game.realm.approval || 0) - 1);
    if (palestineScenario) {
        const totalReportedLosses = governmentLosses.deaths + governmentLosses.wounded + rebelDeaths + rebelWounded;
        const severity = Math.min(8, Math.ceil(totalReportedLosses / 35) + Math.ceil((capturedMilitary + capturedRebels) / 30));
        if (severity >= 2) {
            game.realm.approval = Math.max(0, (game.realm.approval || 0) - severity);
            game.realm.legitimacy = Math.max(0, (game.realm.legitimacy || 0) - Math.ceil(severity / 2));
            game.theme.communityRelations = Math.max(0, (game.theme.communityRelations || 0) - Math.ceil(severity / 2));
            game.revolution.governmentResponse = Math.min(100, (game.revolution.governmentResponse || 0) + severity);
            game.monthActions.push({ headline: "MANDATE CLASH DRAWS PUBLIC SCRUTINY", lead: `Casualties and detentions from the latest clash have prompted petitions, press criticism, and calls for an inquiry. Approval fell by ${severity} points; Mandate pressure rose.` });
            log(`PUBLIC BACKLASH: casualties and detentions after the clash trigger petitions and press scrutiny (approval -${severity}, Mandate pressure +${severity}).`);
        }
    }
    game.updateNationalPopulationMetrics?.();
    log(palestineScenario
        ? `ARMED UPRISING CLASH: Mandate forces lost ${governmentLosses.deaths} killed and ${governmentLosses.wounded} wounded; ${capturedMilitary} captured. Volunteers lost ${rebelDeaths} killed and ${rebelWounded} wounded; ${capturedRebels} captured.`
        : `CIVIL WAR CLASH: Government forces lost ${governmentLosses.deaths} killed and ${governmentLosses.wounded} wounded; ${capturedMilitary} captured. Rebels lost ${rebelDeaths} killed and ${rebelWounded} wounded; ${capturedRebels} captured.`);
    if (palestineScenario && typeof resolvePalestinianUprisingOutcome === "function") {
        resolvePalestinianUprisingOutcome();
    }
}

function applyPalestinianOperationLosses(side, requestedLosses, captureRate = 0.04) {
    const r = game.revolution;
    if (side === "rebels") {
        const wounded = Math.max(0, Number(r.woundedRebels) || 0);
        const available = Math.max(0, (Number(r.armedManpower) || 0) - wounded);
        const losses = calculateUprisingLossBreakdown(available, requestedLosses, captureRate);
        const captured = addPrisoners({ revolutionaries: losses.captured }).revolutionaries;
        r.armedManpower = Math.max(0, (Number(r.armedManpower) || 0) - losses.deaths);
        r.woundedRebels = wounded + losses.wounded;
        r.deaths = (Number(r.deaths) || 0) + losses.deaths;
        r.rebelDeaths = (Number(r.rebelDeaths) || 0) + losses.deaths;
        r.rebelWounded = (Number(r.rebelWounded) || 0) + losses.wounded;
        r.rebelCasualties = (Number(r.rebelCasualties) || 0) + losses.deaths + losses.wounded;
        r.rebelCaptives = (Number(r.rebelCaptives) || 0) + captured;
        return { ...losses, captured };
    }

    const available = Math.max(0, Number(r.mandateSecurityManpower) || 0);
    const losses = calculateUprisingLossBreakdown(available, requestedLosses, captureRate);
    r.mandateSecurityManpower = Math.max(0, available - losses.deaths - losses.wounded - losses.captured);
    r.mandateSecurityWounded = (Number(r.mandateSecurityWounded) || 0) + losses.wounded;
    r.mandateDeaths = (Number(r.mandateDeaths) || 0) + losses.deaths;
    r.mandateWounded = (Number(r.mandateWounded) || 0) + losses.wounded;
    r.governmentCasualties = (Number(r.governmentCasualties) || 0) + losses.deaths + losses.wounded;
    r.governmentCaptives = (Number(r.governmentCaptives) || 0) + losses.captured;
    return losses;
}

function estimatePalestinianOperationLosses(operation, success, province) {
    const r = game.revolution;
    const activeRebels = Math.max(0, (Number(r.armedManpower) || 0) - (Number(r.woundedRebels) || 0));
    const activeMandate = Math.max(0, Number(r.mandateSecurityManpower) || 0);
    const mandateEquipment = Math.max(0, Number(game.diplomacy?.powers?.find(power => power.id === "britain")?.militaryStrength) || 90);
    const rebelTechnology = 1 + Math.min(0.12, (Number(game.technology?.military) || 0) * 0.02);
    const mandateMorale = Math.max(0.55, Math.min(1.25, 0.75 + (Number(r.mandateMorale ?? r.governmentResponse) || 0) / 300));
    const mandateStrength = Math.max(0.3, (Number(r.mandateSecurityStrength) || 0) / 100 * (0.8 + mandateEquipment / 300) * mandateMorale);
    const commander = (game.characters || []).find(character => (r.leaders || []).includes(character.id));
    const martial = Number(commander?.stats?.martial ?? commander?.baseStats?.martial) || 0;
    const leadership = Math.max(0.8, Math.min(1.25, 0.9 + martial / 100));
    const rebelReadiness = 0.8 + (Number(game.military?.readiness) || 0) / 400 + (Number(game.military?.equipment) || 0) / 250;
    const rebelStrength = Math.max(0.25, (0.35 + (Number(r.armedSupport) || 0) / 100 + (Number(r.organization) || 0) / 125) * (0.75 + (Number(r.fervor) || 0) / 250 + (Number(r.popularSupport) || 0) / 500) * leadership * rebelReadiness * rebelTechnology);
    const ambush = operation === "patrolAmbush" ? 1.7 : operation === "outpostRaid" ? 1.15 : 1;
    const terrainName = String(province?.name || "").toLowerCase();
    const rebelCover = province?.rebelDefensivePosition || /galilee|jerusalem|nablus|hebron/.test(terrainName) ? 1.2 : 1;
    const mandateCover = province?.hasGarrison ? 1.15 : 1;
    const attackEdge = success ? 1.25 : 0.65;
    const defenseEdge = success ? 0.75 : 1.35;
    const intelligence = game.intelligenceSystem || {};
    const intelligenceEdge = Math.max(0.85, Math.min(1.15, 1 + ((Number(intelligence.domestic) || 0) - (Number(intelligence.counterIntel) || 0)) / 300));
    const rebelEngaged = Math.min(activeRebels, Math.round(activeRebels * (operation === "armedResistance" ? 0.18 + Math.random() * 0.16 : 0.08 + Math.random() * 0.08)));
    const mandateEngaged = Math.min(activeMandate, Math.round(activeMandate * (operation === "armedResistance" ? 0.02 + Math.random() * 0.025 : 0.006 + Math.random() * 0.012)));
    const rebelLosses = Math.round(rebelEngaged * Math.max(0.003, Math.min(0.18, 0.03 * mandateStrength / (rebelStrength * rebelCover * intelligenceEdge) * defenseEdge)));
    const mandateLosses = Math.round(mandateEngaged * Math.max(0.002, Math.min(0.16, 0.028 * rebelStrength * ambush * intelligenceEdge / (mandateStrength * mandateCover) * attackEdge)));
    return { rebels: Math.min(rebelEngaged, rebelLosses), mandate: Math.min(mandateEngaged, mandateLosses) };
}

function getPalestinianOperationCompletionDate(operation) {
    const duration = Math.max(1, Number(operation.duration) || 1);
    let startedAt = new Date(operation.startedAt);
    if (!Number.isFinite(startedAt.getTime())) {
        startedAt = new Date(game.date);
        const savedProgress = Math.max(0, Math.min(99, Number(operation.progress) || 0));
        const elapsedDays = savedProgress >= 99
            ? duration * 31
            : Math.round(duration * 31 * savedProgress / 100);
        startedAt.setDate(startedAt.getDate() - elapsedDays);
        operation.startedAt = startedAt.toISOString();
    }

    const firstResolution = new Date(startedAt);
    firstResolution.setDate(25);
    if (startedAt.getDate() >= 25) firstResolution.setMonth(firstResolution.getMonth() + 1);
    const completionDate = new Date(firstResolution);
    completionDate.setMonth(completionDate.getMonth() + duration - 1);
    return { startedAt, completionDate };
}

function updatePalestinianOperationProgress() {
    if (game.theme?.id !== "palestine-1936" || !game.revolution?.revolutionDeclared) return;
    const activeOperations = game.revolution?.activeOperations;
    if (!Array.isArray(activeOperations) || !activeOperations.length) return;

    activeOperations.forEach(operation => {
        const { startedAt, completionDate } = getPalestinianOperationCompletionDate(operation);
        const totalDuration = completionDate.getTime() - startedAt.getTime();
        const elapsed = new Date(game.date).getTime() - startedAt.getTime();
        operation.progress = totalDuration > 0
            ? Math.min(99, Math.max(0, Math.floor(elapsed / totalDuration * 100)))
            : 0;
    });
}

function simulatePalestinianOperations() {
    if (game.theme?.id !== "palestine-1936" || !game.revolution?.revolutionDeclared) return;
    const revolution = game.revolution;
    const activeOperations = Array.isArray(revolution.activeOperations) ? revolution.activeOperations : [];
    if (!activeOperations.length) return;
    updatePalestinianOperationProgress();

    const operation = activeOperations[0];
    const { completionDate } = getPalestinianOperationCompletionDate(operation);
    if (game.date < completionDate) return;

    const province = game.provinces.find(candidate => String(candidate.id) === String(operation.provinceId));
    if (!province) {
        revolution.activeOperations = activeOperations.slice(1);
        log(`Operation ended because its target district is no longer available.`);
        return;
    }

    operation.monthsRemaining = 0;

    const successChance = Math.max(0.35, Math.min(0.8,
        0.4 +
        (Number(revolution.organization) || 0) / 500 +
        (Number(revolution.popularSupport) || 0) / 1000 +
        (Number(revolution.armedSupport) || 0) / 1000 -
        (Number(revolution.governmentResponse) || 0) / 1000 +
        communityWorksClamp(province.infra, 0, 100) / 2000
    ));
    const success = Math.random() < successChance;
    const result = { name: operation.name, provinceName: province.name, success, date: game.date?.toISOString?.() || String(game.date) };

    if (operation.operationId === "generalStrike") {
        if (success) {
            revolution.popularSupport = Math.min(100, (Number(revolution.popularSupport) || 0) + 6);
            revolution.organization = Math.min(100, (Number(revolution.organization) || 0) + 5);
            revolution.revolutionaryLegitimacy = Math.min(100, (Number(revolution.revolutionaryLegitimacy) || 0) + 4);
            province.unrest = Math.min(100, (Number(province.unrest) || 0) + 3);
            result.detail = `The coordinated strike gained support and organization in ${province.name}.`;
        } else {
            revolution.governmentResponse = Math.min(100, (Number(revolution.governmentResponse) || 0) + 5);
            game.realm.stability = Math.max(0, (Number(game.realm.stability) || 0) - 2);
            result.detail = `The strike was disrupted in ${province.name}; Mandate pressure on organizers increased.`;
        }
    } else if (operation.operationId === "districtDefense") {
        if (success) {
            revolution.civilianProtection = Math.min(100, (Number(revolution.civilianProtection) || 0) + 12);
            revolution.popularSupport = Math.min(100, (Number(revolution.popularSupport) || 0) + 3);
            province.loyalty = Math.min(100, (Number(province.loyalty) || 0) + 5);
            result.detail = `Community protection networks strengthened in ${province.name}.`;
        } else {
            revolution.governmentResponse = Math.min(100, (Number(revolution.governmentResponse) || 0) + 4);
            result.detail = `Protection efforts in ${province.name} were disrupted; no change in control.`;
        }
    } else if (operation.operationId === "armedResistance") {
        const estimatedLosses = estimatePalestinianOperationLosses("armedResistance", success, province);
        const rebelLosses = applyPalestinianOperationLosses("rebels", estimatedLosses.rebels, 0.04);
        const volunteerLosses = rebelLosses.deaths + rebelLosses.wounded + rebelLosses.captured;
        let mandateLosses = { deaths: 0, wounded: 0, captured: 0 };
        if (success) {
            mandateLosses = applyPalestinianOperationLosses("mandate", estimatedLosses.mandate, 0.04);
            revolution.frontScore = Math.min(100, (Number(revolution.frontScore) || 0) + 8);
            revolution.armedSupport = Math.min(100, (Number(revolution.armedSupport) || 0) + 4);
            result.mandateLosses = mandateLosses.deaths + mandateLosses.wounded + mandateLosses.captured;
            result.detail = `An armed resistance operation in ${province.name} succeeded. Mandate force losses: ${mandateLosses.deaths} killed, ${mandateLosses.wounded} wounded, ${mandateLosses.captured} captured; volunteer losses: ${rebelLosses.deaths} killed, ${rebelLosses.wounded} wounded, ${rebelLosses.captured} captured.`;
        } else {
            revolution.frontScore = Math.max(-100, (Number(revolution.frontScore) || 0) - 6);
            revolution.governmentResponse = Math.min(100, (Number(revolution.governmentResponse) || 0) + 8);
            result.detail = `An armed resistance operation in ${province.name} was repelled. Volunteer losses: ${rebelLosses.deaths} killed, ${rebelLosses.wounded} wounded, ${rebelLosses.captured} captured; Mandate response increased.`;
        }
    } else if (operation.operationId === "outpostRaid" || operation.operationId === "patrolAmbush") {
        const estimatedLosses = estimatePalestinianOperationLosses(operation.operationId, success, province);
        const rebelLosses = applyPalestinianOperationLosses("rebels", estimatedLosses.rebels, 0.04);
        const volunteerLosses = rebelLosses.deaths + rebelLosses.wounded + rebelLosses.captured;
        const mandateLosses = success ? applyPalestinianOperationLosses("mandate", estimatedLosses.mandate, operation.operationId === "patrolAmbush" ? 0.08 : 0.04) : { deaths: 0, wounded: 0, captured: 0 };
        const totalMandateLosses = mandateLosses.deaths + mandateLosses.wounded + mandateLosses.captured;
        revolution.governmentResponse = Math.min(100, (Number(revolution.governmentResponse) || 0) + 8);
        if (success) {
            revolution.frontScore = Math.min(100, (Number(revolution.frontScore) || 0) + 4);
            revolution.armedSupport = Math.min(100, (Number(revolution.armedSupport) || 0) + 2);
            result.mandateLosses = totalMandateLosses;
            result.detail = `${operation.name} in ${province.name} succeeded. Mandate losses: ${mandateLosses.deaths} killed, ${mandateLosses.wounded} wounded, ${mandateLosses.captured} captured; volunteer losses: ${rebelLosses.deaths} killed, ${rebelLosses.wounded} wounded, ${rebelLosses.captured} captured. Mandate response intensified.`;
        } else {
            revolution.frontScore = Math.max(-100, (Number(revolution.frontScore) || 0) - 5);
            result.detail = `${operation.name} in ${province.name} failed. Volunteer losses: ${rebelLosses.deaths} killed, ${rebelLosses.wounded} wounded, ${rebelLosses.captured} captured; Mandate response intensified.`;
        }
        if (typeof recordPalestineConduct === "function") recordPalestineConduct(operation.name, 5);
    }

    revolution.operationsHistory ||= [];
    revolution.operationsHistory.unshift(result);
    revolution.operationsHistory = revolution.operationsHistory.slice(0, 10);
    revolution.activeOperations = activeOperations.slice(1);
    game.generationalTimeline.unshift({
        year: game.date.getFullYear(),
        text: `ALTERNATE HISTORY: ${result.detail}`
    });
    log(`${result.success ? "OPERATION COMPLETE" : "OPERATION FAILED"}: ${result.detail}`);
    game.updateNationalPopulationMetrics?.();
    if (typeof resolvePalestinianUprisingOutcome === "function") {
        resolvePalestinianUprisingOutcome();
    }
    updateUI();
}

function releaseNonMilitaryPrisoners() {
    const prisons = game.prisons;
    if (!prisons) return 0;
    const releasedRevolutionaries = Math.floor((prisons.revolutionaryPrisoners || 0) * 0.5);
    const releasedCivilians = Math.floor((prisons.civilianPrisoners || 0) * 0.5);
    const released = releasedRevolutionaries + releasedCivilians;
    if (!released) {
        log('No revolutionary or civilian prisoners are available for amnesty.');
        return 0;
    }
    prisons.revolutionaryPrisoners = Math.ceil((prisons.revolutionaryPrisoners || 0) * 0.5);
    prisons.civilianPrisoners = Math.ceil((prisons.civilianPrisoners || 0) * 0.5);
    let remainingRevolutionaries = releasedRevolutionaries;
    let remainingCivilians = releasedCivilians;
    prisons.characterRecords = (prisons.characterRecords || []).filter(record => {
        if (record.category === 'military') return true;
        if (record.category === 'revolutionaries' && remainingRevolutionaries <= 0) return true;
        if (record.category === 'civilians' && remainingCivilians <= 0) return true;
        const character = game.characters?.find(candidate => candidate.id === record.characterId);
        if (character) {
            character.status = 'Active';
            character.imprisoned = false;
            delete character.prisonRecordType;
        }
        if (record.category === 'revolutionaries') remainingRevolutionaries--;
        else remainingCivilians--;
        return false;
    });
    prisons.totalReleased = (prisons.totalReleased || 0) + released;
    game.realm.approval = Math.min(100, (game.realm.approval || 0) + 3);
    game.realm.stability = Math.min(100, (game.realm.stability || 0) + 2);
    game.updateNationalPopulationMetrics?.();
    log(`Amnesty released ${released.toLocaleString()} non-military prisoners. Military captives remain detained.`);
    if (typeof updateUI === 'function') updateUI();
    return released;
}

function simulatePrisonSystem() {
    const prisons = game.prisons || (game.prisons = {});
    const totalPrisoners = (prisons.militaryPrisoners || 0) +
        (prisons.revolutionaryPrisoners || 0) +
        (prisons.civilianPrisoners || 0);
    const overcrowding = totalPrisoners > (prisons.capacity || 10000);
    const costPerPrisoner = (prisons.monthlyCostPerPrisoner || 0.00001) * (overcrowding ? 1.5 : 1);
    prisons.currentMonthlyCost = +(totalPrisoners * costPerPrisoner).toFixed(5);
    if (overcrowding && totalPrisoners > 0) {
        game.realm.stability = Math.max(0, (game.realm.stability || 0) - 0.2);
    }
    game.updateNationalPopulationMetrics?.();
}

function getPlayerWarStrength() {
    const m = game.military || {};
    const readiness = Math.max(0, Math.min(100, Number(m.readiness) || 0));
    const manpower = Math.max(0, Math.min(100, ((Number(m.manpower) || 0) / 4200)));
    const exhaustionPenalty = (Number(m.warExhaustion) || 0) * 0.12;
    const militaryTechnology = Math.min(10, (Number(game.technology?.military) || 0) * 0.02);
    return Math.max(0, Math.min(100,
        (Number(m.armyPower) || 0) * 0.38 +
        (Number(m.equipment) || 0) * 0.22 +
        readiness * 0.22 +
        manpower * 0.18 -
        exhaustionPenalty +
        militaryTechnology
    ));
}

function getWarCampaign(power) {
    if (!power.warCampaign) {
        power.warCampaign = {
            frontScore: 0,
            enemyReadiness: 100,
            playerCasualties: 0,
            enemyCasualties: 0,
            battlesWon: 0,
            battlesLost: 0,
            reports: []
        };
    }
    const campaign = power.warCampaign;
    campaign.frontScore = Math.max(-100, Math.min(100, Number(campaign.frontScore) || 0));
    campaign.enemyReadiness = Math.max(0, Math.min(100, Number.isFinite(Number(campaign.enemyReadiness)) ? Number(campaign.enemyReadiness) : 100));
    campaign.playerCasualties = Math.max(0, Number(campaign.playerCasualties) || 0);
    campaign.woundedCasualties = Math.max(0, Number(campaign.woundedCasualties) || 0);
    campaign.enemyCasualties = Math.max(0, Number(campaign.enemyCasualties) || 0);
    campaign.battlesWon = Math.max(0, Number(campaign.battlesWon) || 0);
    campaign.battlesLost = Math.max(0, Number(campaign.battlesLost) || 0);
    campaign.reports ||= [];
    return campaign;
}

function resetWarCampaign(power) {
    power.warCampaign = {
        frontScore: 0,
        enemyReadiness: 100,
        playerCasualties: 0,
        woundedCasualties: 0,
        enemyCasualties: 0,
        battlesWon: 0,
        battlesLost: 0,
        reports: []
    };
    return power.warCampaign;
}

function recordWarReport(power, report) {
    const campaign = getWarCampaign(power);
    campaign.reports.unshift(report);
    campaign.reports = campaign.reports.slice(0, 8);
}

function checkWarFrontOutcome(power, campaign = getWarCampaign(power)) {
    if (!power.war || campaign.outcome || campaign.outcomePending) return;
    if (campaign.frontScore >= 100) {
        campaign.frontScore = 100;
        campaign.outcomePending = 'victory';
    } else if (campaign.frontScore <= -100) {
        campaign.frontScore = -100;
        campaign.outcomePending = 'defeat';
    }
}

function processPendingWarDecision() {
    if (game.activeEvent || typeof triggerEventModal !== 'function') return false;
    const power = (game.diplomacy?.powers || []).find(candidate =>
        candidate.war && candidate.warCampaign?.outcomePending
    );
    if (!power) return false;

    const campaign = getWarCampaign(power);
    const victory = campaign.outcomePending === 'victory';
    const result = victory ? 'decisive victory' : 'strategic defeat';
    const latestReports = campaign.reports.slice(0, 5).map(report =>
        `${report.type}: ${report.result} — ${report.detail}`
    ).join('\n');
    const context = [
        `Frontline: ${campaign.frontScore > 0 ? '+' : ''}${campaign.frontScore}/100 (${result}).`,
        `Battles: ${campaign.battlesWon} won, ${campaign.battlesLost} lost.`,
        `Our campaign losses: ${campaign.playerCasualties.toLocaleString()} killed; ${campaign.woundedCasualties?.toLocaleString?.() || 0} wounded.`,
        `Estimated enemy losses: ${campaign.enemyCasualties.toLocaleString()}.`,
        `Enemy readiness: ${Math.round(campaign.enemyReadiness)}%.`,
        `War exhaustion: ${Math.round(game.military?.warExhaustion || 0)}%.`,
        `Recent field reports:\n${latestReports || 'No field reports recorded.'}`
    ].join('\n');

    const event = {
        id: `war-front-${victory ? 'victory' : 'defeat'}-${power.id}-${game.totalMonthsPassed || 0}`,
        category: 'MILITARY CAMPAIGN',
        severity: 'Critical',
        title: victory ? `DECISIVE VICTORY OVER ${power.name.toUpperCase()}` : `FRONT COLLAPSE IN ${power.name.toUpperCase()}`,
        desc: victory
            ? `Our forces have reached the enemy's breaking point. The high command reports that ${power.name} can no longer hold the front. The campaign is at its limit; the Crown must decide whether to accept surrender terms or negotiate a settlement.\n\n${context}`
            : `Enemy forces have broken through our defensive line and the front has collapsed. The high command requests authority to accept a ceasefire or continue the war despite the losses.\n\n${context}`,
        choices: victory ? [
            {
                text: 'Accept enemy surrender and end the war',
                consequenceText: 'War ends. Prestige, stability, approval, and relations improve.',
                act: () => concludeWarCampaign(power, 'victory-surrender')
            },
            {
                text: 'Negotiate a settlement and reparations',
                consequenceText: 'War ends with reparations, but the peace is less generous.',
                act: () => concludeWarCampaign(power, 'victory-settlement')
            }
        ].concat((game.colonies || []).some(colony => String(colony.sourcePowerId) === String(power.id)) ? [] : [{
            text: `Establish a Crown colony in ${power.name}`,
            consequenceText: 'Costs $1.50B to establish. Gains strategic resources and revenue, but occupation creates resistance and ongoing costs.',
            act: () => concludeWarCampaign(power, 'victory-colonization')
        }]) : [
            {
                text: 'Accept a ceasefire and save what remains',
                consequenceText: 'War ends, but defeat damages prestige, approval, and stability.',
                act: () => concludeWarCampaign(power, 'defeat-ceasefire')
            },
            {
                text: 'Reject the ceasefire and continue fighting',
                consequenceText: 'The army regroups at -60 front points; casualties and exhaustion continue.',
                act: () => continueWarAfterDefeat(power)
            }
        ]
    };
    triggerEventModal(event);
    return true;
}

function concludeWarCampaign(power, resolution) {
    const campaign = getWarCampaign(power);
    const victory = resolution.startsWith('victory');
    const m = game.military;
    const realm = game.realm;
    if (resolution === 'victory-colonization' &&
        ((realm.treasury || 0) < 1.5 || (game.colonies || []).some(colony => String(colony.sourcePowerId) === String(power.id)))) {
        log((realm.treasury || 0) < 1.5
            ? 'The Crown cannot establish colonial administration without $1.50B available.'
            : `${power.name} already has a colony under Crown administration.`);
        campaign.outcomePending = 'victory';
        return;
    }
    const relationsChange = resolution === 'victory-surrender' ? 25
        : resolution === 'victory-settlement' ? 8
            : resolution === 'victory-colonization' ? -20 : 10;

    power.war = false;
    if (m.recurringCityStrikes) m.recurringCityStrikes[String(power.id)] = false;
    power.embargo = false;
    power.boycotted = false;
    power.sanctions = 0;
    power.relations = Math.max(-100, Math.min(100, (power.relations || 0) + relationsChange));
    m.activeOperations = (m.activeOperations || []).filter(op => String(op.targetId) !== String(power.id));

    if (resolution === 'victory-surrender') {
        realm.prestige = (realm.prestige || 0) + 35;
        realm.stability = Math.min(100, (realm.stability || 0) + 6);
        realm.approval = Math.min(100, (realm.approval || 0) + 5);
    } else if (resolution === 'victory-settlement') {
        realm.prestige = (realm.prestige || 0) + 20;
        realm.stability = Math.min(100, (realm.stability || 0) + 3);
        realm.treasury = +(realm.treasury + 1.25).toFixed(2);
    } else if (resolution === 'victory-colonization') {
        game.colonies ||= [];
        realm.treasury = +(realm.treasury - 1.5).toFixed(2);
        realm.prestige = (realm.prestige || 0) + 25;
        realm.stability = Math.max(0, (realm.stability || 0) - 6);
        realm.approval = Math.max(0, (realm.approval || 0) - 4);
        game.colonies.push({
            id: `colony-${power.id}`,
            name: `${power.name} Overseas Territory`,
            sourcePowerId: power.id,
            population: Math.max(0, Number(power.population) || 1.2),
            resource: power.colonialResource || 'Strategic minerals and trade',
            loyalty: 32,
            unrest: 48,
            development: 38,
            monthlyRevenue: 0.35,
            monthlyAdministrationCost: 0.22,
            foundedAt: game.date?.toISOString?.() || String(game.date)
        });
        log(`Colonial administration established in the former territory of ${power.name}. Initial occupation and administrative setup cost $1.50B.`);
    } else {
        realm.prestige = Math.max(0, (realm.prestige || 0) - 20);
        realm.stability = Math.max(0, (realm.stability || 0) - 8);
        realm.approval = Math.max(0, (realm.approval || 0) - 5);
        realm.treasury = Math.max(0, +(realm.treasury - 1).toFixed(2));
    }

    campaign.outcome = victory ? 'victory' : 'defeat';
    campaign.outcomePending = null;
    campaign.resolution = resolution;
    campaign.completedAt = game.date?.toISOString?.() || String(game.date);
    m.completedCampaigns ||= [];
    m.completedCampaigns.unshift({
        targetName: power.name,
        outcome: campaign.outcome,
        resolution,
        finalFrontScore: campaign.frontScore,
        playerCasualties: campaign.playerCasualties,
        woundedCasualties: campaign.woundedCasualties,
        enemyCasualties: campaign.enemyCasualties,
        battlesWon: campaign.battlesWon,
        battlesLost: campaign.battlesLost,
        date: campaign.completedAt
    });
    m.completedCampaigns = m.completedCampaigns.slice(0, 10);
    recordWarReport(power, {
        type: 'Campaign concluded',
        result: victory ? 'Victory' : 'Defeat',
        detail: `War ended by ${resolution.replace('-', ' ')}.`,
        ownDeaths: campaign.playerCasualties,
        ownWounded: campaign.woundedCasualties || 0,
        enemyLosses: campaign.enemyCasualties,
        date: campaign.completedAt
    });

    if (!(game.diplomacy?.powers || []).some(candidate => candidate.war)) {
        const demobilized = Math.floor((m.mobilized || 0) * 0.6);
        const demobilizedRatio = (m.mobilized || 0) > 0 ? demobilized / m.mobilized : 0;
        m.mobilized = Math.max(0, (m.mobilized || 0) - demobilized);
        m.reserves = (m.reserves || 0) + demobilized;
        m.manpower = Math.max(0, (m.manpower || 0) - demobilized);
        m.adultCivilianMobilized = Math.max(0, (m.adultCivilianMobilized || 0) * (1 - demobilizedRatio));
        m.womenMobilized = Math.max(0, (m.womenMobilized || 0) * (1 - demobilizedRatio));
    }
    log(`${victory ? 'VICTORY' : 'DEFEAT'}: War with ${power.name} concluded by ${resolution.replace('-', ' ')}.`);
}

function continueWarAfterDefeat(power) {
    const campaign = getWarCampaign(power);
    campaign.outcomePending = null;
    campaign.frontScore = -60;
    campaign.enemyReadiness = Math.max(35, campaign.enemyReadiness);
    game.realm.stability = Math.max(0, (game.realm.stability || 0) - 5);
    game.realm.approval = Math.max(0, (game.realm.approval || 0) - 5);
    game.military.readiness = Math.max(0, (game.military.readiness || 0) - 10);
    recordWarReport(power, {
        type: 'Emergency decision',
        result: 'War continues',
        detail: 'The Crown rejected a ceasefire. The army is regrouping at -60 front points.',
        ownDeaths: 0,
        ownWounded: 0,
        enemyLosses: 0,
        date: game.date?.toISOString?.() || String(game.date)
    });
    log(`The Crown rejected a ceasefire with ${power.name}. The army is regrouping at -60 front points.`);
}

function simulateColonies() {
    if (!Array.isArray(game.colonies)) game.colonies = [];
    game.colonies.forEach(colony => {
        const unrest = Math.max(0, Math.min(100, Number(colony.unrest) || 0));
        const loyalty = Math.max(0, Math.min(100, Number(colony.loyalty) || 0));
        const administrationCost = Number(colony.monthlyAdministrationCost) || 0.22;
        const revenue = (Number(colony.monthlyRevenue) || 0.35) * (loyalty / 100) * (1 - unrest / 150);
        const securityCost = unrest >= 65 ? 0.12 : 0;
        game.realm.treasury = Math.max(0, +(game.realm.treasury + revenue - administrationCost - securityCost).toFixed(2));

        if (colony.independenceStatus === 'war') {
            simulateColonyIndependenceWar(colony);
        } else if (unrest >= 40 && loyalty < 40) {
            colony.unrest = Math.min(100, unrest + 0.45);
            colony.loyalty = Math.max(0, loyalty - 0.25);
        } else if (unrest >= 55) {
            colony.unrest = Math.min(100, unrest + 0.8);
            colony.loyalty = Math.max(0, loyalty - 0.4);
            game.realm.stability = Math.max(0, game.realm.stability - 0.15);
        } else {
            colony.unrest = Math.max(0, unrest - 0.25);
            colony.loyalty = Math.min(100, loyalty + 0.2);
        }

        if (!colony.independenceStatus &&
            colony.unrest >= 65 &&
            colony.loyalty <= 30 &&
            Math.random() < 0.04) {
            queueColonyIndependenceDeclaration(colony);
        }
    });
}

function queueColonyIndependenceDeclaration(colony) {
    const power = (game.diplomacy?.powers || []).find(candidate =>
        String(candidate.id) === String(colony.sourcePowerId)
    );
    if (!power) return;

    colony.independenceStatus = 'declared';
    game.aiDirector ||= {};
    game.aiDirector.eventQueue ||= [];
    game.aiDirector.eventQueue.push({
        id: `colony-independence-${colony.id}-${game.totalMonthsPassed || 0}`,
        category: 'COLONIAL CRISIS',
        severity: 'Critical',
        title: `${power.name.toUpperCase()} COLONY DECLARES INDEPENDENCE`,
        desc: `${colony.name} has declared independence. Unrest has reached ${Math.round(colony.unrest)}% and local loyalty has fallen to ${Math.round(colony.loyalty)}%. The Crown must recognize the new state or order the armed forces to suppress the rebellion.`,
        choices: [
            {
                text: 'Recognize independence and withdraw the administration',
                consequenceText: 'The colony leaves Crown control peacefully; its administration costs and revenues end.',
                act: () => resolveColonyIndependence(colony, false)
            },
            {
                text: 'Fight to retain the colony',
                consequenceText: 'Starts an independence war with monthly casualties, frontline progress, and a risk of losing the territory.',
                act: () => startColonyIndependenceWar(colony)
            }
        ]
    });
}

function resolveColonyIndependence(colony, suppressed) {
    const colonyIndex = (game.colonies || []).indexOf(colony);
    if (colonyIndex < 0) return;
    if (suppressed) {
        colony.independenceStatus = 'suppressed';
        colony.unrest = Math.max(45, (Number(colony.unrest) || 0) - 25);
        colony.loyalty = Math.max(10, Number(colony.loyalty) || 0);
        colony.independenceRebelManpower = 0;
    } else {
        game.colonies.splice(colonyIndex, 1);
        colony.independenceStatus = 'independent';
    }
    game.realm.stability = Math.max(0, (game.realm.stability || 0) - (suppressed ? 7 : 2));
    game.realm.approval = Math.max(0, (game.realm.approval || 0) - (suppressed ? 6 : 1));
    log(suppressed
        ? `${colony.name} was brought back under Crown control after its independence revolt.`
        : `${colony.name} is now an independent state. Crown administration, revenue, and costs have ended.`);
}

function startColonyIndependenceWar(colony) {
    colony.independenceStatus = 'war';
    colony.independenceFrontScore = 0;
    colony.independenceRebelManpower = Math.min(
        200000,
        Math.max(10000, Math.round((Number(colony.population) || 1) * 1000))
    );
    colony.independenceGovernmentDeaths = 0;
    colony.independenceRebelLosses = 0;
    colony.independenceMonthsAtWar = 0;
    game.realm.stability = Math.max(0, (game.realm.stability || 0) - 5);
    game.realm.approval = Math.max(0, (game.realm.approval || 0) - 4);
    log(`${colony.name} has risen in armed revolt. The independence war has begun.`);
}

function simulateColonyIndependenceWar(colony) {
    const military = game.military || {};
    const deployable = Math.max(0, (Number(military.manpower) || 0) - (Number(military.wounded) || 0));
    const governmentStrength = deployable > 0
        ? Math.max(0.25, ((Number(military.readiness) || 0) + (Number(military.equipment) || 0) + (Number(military.armyPower) || 0)) / 300)
        : 0.1;
    const rebels = Math.max(0, Number(colony.independenceRebelManpower) || 0);
    const rebelStrength = Math.max(0.25, 0.7 + (Number(colony.unrest) || 0) / 100 + (100 - (Number(colony.loyalty) || 0)) / 200);
    const casualtyMultiplier = getPublicInvestmentEffects().soldierCasualtyMultiplier;
    const requestedDeaths = Math.round((50 + Math.random() * 100) * rebelStrength / Math.max(0.25, governmentStrength) * casualtyMultiplier);
    const casualties = removeActiveMilitaryCasualties(requestedDeaths, Math.round(requestedDeaths * 3.5));
    const rebelLosses = Math.min(
        rebels,
        Math.round((100 + Math.random() * 200) * governmentStrength / rebelStrength)
    );
    colony.independenceGovernmentDeaths = (colony.independenceGovernmentDeaths || 0) + casualties.deaths;
    colony.independenceRebelLosses = (colony.independenceRebelLosses || 0) + rebelLosses;
    colony.independenceRebelManpower = Math.max(0, rebels - rebelLosses);
    colony.independenceMonthsAtWar = (colony.independenceMonthsAtWar || 0) + 1;
    colony.independenceFrontScore = Math.max(-100, Math.min(100,
        (Number(colony.independenceFrontScore) || 0) +
        Math.round((governmentStrength - rebelStrength) * 5 + Math.random() * 4 - 2)
    ));

    if (colony.independenceFrontScore >= 100 || colony.independenceRebelManpower <= 0) {
        resolveColonyIndependence(colony, true);
        return;
    }
    if (colony.independenceFrontScore <= -100 || deployable <= casualties.deaths) {
        resolveColonyIndependence(colony, false);
        return;
    }
    if (colony.independenceMonthsAtWar % 3 === 0) {
        log(`Independence war in ${colony.name}: Crown front ${colony.independenceFrontScore > 0 ? '+' : ''}${colony.independenceFrontScore}/100, ${colony.independenceRebelManpower.toLocaleString()} rebel fighters remain.`);
    }
}

function simulateMilitaryOperations() {
    const m = game.military;
    if (!m) return;
    m.activeOperations ||= [];
    m.warHistory ||= [];
    const soldierCasualtyMultiplier = getPublicInvestmentEffects().soldierCasualtyMultiplier;

    const remaining = [];
    m.activeOperations.forEach(op => {
        op.progress = Math.min(100, (op.progress || 0) + Math.round(100 / (op.duration || 2)));
        op.monthsRemaining = Math.max(0, (op.monthsRemaining || op.duration || 1) - 1);

        const intensity = Number(op.intensity) || 1;
        const casualtyIntensity = op.operationId === 'cityStrike'
            ? intensity * Math.min(1, (Number(op.manpowerCost) || 0) / 2500)
            : intensity;
        const requestedDeaths = Math.round((25 + Math.random() * 130) * casualtyIntensity * soldierCasualtyMultiplier);
        const requestedWounded = Math.round(requestedDeaths * (3 + Math.random() * 2));
        const casualties = removeActiveMilitaryCasualties(requestedDeaths, requestedWounded);
        const { deaths, wounded } = casualties;
        op.casualtyDeaths = (op.casualtyDeaths || 0) + deaths;
        op.casualtyWounded = (op.casualtyWounded || 0) + wounded;
        m.warExhaustion = Math.min(100, (m.warExhaustion || 0) + 1.2 * intensity);
        m.readiness = Math.max(0, (m.readiness || 0) - 0.8 * intensity);

        if (op.monthsRemaining <= 0) {
            const p = game.diplomacy?.powers?.find(x => String(x.id) === String(op.targetId));
            const campaign = p ? getWarCampaign(p) : null;
            const enemyStrength = p
                ? (Number(p.militaryStrength) || 65) * (campaign.enemyReadiness / 100)
                : 65;
            const baseChance = op.operationId === 'sabotage' ? 0.65 : op.operationId === 'cityStrike' ? 0.52 : 0.58;
            const successChance = Math.max(0.25, Math.min(0.85, baseChance + (getPlayerWarStrength() - enemyStrength) * 0.008));
            const success = Math.random() < successChance;
            let civilianLosses = 0;
            if (p) {
                const shift = success
                    ? (op.operationId === 'offensive' ? 12 : op.operationId === 'cityStrike' ? 6 : op.operationId === 'sabotage' ? 5 : 4)
                    : (op.operationId === 'offensive' ? -9 : op.operationId === 'cityStrike' ? -6 : -4);
                const enemyLosses = success
                    ? Math.round((op.casualtyDeaths || deaths) * 1.4)
                    : Math.round((op.casualtyDeaths || deaths) * 0.5);
                if (op.operationId === 'cityStrike') {
                    civilianLosses = success
                        ? Math.round(250 + Math.random() * 1000)
                        : Math.round(75 + Math.random() * 325);
                    p.population = Math.max(0, (Number(p.population) || 0) - civilianLosses / 1000000);
                    p.civilianCasualties = (Number(p.civilianCasualties) || 0) + civilianLosses;
                    p.economicDamage = Math.min(100, (Number(p.economicDamage) || 0) + (success ? 8 : 3));
                    p.trade = Math.max(0, (Number(p.trade) || 0) - (success ? 0.25 : 0.1));
                    game.realm.approval = Math.max(0, (game.realm.approval || 0) - (success ? 6 : 3));
                    game.realm.prestige = Math.max(0, (game.realm.prestige || 0) - (success ? 8 : 4));
                    game.realm.stability = Math.max(0, (game.realm.stability || 0) - 2);
                    p.relations = Math.max(-100, (Number(p.relations) || 0) - (success ? 18 : 10));
                }
                campaign.frontScore = Math.max(-100, Math.min(100, campaign.frontScore + shift));
                checkWarFrontOutcome(p, campaign);
                campaign.playerCasualties += op.casualtyDeaths || deaths;
                campaign.woundedCasualties += op.casualtyWounded || wounded;
                campaign.enemyCasualties += enemyLosses;
                campaign.battlesWon += success ? 1 : 0;
                campaign.battlesLost += success ? 0 : 1;
                if (success) campaign.enemyReadiness = Math.max(0, campaign.enemyReadiness - (op.operationId === 'offensive' ? 12 : op.operationId === 'cityStrike' ? 10 : 5));
                recordWarReport(p, {
                    type: op.name,
                    result: success ? 'Success' : 'Failure',
                    detail: success
                        ? op.operationId === 'cityStrike'
                            ? `The strike damaged urban infrastructure and shifted the front ${shift} points. Estimated civilian casualties: ${civilianLosses.toLocaleString()}. Diplomatic fallout is severe.`
                            : `${op.name} succeeded and shifted the front ${shift} points in our favor.`
                        : op.operationId === 'cityStrike'
                            ? `The strike failed to achieve its military objective. Estimated civilian casualties: ${civilianLosses.toLocaleString()}; diplomatic fallout followed.`
                            : `${op.name} failed; the front shifted ${Math.abs(shift)} points against us.`,
                    ownDeaths: op.casualtyDeaths || deaths,
                    ownWounded: op.casualtyWounded || wounded,
                    enemyLosses,
                    civilianLosses,
                    date: game.date?.toISOString?.() || String(game.date)
                });
            }
            if (p) {
                p.borderTension = success
                    ? Math.max(0, (p.borderTension || 0) - (op.operationId === 'offensive' ? 8 : 4))
                    : Math.min(100, (p.borderTension || 0) + 7);
            }
            if (success) {
                if (op.operationId !== 'cityStrike') {
                    game.realm.prestige = (game.realm.prestige || 0) + (op.operationId === 'offensive' ? 8 : 4);
                }
                game.military.readiness = Math.min(150, (game.military.readiness || 0) + 2);
                log(`OPERATION COMPLETE: ${op.name} achieved its objectives against ${op.targetName}.`);
            } else {
                game.realm.approval = Math.max(0, (game.realm.approval || 0) - 3);
                log(`OPERATION FAILED: ${op.name} did not achieve its objectives against ${op.targetName}.`);
            }
            m.warHistory.unshift({
                date: game.date?.toISOString?.() || String(game.date),
                name: op.name,
                targetName: op.targetName,
                success,
                deaths,
                wounded
            });
            m.warHistory = m.warHistory.slice(0, 20);
        } else {
            remaining.push(op);
        }
    });
    m.activeOperations = remaining;

    Object.keys(m.recurringCityStrikes || {}).forEach(powerId => {
        if (!m.recurringCityStrikes[powerId]) return;
        const power = (game.diplomacy?.powers || []).find(candidate => String(candidate.id) === String(powerId));
        if (!power?.war) {
            m.recurringCityStrikes[powerId] = false;
            if (m.recurringCityStrikeWaiting) delete m.recurringCityStrikeWaiting[powerId];
            log(`Automatic city strikes stopped because the war with ${power?.name || powerId} has ended or is being resolved.`);
            return;
        }
        if (power.warCampaign?.outcome) resetWarCampaign(power);
        const campaign = getWarCampaign(power);
        if (campaign?.outcomePending) {
            m.recurringCityStrikeWaiting ||= {};
            m.recurringCityStrikeWaiting[powerId] = 'war-decision';
            return;
        }
        if (m.activeOperations.some(operation => String(operation.targetId) === String(powerId))) return;
        m.recurringCityStrikeWaiting ||= {};
        if ((Number(game.realm.treasury) || 0) < 1.5) {
            if (m.recurringCityStrikeWaiting[powerId] !== 'funds') {
                log(`Automatic city strikes against ${power.name} are waiting for $1.50B in available funds.`);
            }
            m.recurringCityStrikeWaiting[powerId] = 'funds';
            return;
        }
        const availableManpower = game.getDeployableMilitaryManpower();
        if (availableManpower < 1) {
            if (m.recurringCityStrikeWaiting[powerId] !== 'manpower') {
                log(`Automatic city strikes against ${power.name} are waiting for deployable personnel.`);
            }
            m.recurringCityStrikeWaiting[powerId] = 'manpower';
            return;
        }
        if (typeof launchMilitaryOperation === 'function') {
            launchMilitaryOperation('cityStrike', powerId, true);
        }
    });
}

// Procurement contracts move from signed contracts to delivered capability over time.
function simulateProcurementPrograms() {
    const military = game.military;
    if (!military) return;
    military.procurementHistory ||= [];
    military.procurementPrograms ||= [];

    military.procurementPrograms.forEach(program => {
        if (program.status !== "In Production") return;

        program.monthsCompleted = Math.min(program.duration, (program.monthsCompleted || 0) + 1);
        program.progress = Math.round((program.monthsCompleted / program.duration) * 100);

        if (!program.midpointDelivered && program.monthsCompleted >= Math.ceil(program.duration / 2)) {
            program.midpointDelivered = true;
            military.equipment = Math.min(100, (military.equipment || 0) + program.midpointEquipmentGain);
            log(`${program.name}: first delivery received. Equipment +${program.midpointEquipmentGain}.`);
            game.monthActions.push({
                headline: `DEFENSE DELIVERY: ${program.name.toUpperCase()}`,
                lead: `The first shipment from the ${program.name} contract has entered service. Equipment readiness is beginning to improve.`
            });
        }

        if (program.monthsCompleted >= program.duration) {
            program.status = "Completed";
            military.readiness = Math.min(150, (military.readiness || 0) + program.readinessGain);
            military.modernization = Math.min(100, (military.modernization || 0) + program.modernizationGain);
            military.equipment = Math.min(100, (military.equipment || 0) + program.equipmentGain);
            if (program.powerField) military[program.powerField] = Math.min(100, (military[program.powerField] || 0) + program.powerGain);
            military.procurementHistory.push({ date: game.date.toISOString(), name: program.name, cost: program.cost, readinessGain: program.readinessGain, modernizationGain: program.modernizationGain, equipmentGain: program.equipmentGain, powerField: program.powerField, powerGain: program.powerGain });
            log(`PROCUREMENT COMPLETE: ${program.name}. Military capability delivered.`);
            game.monthActions.push({
                headline: `MILITARY PROGRAM COMPLETED: ${program.name.toUpperCase()}`,
                lead: `${program.name} has reached full deployment. Readiness +${program.readinessGain}, modernization +${program.modernizationGain}, and equipment +${program.equipmentGain}.`
            });
        }
    });
}

// DELAYED CONSEQUENCES PROCESSOR
function processDelayedEffects() {
    if (!Array.isArray(game.delayedEffects)) return;

    const currentMonth = game.totalMonthsPassed || 0;
    const remaining = [];

    game.delayedEffects.forEach(effect => {
        if (currentMonth >= effect.executeAtMonth) {
            try {
                if (typeof effect.act === 'function') effect.act();
            } catch (e) {
                console.error("Error executing delayed effect:", effect.title, e);
            }
        } else {
            remaining.push(effect);
        }
    });

    game.delayedEffects = remaining;
}

// 0. AUTONOMOUS CHARACTER ENGINE
function simulateAutonomousCharacters() {
    if (!Array.isArray(game.characters)) return;
    game.characters.forEach(c => {
        if (c.status !== "Active" || c.isPlayer) return;
        const traits = c.traits || [];
        const modifiers = c.traitModifiers || game.getCharacterTraitModifiers(c);
        const ambition = Math.max(0, Math.min(100, (Number(c.ambition) || 50) + (modifiers.ambition || 0)));
        const opinion = c.opinion ?? 50;
        if (ambition > 60 && Math.random() < 0.3) c.followers = (c.followers || 2000) + Math.floor(Math.random() * 800) + 100;
        if (opinion < 40 && ambition > 65 && Math.random() < 0.25 && Array.isArray(game.intelligenceSystem?.rumors)) {
            if (!game.intelligenceSystem.rumors.some(r => r.sourceId === c.id)) game.intelligenceSystem.rumors.push({ id: Date.now() + Math.floor(Math.random() * 1000), text: `${c.name} has been holding secret strategy sessions with opposition leaders.`, sourceId: c.id, confidence: 50, evidence: 15, sourceReliability: 60, verified: false, status: "Rumor", investigationProgress: 0, risk: "Medium", createdAt: new Date(game.date) });
        }
        if ((c.powerBase === "Military" || traits.includes("Hawk") || traits.includes("Reckless")) && ambition > 70 && Math.random() < 0.2) c.militarySupport = Math.min(100, (c.militarySupport || 50) + 2);
        if (opinion < 25 && c.type === "cabinet" && !c.resignationThreatened && Math.random() < 0.2) {
            c.resignationThreatened = true;
            game.monthActions.push({ headline: `CABINET FRICTION: ${c.name.toUpperCase()} THREATENS RESIGNATION`, lead: `${c.name} expressed deep discontent and threatened to step down.` });
        }
    });
    if (game.theme?.id === "palestine-1936") simulatePalestineNPCPolitics();
}
// 1. GENERATIONAL POPULATION ENGINE
function getPublicInvestmentEffects() {
    const expenditure = game.budget?.expenditure || {};
    const statePopulationMillions = (game.provinces || []).reduce(
        (total, region) => total + Math.max(0, Number(region.population) || 0),
        0
    );
    const colonyPopulationMillions = (game.colonies || []).reduce(
        (total, colony) => total + Math.max(0, Number(colony.population) || 0),
        0
    );
    const militaryManpower = Math.max(0, Number(game.military?.manpower) || 0);
    const requiredHealthcare = statePopulationMillions * (1.5 / 25.8);
    const requiredColonyHealthcare = colonyPopulationMillions * (1.5 / 25.8);
    const requiredMilitary = militaryManpower * (2.1 / 420000);
    const requiredInfrastructure = (statePopulationMillions + colonyPopulationMillions) * (1.2 / 25.8);
    const fundingRatio = (funding, requirement) => requirement > 0 ? Math.max(0, Number(funding) || 0) / requirement : 1;
    const healthcareRatio = fundingRatio(expenditure.healthcare, requiredHealthcare);
    const colonyHealthcareRatio = fundingRatio(expenditure.colonyHealthcare, requiredColonyHealthcare);
    const militaryRatio = fundingRatio(expenditure.military, requiredMilitary);
    const infrastructureRatio = fundingRatio(expenditure.infrastructure, requiredInfrastructure);
    return {
        requiredHealthcare,
        requiredColonyHealthcare,
        requiredMilitary,
        requiredInfrastructure,
        healthcareRatio,
        colonyHealthcareRatio,
        militaryRatio,
        infrastructureRatio,
        birthRateMultiplier: Math.max(0.35, Math.min(1.2, 0.35 + healthcareRatio * 0.65)),
        civilianDeathRateMultiplier: 1 + Math.max(0, 1 - healthcareRatio) * 1.5,
        colonyBirthRateMultiplier: Math.max(0.35, Math.min(1.2, 0.35 + colonyHealthcareRatio * 0.65)),
        colonyDeathRateMultiplier: 1 + Math.max(0, 1 - colonyHealthcareRatio) * 1.5,
        soldierCasualtyMultiplier: 1 + Math.max(0, 1 - militaryRatio) * 1.25,
        infrastructureGrowthPenalty: Math.min(0.006, Math.max(0, 1 - infrastructureRatio) * 0.006)
    };
}

function simulatePopulation() {
    game.sanitizeState();
    simulateNationalPopulationGrowth();

    // January Annual Lifecycle Tick
    if (game.date.getMonth() === 0) {
        ageAllCharacters();
        processPregnanciesAndBirths();
        simulateMarriageMarket();
        generateRisingGeneration();
        simulateCompetingHouses();
    }

    processMortalityAndConsequences();
}

function simulateNationalPopulationGrowth() {
    syncColonizedPopulationsFromNation();
    if (game.theme?.id === 'palestine-1936' && typeof initializeCommunityWorks === 'function') initializeCommunityWorks();
    const effects = getPublicInvestmentEffects();
    const provinces = game.provinces || [];
    const colonies = game.colonies || [];
    const statePopulation = provinces.reduce((total, region) => total + Math.max(0, Number(region.population) || 0), 0);
    const colonyPopulation = colonies.reduce((total, colony) => total + Math.max(0, Number(colony.population) || 0), 0);
    const totalPopulation = statePopulation + colonyPopulation;
    if (totalPopulation <= 0) return;

    const updateRegions = (regions, population, birthMultiplier, deathMultiplier) => {
        if (population <= 0) return { births: 0, deaths: 0 };
        if (game.theme?.id === 'palestine-1936' && regions.some(region => Number.isFinite(Number(region.healthAccess)))) {
            let totalBirths = 0;
            let totalDeaths = 0;
            regions.forEach(region => {
                const localPopulation = Math.max(0, Number(region.population) || 0);
                const localBirths = localPopulation * (0.014 * birthMultiplier / 12);
                const baselineDeaths = localPopulation * (0.008 * deathMultiplier / 12);
                const healthReduction = Math.min(0.24, Math.max(0, Number(region.healthAccess) || 0) * 0.003);
                const localDeaths = Math.min(localPopulation, baselineDeaths * (1 - healthReduction));
                region.population = +(localPopulation + localBirths - localDeaths).toFixed(6);
                totalBirths += localBirths;
                totalDeaths += localDeaths;
            });
            return { births: totalBirths, deaths: totalDeaths };
        }
        const births = population * (0.014 * birthMultiplier / 12);
        const deaths = Math.min(population, population * (0.008 * deathMultiplier / 12));
        const ratio = (births - deaths) / population;
        regions.forEach(region => {
            region.population = Math.max(0, Number(region.population) || 0);
            region.population = +(region.population * (1 + ratio)).toFixed(6);
        });
        return { births, deaths };
    };
    const stateGrowth = updateRegions(provinces, statePopulation, effects.birthRateMultiplier, effects.civilianDeathRateMultiplier);
    const colonyGrowth = updateRegions(colonies, colonyPopulation, effects.colonyBirthRateMultiplier, effects.colonyDeathRateMultiplier);
    (game.colonies || []).forEach(colony => {
        const sourcePower = (game.diplomacy?.powers || []).find(power => String(power.id) === String(colony.sourcePowerId));
        if (sourcePower) sourcePower.population = colony.population;
    });

    game.demographics ||= {};
    game.demographics.birthsThisMonth = Math.round((stateGrowth.births + colonyGrowth.births) * 1000000);
    game.demographics.civilianDeathsThisMonth = Math.round((stateGrowth.deaths + colonyGrowth.deaths) * 1000000);
    game.demographics.stateBirthsThisMonth = Math.round(stateGrowth.births * 1000000);
    game.demographics.stateCivilianDeathsThisMonth = Math.round(stateGrowth.deaths * 1000000);
    game.demographics.colonyBirthsThisMonth = Math.round(colonyGrowth.births * 1000000);
    game.demographics.colonyCivilianDeathsThisMonth = Math.round(colonyGrowth.deaths * 1000000);
    game.demographics.birthRateMultiplier = effects.birthRateMultiplier;
    game.demographics.civilianDeathRateMultiplier = effects.civilianDeathRateMultiplier;
    game.demographics.colonyBirthRateMultiplier = effects.colonyBirthRateMultiplier;
    game.demographics.colonyDeathRateMultiplier = effects.colonyDeathRateMultiplier;
}

function syncColonizedPopulationsFromNation() {
    (game.colonies || []).forEach(colony => {
        const sourcePower = (game.diplomacy?.powers || []).find(power => String(power.id) === String(colony.sourcePowerId));
        if (sourcePower && Number.isFinite(Number(sourcePower.population))) {
            colony.population = Math.max(0, Number(sourcePower.population));
        }
    });
}

function ageAllCharacters() {
    game.characters.forEach(c => {
        if (c.status === "Deceased") return;
        game.initializeCharacterProfile(c);
        c.age += 1;

        // Health Decay for Elders
        if (c.age > 65) {
            c.health -= Math.max(1, Math.round((Math.floor(Math.random() * 4) + 1) * (1 + Math.max(0, 5 - c.healthRating) * 0.08)));
        }

        // Childhood traits mature into permanent personality traits at adolescence.
        if (c.age === 5) {
            const childhoodTraits = Object.keys(game.characterChildhoodProgression);
            const picked = childhoodTraits[Math.floor(Math.random() * childhoodTraits.length)];
            c.childhoodTrait = picked;
            game.addCharacterTrait(c, picked);
            log(`${c.name} reached age 5 and developed the childhood trait ${picked}.`);
        } else if (c.age === 10) {
            const learning = game.getCharacterStats(c).learning || 5;
            c.aptitude = Math.max(10, Math.min(100, Math.round(learning * 5 + Math.random() * 50)));
            log(`${c.name} reached Age 10 (Childhood Aptitude Assessment: ${c.aptitude}%).`);
        } else if (c.age === 13) {
            const childhoodTrait = c.childhoodTrait || c.traits.find(trait => game.characterTraitMetadata[trait]?.category === "Childhood");
            const picked = game.characterChildhoodProgression[childhoodTrait] ||
                ["Idealistic", "Reckless", "Philosophical", "Stubborn", "Charismatic", "Ambitious", "Diligent", "Greedy", "Deceitful", "Just", "Wrathful", "Humble", "Proud", "Temperate", "Lustful"][Math.floor(Math.random() * 15)];
            if (childhoodTrait) c.traits = c.traits.filter(trait => trait !== childhoodTrait);
            c.childhoodTrait = null;
            game.addCharacterTrait(c, picked);
            log(`${c.name} reached age 13; childhood developed into the personality trait ${picked}.`);
        }
        if (game.realm.stress >= 75 && Math.random() < 0.18 && !c.traits.includes("Stressed")) {
            game.addCharacterTrait(c, "Stressed");
            c.healthConditions.push("Stressed");
        } else if (game.realm.stress < 40 && c.traits.includes("Stressed")) {
            c.traits = c.traits.filter(trait => trait !== "Stressed");
            c.healthConditions = c.healthConditions.filter(condition => condition !== "Stressed");
        }
        if ((Number(c.health) || 0) < 25 && Math.random() < 0.12 && !c.traits.includes("Depressed")) {
            game.addCharacterTrait(c, "Depressed");
            c.healthConditions.push("Depressed");
        }
        if (c.age >= 16 && !c.educationTrait && !c.educationOffered) {
            c.educationOffered = true;
            game.aiDirector ||= {};
            game.aiDirector.eventQueue ||= [];
            const tier = c.aptitude >= 80 ? 4 : c.aptitude >= 60 ? 3 : c.aptitude >= 40 ? 2 : 1;
            const focusChoices = game.theme?.id === "palestine-1936"
                ? [
                    ["diplomacy", "Community Relations & Political Negotiation"],
                    ["martial", "Public Safety & Field Organization"],
                    ["stewardship", "Local Finance & Relief Administration"],
                    ["intrigue", "Political Intelligence & Organizing"],
                    ["learning", "Education, Law & Scholarship"]
                ]
                : [
                    ["diplomacy", "Royal Diplomacy & Statecraft"],
                    ["martial", "Military Command Academy"],
                    ["stewardship", "Sovereign Economic Institute"],
                    ["intrigue", "Intelligence & Courtcraft"],
                    ["learning", "Royal University & Scholarship"]
                ];
            game.aiDirector.eventQueue.push({
                id: `edu_${c.id}`,
                category: game.theme?.id === "palestine-1936" ? "POLITICAL EDUCATION" : "DYNASTIC EDUCATION",
                severity: "Important",
                title: `${c.name.toUpperCase()} COMES OF AGE`,
                desc: `${c.name} is 16. Their aptitude score is ${c.aptitude || 60}; this determines the tier of the permanent education trait.`,
                choices: focusChoices.map(([focus, institution]) => ({
                    text: `${institution} (+${game.educationPaths[focus].bonus[tier - 1]} ${game.educationPaths[focus].label})`,
                    act: () => {
                        game.applyCharacterEducation(c, focus, tier);
                        if (focus === "martial") c.militarySupport = Math.min(100, (c.militarySupport || 0) + tier * 4);
                        if (focus === "diplomacy") c.publicSupport = Math.min(100, (c.publicSupport || 0) + tier * 4);
                        if (focus === "stewardship") c.aristocraticSupport = Math.min(100, (c.aristocraticSupport || 0) + tier * 4);
                        updateUI();
                    }
                }))
            });
        }
        if (c.age === 18) {
            const careers = game.theme?.id === "palestine-1936"
                ? ["Community Organizer", "Teacher or Scholar", "Medical Volunteer", "Press and Communications", "Trade and Relief Coordinator"]
                : ["Military Officer", "Parliamentarian Candidate", "Corporate Executive", "Diplomatic Envoy", "Bureaucrat"];
            c.career = careers[Math.floor(Math.random() * careers.length)];
            log(`${c.name} reached Age 18 (Young Adult) and embarked on career: ${c.career}.`);
        }
    });
}

function processPregnanciesAndBirths() {
    game.characters.forEach(parent => {
        const spouse = game.getSpouse(parent);
        const isEligible = parent.gender === "Female" && parent.status === "Active" && parent.age >= 18 && parent.age <= 44;
        if (!isEligible || !(parent.married || spouse)) return;
        if (game.characters.filter(character => character.motherId === parent.id || character.parentId === parent.id).length >= 6) return;

        const ageFactor = parent.age <= 35 ? 1 : Math.max(0.15, 1 - (parent.age - 35) * 0.07);
        const spouseFertility = spouse ? (Number(spouse.fertility) || 55) / 70 : 1;
        const conceptionChance = 0.12 * ((Number(parent.fertility) || 55) / 70) * spouseFertility * ageFactor;
        if (Math.random() < conceptionChance) {
            const father = spouse || game.characters.find(sp => sp.isPlayer && sp.status === "Active") || null;
            const fatherName = father ? father.name : "Vance";
            const lastName = fatherName.split(' ').pop() || "Vance";

            const marriageType = parent.marriageType || spouse?.marriageType || "patrilineal";
            const motherHouseId = parent.houseId;
            const fatherHouseId = father?.gender === "Female" ? father.houseId : (father?.houseId || parent.houseId);
            const childHouseId = marriageType === "matrilineal" ? motherHouseId : fatherHouseId;

            const child = game.generateCharacter({
                lastName,
                age: 0,
                houseId: childHouseId,
                type: game.houses?.some(house => house.id === childHouseId) ? "family" : "cabinet",
                role: childHouseId === game.characters.find(character => character.id === game.dynasty?.headId)?.houseId ? "Dynastic Child" : "Noble Heir",
                parentId: father ? father.id : parent.id,
                motherId: parent.id,
                fatherId: father?.gender === "Male" ? father.id : null,
                parents: father && father.id !== parent.id ? [father, parent] : [parent],
                marriageType
            });

            if (father && !father.spouseId) game.setSpouse(parent, father);
            else if (!parent.spouseId && father) game.setSpouse(parent, father);

            log(`👶 A CHILD IS BORN: ${child.name} born to ${parent.name} and ${father ? father.name : 'Consort'}.`);
            game.generationalTimeline.unshift({
                year: game.date.getFullYear(),
                text: `${child.name} was born into ${parent.houseId === "house_vance" ? "House Vance" : "Great Noble House"}.`
            });

            if (parent.houseId === "house_vance") {
                game.monthActions.push({
                    headline: `ROYAL BIRTH: ${child.name.toUpperCase()} BORN IN CITADEL`,
                    lead: `The throne celebrated the formal addition of ${child.name} to the royal dynastic line.`
                });

            }
        }
    });
}

function simulatePalestineNPCPolitics() {
    const active = game.characters.filter(character => character.status === "Active" && !character.isPlayer);
    const choose = list => list[Math.floor(Math.random() * list.length)];
    const month = Number(game.totalMonthsPassed) || 0;
    const conduct = game.theme.playerConduct?.score || 0;
    const unrest = Number(game.revolution?.unrest) || 0;
    active.forEach(character => {
        if ((character.nextInitiativeMonth || 0) > month || Math.random() > 0.24) return;
        character.nextInitiativeMonth = month + 2 + Math.floor(Math.random() * 3);
        const culture = character.culture || "";
        let action = "", effect = "";
        if (culture === "Palestinian Arab") {
            const province = choose((game.provinces || []).filter(item => item.population > 0));
            const initiatives = [
                () => { character.followers = (character.followers || 0) + 350; character.publicSupport = Math.min(100, (character.publicSupport || 40) + 2); action = "organized neighborhood meetings"; effect = "local participation grew"; },
                () => { character.opinion = Math.min(100, (character.opinion || 50) + (conduct < 10 ? 2 : 0)); game.theme.communityRelations = Math.min(100, (game.theme.communityRelations || 35) + 1); action = "opened a cross-community relief channel"; effect = "community trust improved"; },
                () => { if (province) { province.loyalty = Math.min(100, (province.loyalty || 50) + 1); action = `coordinated relief work in ${province.name}`; effect = "local resilience improved"; } else { character.followers += 250; action = "expanded a civic committee"; effect = "organizer networks grew"; } }
            ];
            choose(initiatives)();
        } else if (culture === "Jewish Palestinian") {
            character.followers = (character.followers || 0) + 280;
            if (character.gender === "Female" || character.role.toLowerCase().includes("labor") || character.role.toLowerCase().includes("welfare")) {
                character.publicSupport = Math.min(100, (character.publicSupport || 40) + 1); action = "expanded labor, health, and community aid networks"; effect = "civilian support increased";
            } else if (unrest > 40) {
                character.militarySupport = Math.min(100, (character.militarySupport || 5) + 1); action = "strengthened community defense coordination"; effect = "defense preparedness rose";
            } else { character.opinion = Math.min(100, (character.opinion || 40) + 1); action = "lobbied for diplomatic recognition"; effect = "political representation gained support"; }
        } else if (culture === "British") {
            const commissioner = character.name === "Arthur Wauchope";
            if (commissioner && unrest > 55) { game.revolution.repression = Math.min(100, (game.revolution.repression || 0) + 1); action = "recommended tighter security controls"; effect = "Mandate pressure increased"; }
            else if (character.gender === "Female" || (game.realm.stability || 50) > 45) { game.theme.communityRelations = Math.min(100, (game.theme.communityRelations || 35) + 1); action = "pressed for relief and political consultation"; effect = "administrative relations eased"; }
            else { game.realm.stability = Math.min(100, (game.realm.stability || 50) + 1); action = "reinforced district administration"; effect = "government capacity improved"; }
        }
        if (!action) return;
        character.lastAction = action;
        character.memory ||= [];
        character.memory.push({ year: game.date.getFullYear(), delta: 1, reason: action });
        if (character.memory.length > 12) character.memory.shift();
        const report = `Local reports say ${character.name} ${action}; ${effect}.`;
        log(report);
        game.monthActions.push({ headline: `${character.name.toUpperCase()} IN THE NEWS`, lead: report });
    });
}
function simulateMarriageMarket() {
    // Generate marriage proposals for unmarried Vance adults age 18-35
    const unmarriedVance = game.characters.find(c => c.houseId === "house_vance" && !c.married && c.age >= 18 && c.age <= 35 && c.status === "Active");
    
    if (unmarriedVance && game.marriageProposals.length < 2 && Math.random() < 0.35) {
        const rivalHouses = game.houses.filter(h => h.id !== "house_vance" && h.status === "Active");
        const pickedHouse = rivalHouses[Math.floor(Math.random() * rivalHouses.length)];
        
        if (pickedHouse) {
            const proposalId = Date.now();
            const candidateName = game.makeCharacterName({
                gender: Math.random() < 0.5 ? 'Male' : 'Female',
                lastName: pickedHouse.name.replace('House ', '') || 'Vance'
            });
            const polVal = Math.floor(Math.random() * 20) + 10;
            const wealthVal = +(Math.random() * 1.5 + 0.5).toFixed(1);

            game.marriageProposals.push({
                id: proposalId,
                vanceCharId: unmarriedVance.id,
                vanceCharName: unmarriedVance.name,
                houseId: pickedHouse.id,
                houseName: pickedHouse.name,
                candidateName,
                politicalValue: polVal,
                wealthGain: wealthVal,
                loyaltyGain: 20
            });

            log(`MARRIAGE PROPOSAL: ${pickedHouse.name} offered match for ${unmarriedVance.name} (+${polVal} Pol. Value, +$${wealthVal}B).`);
        }
    }
}

function generateRisingGeneration() {
    // Periodically spawn new MPs, CEOs, Generals, Journalists (15% annual chance)
    if (Math.random() < 0.15 && game.characters.length < 25) {
        const roles = ["Rising Member of Parliament", "Corporate Executive", "Garrison Commandant", "Investigative Journalist", "Political Activist"];
        const chosenRole = roles[Math.floor(Math.random() * roles.length)];
        const newChar = game.generateCharacter({
            role: chosenRole,
            type: "cabinet",
            age: Math.floor(Math.random() * 20) + 25
        });
        log(`RISING CITIZEN: ${newChar.name} entered public prominence as ${chosenRole}.`);
    }
}

function simulateCompetingHouses() {
    game.houses.forEach(h => {
        if (h.id === "house_vance" || h.status !== "Active") return;

        // Wealth & Prestige drift
        if (game.realm.gdp > 80) h.wealth = +(h.wealth + 0.05).toFixed(2);
        
        // House Head check
        const head = game.characters.find(c => c.id === h.headId);
        if (!head || head.status === "Deceased") {
            const newHead = game.characters.find(c => c.houseId === h.id && c.status === "Active");
            if (newHead) {
                h.headId = newHead.id;
                log(`GREAT HOUSE SUCCESSION: ${newHead.name} assumed leadership of ${h.name}.`);
            } else {
                h.status = "Extinct";
                log(`EXTINCTION: ${h.name} has no living heirs and has been declared extinct!`);
            }
        }
    });
}

function resolveRumorsForDeceasedCharacter(characterId, characterName) {
    const intelligence = game.intelligenceSystem || game.intelligence;
    if (!intelligence || !Array.isArray(intelligence.rumors)) return 0;

    let resolvedCount = 0;
    intelligence.rumors.forEach(rumor => {
        const subjectId = rumor.subjectId ?? rumor.targetId ?? rumor.sourceId;
        if (subjectId === characterId && rumor.status !== "Resolved") {
            rumor.status = "Resolved";
            rumor.resolution = "Subject Deceased";
            rumor.resolvedAt = game.date.toISOString();
            rumor.resolutionNote = `${characterName} died before the allegation could be conclusively resolved.`;
            rumor.investigated = true;
            resolvedCount++;
        }
    });

    if (resolvedCount > 0) {
        log(`${resolvedCount} intelligence rumor(s) concerning ${characterName} were closed following the subject's death.`);
        game.monthActions ||= [];
        game.monthActions.push({
            headline: "RUMOR CLOSED — SUBJECT DECEASED",
            lead: `The allegations concerning ${characterName} were archived without a final finding after the subject's death.`
        });
    }
    return resolvedCount;
}

function createSuspiciousDeathCase(character, reason = "Suspicious") {
    const intelligence = game.intelligenceSystem;
    if (!intelligence) return null;
    intelligence.cases ||= [];
    const existing = intelligence.cases.find(c => c.type === "Suspicious Death" && c.subjectId === character.id && c.status === "Open");
    if (existing) return existing;

    const caseRecord = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        title: `Suspicious Death of ${character.name}`,
        subjectId: character.id,
        type: "Suspicious Death",
        status: "Open",
        priority: "High",
        evidence: 10,
        createdAt: new Date(game.date),
        notes: `The subject died under ${reason.toLowerCase()} circumstances while intelligence allegations remained unresolved.`
    };
    intelligence.cases.push(caseRecord);
    log(`NEW INTELLIGENCE CASE: Suspicious Death of ${character.name}.`);
    return caseRecord;
}

function replaceDeceasedRoles(character) {
    if (!character) return;

    // 1. House head
    if (Array.isArray(game.houses)) {
        game.houses.forEach(h => {
            if (h.headId === character.id) {
                const newHead = Array.isArray(game.characters) ? game.characters.find(c => c.houseId === h.id && !game.isCharacterDeceased(c)) : null;
                if (newHead) {
                    h.headId = newHead.id;
                    log(`GREAT HOUSE SUCCESSION: ${newHead.name} assumed leadership of ${h.name}.`);
                } else {
                    h.headId = null;
                    if (h.id !== "house_vance") {
                        h.status = "Extinct";
                        log(`EXTINCTION: ${h.name} has no living heirs!`);
                    }
                }
            }
        });
    }

    // 2. Corporation CEO
    if (Array.isArray(game.corporations)) {
        game.corporations.forEach(corp => {
            if (corp.ceoId === character.id) {
                const newCeo = Array.isArray(game.characters) ? game.characters.find(ch => !game.isCharacterDeceased(ch) && ch.id !== character.id && (ch.type === "cabinet" || ch.houseId === corp.houseId)) : null;
                corp.ceoId = newCeo ? newCeo.id : null;
                if (newCeo) log(`CORPORATE SUCCESSION: ${newCeo.name} appointed CEO of ${corp.name}.`);
            }
        });
    }

    // 3. Military Branch Commander
    if (game.military && Array.isArray(game.military.branches)) {
        game.military.branches.forEach(branch => {
            if (branch.commanderId === character.id) {
                const newCmd = Array.isArray(game.characters) ? game.characters.find(ch => !game.isCharacterDeceased(ch) && ch.id !== character.id && (ch.militarySupport > 30 || ch.type === "cabinet")) : null;
                branch.commanderId = newCmd ? newCmd.id : null;
                if (newCmd) log(`MILITARY COMMAND SUCCESSION: ${newCmd.name} appointed commander of ${branch.name}.`);
            }
        });
    }

    // 4. Political Party Leader
    if (Array.isArray(game.parties)) {
        game.parties.forEach(p => {
            if (p.leaderId === character.id) {
                const newLeader = Array.isArray(game.characters) ? game.characters.find(ch => !game.isCharacterDeceased(ch) && ch.id !== character.id && ch.type === "cabinet") : null;
                p.leaderId = newLeader ? newLeader.id : null;
            }
        });
    }

    // 5. Provincial Governor
    if (Array.isArray(game.provinces)) {
        game.provinces.forEach(prov => {
            if (prov.governorId === character.id) {
                const newGov = Array.isArray(game.characters) ? game.characters.find(ch => !game.isCharacterDeceased(ch) && ch.id !== character.id && (ch.type === "cabinet" || ch.houseId)) : null;
                prov.governorId = newGov ? newGov.id : null;
            }
        });
    }

    // 6. Revolutionary Leaders
    if (game.revolution && Array.isArray(game.revolution.leaders)) {
        game.revolution.leaders = game.revolution.leaders.filter(id => id !== character.id);
    }
}

function killCharacter(character, reason = "Unknown") {
    if (!character || game.isCharacterDeceased(character)) return false;

    // Cause-of-Death & Public vs Intel Assessment (Task 11)
    const causes = ["Old Age", "Heart Failure", "Illness", "Car Accident", "Assassination", "Coup Execution", "Unknown"];
    const actualCause = (reason && reason !== "Unknown") ? reason : causes[Math.floor(Math.random() * causes.length)];
    const isSuspicious = actualCause === "Assassination" || actualCause === "Unknown" || actualCause === "Coup Execution";

    character.status = "Deceased";
    character.deathDate = game.date.toISOString();
    character.deathReason = actualCause;
    character.health = 0;

    // 1. Role Replacement (Task 12)
    replaceDeceasedRoles(character);

    // 2. Terminate Wiretaps & Clear Target Rumors (Task 18)
    if (game.intelligenceSystem) {
        if (game.intelligenceSystem.activeWiretaps) {
            game.intelligenceSystem.activeWiretaps.delete(character.id);
        }
    }
    const resolvedRumorCount = resolveRumorsForDeceasedCharacter(character.id, character.name);
    if (resolvedRumorCount > 0 && isSuspicious) {
        createSuspiciousDeathCase(character, actualCause);
    }

    // 3. Spouse Widowhood & Children Update (Task 18)
    if (character.spouseId) {
        const spouse = game.characters.find(ch => ch.id === character.spouseId);
        if (spouse && !game.isCharacterDeceased(spouse)) {
            spouse.married = false;
            spouse.spouseStatus = "Widowed";
            log(`WIDOWHOOD: ${spouse.name} is now widowed following the death of ${character.name}.`);
        }
    }

    // 4. Preserve in Deceased Historical Registry (Task 1 & 18)
    if (!game.history) game.history = { timeline: [], legacyPoints: 0, events: [], deceasedCharacters: [], chronicle: [] };
    if (!game.history.deceasedCharacters) game.history.deceasedCharacters = [];

    const existsInHistory = game.history.deceasedCharacters.some(c => c.id === character.id);
    if (!existsInHistory) {
        game.history.deceasedCharacters.push({
            id: character.id,
            name: character.name,
            gender: character.gender,
            dynasty: character.houseId,
            role: character.role,
            ageAtDeath: character.age,
            deathDate: character.deathDate,
            causeOfDeath: actualCause,
            parents: Array.isArray(character.parents) ? character.parents : [character.parentId, character.motherId].filter(Boolean),
            children: Array.isArray(character.children) ? character.children : [],
            spouseId: character.spouseId,
            traits: character.traits ? [...character.traits] : [],
            achievements: character.achievements || [],
            memories: character.memory ? [...character.memory] : [],
            secret: character.secret || ""
        });
    }

    // 5. Record in Dynasty Chronicle (Task 17 & 18)
    if (!game.history.chronicle) game.history.chronicle = [];
    game.history.chronicle.push({
        year: game.date.getFullYear(),
        event: `${character.name} (${character.role}) died. Cause: ${actualCause}.`
    });

    // 6. Recalculate Succession Registry (Task 8 & 18)
    if (typeof game.updateSuccessionRegistry === 'function') {
        game.updateSuccessionRegistry();
    }

    log(`${character.name} has died. Cause: ${actualCause}. Record archived in historical chronicle.`);
    return true;
}

function processMortalityAndConsequences() {
    game.characters.forEach(c => {
        if (c.status === "Deceased") return;

        // Check death condition
        const oldAgeDeathChance = c.age >= 80
            ? Math.max(0.04, Math.min(0.4, 0.15 + (5 - (c.healthRating || 5)) * 0.025))
            : 0;
        if (c.health <= 0 || (oldAgeDeathChance > 0 && Math.random() < oldAgeDeathChance)) {
            killCharacter(c, c.health <= 0 ? "Illness" : "Natural Causes");
            const wasPlayerOrRuler = c.isPlayer || c.id === game.realm?.rulerId || c.id === game.dynasty?.headId;
            c.isPlayer = false;

            log(`DEATH: ${c.name} (${c.role}, Age ${c.age}) has passed away.`);
            game.generationalTimeline.unshift({
                year: game.date.getFullYear(),
                text: `${c.name} (${c.role}) passed away at age ${c.age}.`
            });

            if (c.spouseId) {
                const spouse = game.characters.find(ch => ch.id === c.spouseId);
                if (spouse && spouse.status !== "Deceased") {
                    spouse.married = false;
                    spouse.spouseId = null;
                }
            }

            // Consequence Propagation
            if (wasPlayerOrRuler) {
                evaluateSuccessionContest(c);
            } else if (c.role && c.role.includes("Minister")) {
                game.realm.stability = Math.max(0, game.realm.stability - 5);
                log(`CONSEQUENCE: Death of ${c.name} caused cabinet instability.`);
            }
        }
    });

    // Refill vital cabinet positions if deceased
    ensureGovernmentContinuity();

    evaluateDynastyExtinction();
}

function ensureGovernmentContinuity() {
    // Ensure key cabinet roles are never vacant long-term
    const activeCabinet = game.characters.filter(c => c.type === "cabinet" && c.status === "Active");
    if (activeCabinet.length < 4) {
        const firstNames = ["Marcus", "Helena", "Victor", "Seraphina", "Dorian", "Valerie"];
        const lastNames = ["Vane", "Stirling", "Blackwood", "Kovacs", "Thorne", "Mercer"];
        const fn = firstNames[Math.floor(Math.random() * firstNames.length)];
        const ln = lastNames[Math.floor(Math.random() * lastNames.length)];

        const newMinister = game.generateCharacter({
            name: `${fn} ${ln}`,
            gender: Math.random() < 0.5 ? "Male" : "Female",
            age: Math.floor(35 + Math.random() * 25),
            role: "State Minister",
            type: "cabinet",
            houseId: null,
            opinion: 60,
            traits: ["Calculating", "Diplomat"],
            health: 90
        });

        if (typeof log === 'function') log(`🏛️ ${newMinister.name} was appointed to fill a vacant State Ministry.`);
    }
}

function evaluateDynastyExtinction() {
    const formerRuler = game.characters.find(c => c.id === game.dynasty?.headId);
    const rulingHouseId = formerRuler?.houseId || game.characters.find(c => c.isPlayer)?.houseId || "house_vance";
    const livingDynasty = game.characters.filter(c =>
        c.houseId === rulingHouseId && c.type === "family" && !game.isCharacterDeceased(c)
    );
    if (livingDynasty.length === 0 && !game.revolution.active && !game.revolution.revolutionSucceeded) {
        game.dynasty.headId = null;
        game.dynasty.heirId = null;
        game.realm.rulerId = null;
        game.realm.heirId = null;
        game.endDynastyCampaign?.();
    }
}

game.endDynastyCampaign = function() {
    if (game.gameOver) return;
    game.gameOver = true;
    game.gameOverReason = "No living leadership continuity candidate remains";
    if (typeof setSpeed === "function") setSpeed(0);
    if (typeof log === "function") log("CAMPAIGN ENDED: No eligible political leadership successor remains.");
    if (game.theme?.id === "palestine-1936" && typeof showCampaignEnding === "function") showCampaignEnding(game.gameOverReason);
    if (typeof updateUI === "function") updateUI();
};

function triggerRepublicElection(deadRuler) {
    const candidates = game.characters.filter(c => c.status === "Active" && c.id !== deadRuler.id && (c.type === "family" || c.type === "cabinet"));

    if (!candidates.length) {
        const fallback = game.characters.find(c => c.status === "Active");
        if (!fallback) {
            log("NATIONAL CRISIS: No viable candidate exists; the republic cannot elect a leader.");
            return;
        }
        fallback.isPlayer = true;
        fallback.role = "President of the Republic (You)";
        game.constitution.headOfState = "President of the Republic";
        game.dynasty.headId = fallback.id;
        log(`EMERGENCY APPOINTMENT: ${fallback.name} assumed the presidency by provisional mandate.`);
        return;
    }

    const winner = candidates
        .map(c => ({
            char: c,
            score: (Number(c.publicSupport) || 0) + (Number(c.militarySupport) || 0) + (Number(c.aristocraticSupport) || 0) + (Number(c.opinion) || 0) + (Number(c.claimStrength) || 0)
        }))
        .sort((a, b) => b.score - a.score)[0].char;

    game.characters.forEach(c => {
        if (c !== winner) c.isPlayer = false;
    });

    winner.isPlayer = true;
    winner.role = "President of the Republic (You)";
    game.constitution.headOfState = "President of the Republic";
    game.dynasty.headId = winner.id;
    game.dynasty.heirId = winner.id;

    log(`NATIONAL ELECTION: ${winner.name} wins the presidency by broad popular and elite support.`);
    triggerEventModal({
        title: "PRESIDENTIAL ELECTION",
        desc: `${winner.name} has won the republic's national election and is now the new president. The government continues under a new elected leader.`,
        choices: [
            { text: `Confirm ${winner.name} as President`, act: () => { game.adjustMetric(game.realm, 'legitimacy', 10, 0, 100); updateUI(); } }
        ]
    });
}

function evaluateSuccessionContest(deadRuler) {
    if (!deadRuler) return;
    deadRuler.isPlayer = false;

    if (game.theme?.id === "palestine-1936") {
        const isEligible = character =>
            character &&
            character.id !== deadRuler.id &&
            !game.isCharacterDeceased(character) &&
            (character.status === "Active" || character.status === "Alive") &&
            character.houseId !== "house_valerian";
        const successor = game.characters.find(character =>
            character.id === game.dynasty?.heirId && isEligible(character)
        ) || game.characters
            .filter(isEligible)
            .sort((a, b) => ((b.publicSupport || 0) + (b.influence || 0)) - ((a.publicSupport || 0) + (a.influence || 0)))[0];

        if (!successor) {
            log(`The political leadership campaign ends after ${deadRuler.name}'s death because no active continuity candidate remains.`);
            game.gameOver = true;
            game.gameOverReason = "No active political continuity candidate";
            if (typeof showCampaignEnding === "function") showCampaignEnding(game.gameOverReason);
            return;
        }

        game.characters.forEach(character => { character.isPlayer = character.id === successor.id; });
        successor.isPlayer = true;
        successor.role = game.theme.alternateHistoryOutcome
            ? "Chair of the Palestinian interim administration (You)"
            : "Arab Higher Committee political leader (You)";
        game.dynasty.headId = successor.id;
        game.realm.rulerId = successor.id;
        game.realm.heirId = null;
        game.dynasty.heirId = null;

        const nextCandidate = game.characters
            .filter(character => isEligible(character) && character.id !== successor.id)
            .sort((a, b) => ((b.publicSupport || 0) + (b.influence || 0)) - ((a.publicSupport || 0) + (a.influence || 0)))[0];
        if (nextCandidate) {
            game.dynasty.heirId = nextCandidate.id;
            game.realm.heirId = nextCandidate.id;
        }

        game.realm.legitimacy = Math.max(0, Math.min(100, game.realm.legitimacy + (successor.publicSupport >= 50 ? 5 : -5)));
        game.dynasty.successionSecurity = Math.max(0, Math.min(100, game.dynasty.successionSecurity + 5));
        log(`${successor.name} is selected through the campaign's political continuity process. This is not a hereditary claim to govern Palestine.`);
        triggerEventModal({
            title: "POLITICAL LEADERSHIP CONTINUITY",
            desc: `${deadRuler.name} has died. ${successor.name} becomes the campaign's political lead through its continuity process; this does not represent a hereditary transfer of sovereignty.`,
            choices: [
                { text: "Confirm the continuity appointment", act: () => { game.realm.legitimacy = Math.min(100, game.realm.legitimacy + 5); updateUI(); } },
                { text: "Convene political and community organizations", act: () => { game.revolution.popularSupport = Math.min(100, game.revolution.popularSupport + 5); game.realm.stability = Math.min(100, game.realm.stability + 3); updateUI(); } }
            ]
        });
        return;
    }

    const isRepublicLeader = /President|Prime Minister|Executive/i.test(deadRuler.role || '') ||
        ["Revolutionary Republic", "Constitutional Transitional Government", "President of the Republic", "Interim National Council"].includes(game.constitution?.headOfState);

    if (isRepublicLeader) {
        triggerRepublicElection(deadRuler);
        return;
    }

    // Generate Reign Legacy
    let titleStr = "THE INDUSTRIALIST";
    if (game.realm.approval > 75) titleStr = "THE BELOVED";
    else if (game.realm.stability < 30) titleStr = "THE TYRANT";
    else if (game.realm.prestige > 1500) titleStr = "THE MAGNIFICENT";

    const legacyEntry = {
        name: deadRuler.name,
        title: titleStr,
        reignEndYear: game.date instanceof Date ? game.date.getFullYear() : 2026,
        gdp: game.realm.gdp,
        approval: game.realm.approval,
        prestige: game.realm.prestige,
        bio: `${deadRuler.name} ruled during a crucial era of state development, leaving behind a legacy marked as '${titleStr}'. HISTORY JUDGES YOU.`
    };
    if (!game.legacy) game.legacy = [];
    game.legacy.unshift(legacyEntry);
    if (!game.dynastyReputation) game.dynastyReputation = { totalReigns: 0 };
    game.dynastyReputation.totalReigns = (game.dynastyReputation.totalReigns || 0) + 1;

    game.updateSuccessionRegistry();
    const successor = game.characters.find(c =>
        c.id === game.succession?.registry?.[0]?.characterId && !game.isCharacterDeceased(c)
    );

    if (successor) {
        if (game.succession.law === "Gavelkind") {
            const coheirs = game.succession.registry.slice(1, 4)
                .map(entry => game.characters.find(character => character.id === entry.characterId))
                .filter(Boolean);
            const partitioned = [];
            coheirs.forEach((coheir, index) => {
                const inheritedTitle = deadRuler.landedTitles?.[index + 1] ||
                    (deadRuler.titleTier > 2 ? `County of ${coheir.name.split(' ').pop()}` : null);
                if (!inheritedTitle) return;
                coheir.landedTitles = [...new Set([...(coheir.landedTitles || []), inheritedTitle])];
                coheir.title = coheir.titleTier >= 3 ? coheir.title : "Count";
                coheir.titleTier = Math.max(1, Math.min(2, coheir.titleTier || 1));
                partitioned.push(`${coheir.name}: ${inheritedTitle}`);
            });
            game.succession.lastPartition = partitioned;
            if (partitioned.length) {
                game.realm.stability = Math.max(0, game.realm.stability - 3);
                log(`GAVELKIND PARTITION: Dynastic holdings divided among heirs. ${partitioned.join('; ')}.`);
            }
        }
        // Ensure strictly one active character is assigned as player
        game.characters.forEach(c => { c.isPlayer = (c.id === successor.id); });

        successor.isPlayer = true;
        successor.role = "Grand Duke (You)";
        successor.title = "Duke";
        successor.titleTier = 3;
        successor.landedTitles = [deadRuler.landedTitles?.[0] || deadRuler.title || "Duchy"];
        if (game.dynasty) game.dynasty.headId = successor.id;
        if (game.realm) game.realm.rulerId = successor.id;
        
        game.succession.designatedHeirId = null;
        game.updateSuccessionRegistry();
        const newHeir = game.characters.find(c => c.id === game.dynasty.heirId);
        if (newHeir) {
            newHeir.role = "Crown Prince (Heir)";
            newHeir.title = "Dynastic Heir";
            newHeir.titleTier = Math.max(newHeir.titleTier || 0, 2);
        }

        // Determine Succession Outcome
        const milSupport = game.military?.readiness || 50;
        const oppSupport = game.politics?.opposition || 30;
        let contestOutcome = "Peaceful Coronation";
        let descStr = `${deadRuler.name} has passed away. Crown Prince ${successor.name} ascended the throne with full court support.`;

        if (oppSupport > 45) {
            contestOutcome = "Parliamentary Succession Crisis";
            descStr = `${deadRuler.name} has passed. Opposition MPs in Parliament refuse to recognize ${successor.name}'s claim without constitutional concessions!`;
        } else if (milSupport < 50) {
            contestOutcome = "Military Succession Intervention";
            descStr = `${deadRuler.name} has passed. High Command generals have temporarily suspended formal coronation ceremonies!`;
        }

        log(`SUCCESSION CONTEST: ${contestOutcome.toUpperCase()}! LONG LIVE ${successor.name.toUpperCase()}!`);
        triggerEventModal({
            title: `SUCCESSION: ${contestOutcome.toUpperCase()}`,
            desc: descStr,
            choices: [
                { text: `Crown ${successor.name} Grand Duke and pledge stability`, act: () => { game.adjustMetric(game.realm, 'legitimacy', 10, 0, 100); updateUI(); } }
            ]
        });
    } else {
        log(`CRITICAL DYNASTIC CRISIS: ${deadRuler.houseId || "The ruling house"} has no eligible heir.`);
        game.endDynastyCampaign?.();
    }
}

// 2. GOVERNORS & PROVINCES
function simulateGovernorsAndProvinces() {
    game.provinces.forEach(p => {
        p.actionTakenThisMonth = false;
        const gov = game.characters.find(c => c.id === p.governorId);

        if (gov) {
            if (gov.opinion < 40) {
                p.separatism = Math.min(100, p.separatism + 0.8);
                p.loyalty = Math.max(0, p.loyalty - 0.5);
            } else if (gov.opinion > 70) {
                p.separatism = Math.max(0, p.separatism - 0.4);
                p.loyalty = Math.min(100, p.loyalty + 0.5);
            }
        }

        if (p.hasGarrison) p.unrest = Math.max(0, p.unrest - 2);

        if (p.unrest > 40) {
            p.loyalty = Math.max(0, p.loyalty - 1);
            game.realm.stability = Math.max(0, game.realm.stability - 0.4);
        }
    });
}

// 3. MACRO ECONOMY, BUDGET & CORPORATIONS
function simulateMacroEconomyAndCorporations() {
    game.updateNationalPopulationMetrics?.();
    // 0. Sanitize State against Infinity/NaN
    if (!isFinite(game.realm.treasury)) game.realm.treasury = 10.45;
    if (!isFinite(game.realm.gdp) || game.realm.gdp <= 0) game.realm.gdp = 82.4;
    if (!isFinite(game.budget.sovereignDebt)) game.budget.sovereignDebt = 5.0;
    if (!isFinite(game.realm.taxRate)) game.realm.taxRate = 1.0;

    // 1. Calculate Provincial Average Development & Infrastructure
    let totalInfra = 0;
    game.provinces.forEach(p => { 
        if (!isFinite(p.infra)) p.infra = 50;
        totalInfra += p.infra; 
    });
    const avgInfra = game.provinces.length > 0 ? (totalInfra / game.provinces.length) : 50;

    // 2. Corporate Valuations Sum & Sanitization
    let totalCorpValuation = 0;
    game.corporations.forEach(c => { 
        if (!isFinite(c.valuation) || c.valuation <= 0) c.valuation = 15.0;
        c.valuation = Math.min(300.0, c.valuation);
        totalCorpValuation += c.valuation; 
    });

    // 3. Commodity Market Effects
    const oilObj = game.commodities.find(c => c.id === 'oil');
    const gasObj = game.commodities.find(c => c.id === 'gas');
    const oilPrice = (oilObj && isFinite(oilObj.price)) ? oilObj.price : 75;
    const gasPrice = (gasObj && isFinite(gasObj.price)) ? gasObj.price : 4.0;

    // 4. Calculate Revenues
    const rev = game.budget.revenue;
    const corpBaseTax = totalCorpValuation * 0.003 * game.realm.taxRate;
    const stateCorpRevenue = game.corporations.reduce((total, corporation) => {
        if (!corporation.stateOwned) return total;
        return total + (corporation.valuation * (corporation.stateRevenueRate || 0.01));
    }, 0);
    rev.corporateTax = +(corpBaseTax + stateCorpRevenue).toFixed(2);
    rev.energyExports = +((gasPrice * 0.25) + (oilPrice * 0.01)).toFixed(2);
    rev.customsTariffs = +(game.realm.gdp * 0.005).toFixed(2);
    rev.publicWorksReturn = game.theme?.id === "palestine-1936"
        ? +Math.min(0.05, Math.max(0, Number(game.budget.expenditure?.infrastructure) || 0) * 0.05).toFixed(3)
        : 0;
    const communityWorksBudget = game.theme?.id === 'palestine-1936' && typeof getCommunityWorksMonthlyBudget === 'function'
        ? getCommunityWorksMonthlyBudget()
        : { maintenance: 0, receipts: 0 };
    rev.communityWorksReturn = Number(communityWorksBudget.receipts) || 0;
    rev.total = +(rev.corporateTax + rev.energyExports + rev.customsTariffs + rev.publicWorksReturn + rev.communityWorksReturn).toFixed(3);

    // 5. Calculate Expenditures & Debt Servicing
    const exp = game.budget.expenditure;
    const woundedCount = Math.max(0, Number(game.military?.wounded) || 0);
    exp.woundedCare = +(woundedCount * 0.00002).toFixed(5);
    exp.prisonOperations = +(game.prisons?.currentMonthlyCost || 0);
    const volunteerRecruitment = typeof PALESTINE_VOLUNTEER_RECRUITMENT === "undefined"
        ? { monthlyMaintenancePerVolunteer: 0.005 }
        : PALESTINE_VOLUNTEER_RECRUITMENT;
    exp.volunteerMaintenance = game.theme?.id === "palestine-1936"
        ? +((Math.max(0, Number(game.revolution?.armedManpower) || 0) * volunteerRecruitment.monthlyMaintenancePerVolunteer)).toFixed(3)
        : 0;
    if (game.realm.bankrupt) {
        // Insolvent states cannot keep funding discretionary programs at full scale.
        exp.military = Math.max(0.1, +(exp.military * 0.85).toFixed(2));
        exp.infrastructure = Math.max(0.1, +(exp.infrastructure * 0.75).toFixed(2));
        exp.education = Math.max(0.1, +(exp.education * 0.85).toFixed(2));
    }
    const debtRatio = game.realm.gdp > 0 ? (game.budget.sovereignDebt / game.realm.gdp) : 0.05;
    // Bond rates follow inflation, then add a risk premium for excessive debt.
    const inflationRate = Math.max(0, (game.realm.inflation || 0) / 100);
    const riskPremium = Math.max(0, debtRatio - 0.5) * 0.08;
    const effectiveInterestRate = Math.min(0.35, inflationRate + 0.02 + riskPremium);
    game.budget.effectiveInterestRate = effectiveInterestRate;
    
    exp.debtServicing = +(game.budget.sovereignDebt * effectiveInterestRate / 12).toFixed(2);
    exp.colonyHealthcare = Math.max(0, Number(exp.colonyHealthcare) || 0);
    exp.communityWorksMaintenance = Number(communityWorksBudget.maintenance) || 0;
    exp.total = +(exp.military + exp.healthcare + exp.colonyHealthcare + exp.infrastructure + exp.education + exp.administration + exp.debtServicing + exp.woundedCare + exp.prisonOperations + exp.volunteerMaintenance + exp.communityWorksMaintenance).toFixed(5);
    if (game.theme?.id === 'palestine-1936' && typeof finalizeCommunityWorksMaintenanceFunding === 'function') {
        finalizeCommunityWorksMaintenanceFunding(exp.communityWorksMaintenance, rev.total, exp.total + totalSurveillanceUpkeep);
    }

    // 6. Surveillance & Faction Costs
    totalSurveillanceUpkeep = 0;
    game.factions.forEach(f => {
        if (f.underSurveillance) totalSurveillanceUpkeep += game.config.surveillanceMonthlyCost;
    });

    // 7. Monthly Treasury Balance Net Change
    const monthlyNetBalance = rev.total - (exp.total + totalSurveillanceUpkeep);
    const projectedTreasury = game.realm.treasury + monthlyNetBalance;
    game.budget.lastAutomaticBorrowing = 0;
    game.budget.lastUnpaidDeficit = 0;
    if (projectedTreasury < 0) {
        const deficit = Math.abs(projectedTreasury);
        const debtCeiling = game.getSovereignDebtCeiling();
        const borrowingCapacity = Math.max(0, debtCeiling - (game.budget.sovereignDebt || 0));
        const borrowed = Math.min(deficit, borrowingCapacity);
        const unpaidDeficit = Math.max(0, deficit - borrowed);

        if (borrowed > 0) {
            game.budget.sovereignDebt = +((game.budget.sovereignDebt || 0) + borrowed).toFixed(5);
            game.budget.issuedBonds = +((game.budget.issuedBonds || 0) + borrowed).toFixed(5);
            game.budget.lastAutomaticBorrowing = +borrowed.toFixed(5);
            log(`AUTOMATIC DEFICIT FINANCING: Borrowed $${borrowed.toFixed(2)}B to cover this month's shortfall.`);
        }

        game.realm.treasury = 0;
        if (unpaidDeficit > 0) {
            game.budget.lastUnpaidDeficit = +unpaidDeficit.toFixed(5);
            game.realm.bankrupt = true;
            game.realm.unpaidBills = +(unpaidDeficit + (game.realm.unpaidBills || 0)).toFixed(2);
            game.realm.stability = Math.max(0, game.realm.stability - 3);
            game.realm.approval = Math.max(0, game.realm.approval - 2);
            log(`SOVEREIGN INSOLVENCY: Borrowing limit reached at $${debtCeiling.toFixed(2)}B debt. $${unpaidDeficit.toFixed(2)}B in obligations went unpaid.`);
        }
    } else {
        game.realm.treasury = +Math.min(999.0, projectedTreasury).toFixed(5);
        game.budget.lastAutomaticBorrowing = 0;
        if (game.realm.bankrupt && game.realm.treasury >= 1.0) {
            game.realm.bankrupt = false;
            game.realm.unpaidBills = Math.max(0, (game.realm.unpaidBills || 0) - 1.0);
            log("SOVEREIGN FINANCES STABILIZED: Emergency austerity measures are easing.");
        }
    }

    // Bankruptcy Warning Check
    if (game.realm.bankrupt && !game.usedEvents.has("treasury_deficit_warning")) {
        game.realm.stability = Math.max(0, game.realm.stability - 15);
        log("⚠️ SOVEREIGN TREASURY DEFICIT! Sovereign reserves depleted below $0B.");
        game.aiDirector.eventQueue.push({
            id: "treasury_deficit_warning",
            title: "SOVEREIGN TREASURY BANKRUPTCY WARNING",
            desc: "The realm has reached its sovereign borrowing limit and cannot finance further deficits. Unpaid bills are accumulating. Reduce spending or increase revenue immediately.",
            choices: [
            { text: "📉 Emergency Austerity (-10% military, infrastructure & education spending)", act: () => { const exp = game.budget.expenditure; exp.military = +(exp.military * 0.9).toFixed(2); exp.infrastructure = +(exp.infrastructure * 0.9).toFixed(2); exp.education = +(exp.education * 0.9).toFixed(2); log("Emergency austerity reduced discretionary spending to control the deficit."); } },
            { text: "📈 Enforce Emergency Tax Levies (+Tax Rate, -10 Approval)", act: () => { if (typeof adjustTax === 'function') adjustTax(1); else { game.realm.taxRate = (game.realm.taxRate || 1.0) + 0.2; game.realm.approval = Math.max(0, game.realm.approval - 10); } } },
            { text: "⚖️ Declare Sovereign Bankruptcy (restructure debt, settle arrears, impose austerity)", act: () => declareSovereignBankruptcy() }
            ]
        });
        game.usedEvents.add("treasury_deficit_warning");
    }

    // 8. Bounded Macro GDP Growth Mechanics (Capped at -1.0% to +0.8% monthly)
    const investmentEffects = getPublicInvestmentEffects();
    const infrastructureUpkeepDrag = investmentEffects.infrastructureGrowthPenalty;
    const infraGrowthBonus = Math.min(0.003, (avgInfra - 50) * 0.0001);
    const corpGrowthBonus = Math.min(0.003, (totalCorpValuation - 75) * 0.00002);
    const taxBurdenPenalty = (game.realm.taxRate - 1.0) * 0.002;
    const economicTechnologyBonus = Math.min(0.0005, (Number(game.technology?.economic) || 0) * 0.000005);
    const stewardshipBonus = Math.min(0.0003, Math.max(0, (game.getRealmCouncilSkills?.().stewardship || 0) - 25) * 0.00001);

    const averageRegionalLiteracy = game.theme?.id === 'palestine-1936' && game.provinces?.length
        ? game.provinces.reduce((total, province) => total + (Number(province.literacy) || 0), 0) / game.provinces.length
        : 0;
    const humanCapitalGrowthBonus = game.theme?.id === 'palestine-1936'
        ? Math.min(0.0002, Math.max(0, averageRegionalLiteracy - 30) * 0.000006)
        : 0;
    const rawGdpGrowthRate = (0.002 + infraGrowthBonus + corpGrowthBonus + economicTechnologyBonus + stewardshipBonus + humanCapitalGrowthBonus - taxBurdenPenalty - (game.demographics?.mobilizationGrowthPenalty || 0) - infrastructureUpkeepDrag);
    const publicWorksGrowthBonus = game.theme?.id === "palestine-1936"
        ? Math.min(0.004, Math.max(0, Number(exp.infrastructure) || 0) * 0.0025)
        : 0;
    const monthlyGdpGrowthRate = Math.max(-0.01, Math.min(0.008, rawGdpGrowthRate + publicWorksGrowthBonus));
    
    const gdpDelta = game.realm.gdp * monthlyGdpGrowthRate;
    game.realm.gdp = Math.max(20.0, Math.min(500.0, +(game.realm.gdp + gdpDelta).toFixed(2)));

    if (game.theme?.id === "palestine-1936") {
        const healthSupportGain = Math.max(0, (Number(exp.healthcare) || 0) - 0.1) * 0.5;
        const educationSupportGain = Math.max(0, (Number(exp.education) || 0) - 0.1) * 0.5;
        const monthlySupportGain = Math.min(0.6, healthSupportGain + educationSupportGain);
        if (monthlySupportGain > 0) {
            game.provinces.forEach(province => {
                province.loyalty = Math.min(100, (Number(province.loyalty) || 0) + monthlySupportGain);
            });
            game.revolution.popularSupport = Math.min(100, (Number(game.revolution.popularSupport) || 0) + monthlySupportGain);
        }
    }

    if (investmentEffects.infrastructureRatio < 1) {
        const monthlyDeterioration = (1 - investmentEffects.infrastructureRatio) * 0.8;
        game.provinces.forEach(province => {
            province.infra = Math.max(0, (Number(province.infra) || 0) - monthlyDeterioration);
        });
    } else if (investmentEffects.infrastructureRatio > 1) {
        const monthlyRepair = Math.min(0.2, (investmentEffects.infrastructureRatio - 1) * 0.2);
        game.provinces.forEach(province => {
            province.infra = Math.min(100, (Number(province.infra) || 0) + monthlyRepair);
        });
    }

    // 9. Inflation & Unemployment Physics
    const stateSpendingPressure = (exp.infrastructure + exp.healthcare + exp.colonyHealthcare) * 0.03;
    if (stateSpendingPressure > 0.12 || game.economyPolicies?.devalued) {
        game.realm.inflation = Math.min(25.0, +(game.realm.inflation + 0.1).toFixed(1));
    } else {
        game.realm.inflation = Math.max(1.5, +(game.realm.inflation - 0.05).toFixed(1));
    }

    if (gdpDelta > 0.1 || exp.infrastructure > 1.5) {
        game.realm.unemployment = Math.max(2.5, +(game.realm.unemployment - 0.08).toFixed(1));
    } else {
        game.realm.unemployment = Math.min(18.0, +(game.realm.unemployment + 0.05).toFixed(1));
    }

    // 10. Currency Exchange Engine
    if (debtRatio > 0.5 || game.realm.bankrupt || game.realm.inflation > 8.0) {
        game.currency.usdExchange = Math.max(0.08, +(game.currency.usdExchange * 0.995).toFixed(3));
        game.currency.trend = "-0.5%";
        game.currency.confidence = "Weaken Foreign Reserve Backing";
    } else {
        game.currency.usdExchange = Math.min(0.60, +(game.currency.usdExchange * 1.002).toFixed(3));
        game.currency.trend = "+0.2%";
        game.currency.confidence = "Strong Sovereign Fiscal Solvency";
    }

    // 11. Corporate Stock Drift (Capped monthly growth -0.5% to +0.8%)
    game.corporations.forEach(corp => {
        const ceo = game.characters.find(c => c.id === corp.ceoId);
        const ceoFactor = ceo ? (ceo.opinion - 50) * 0.0001 : 0;
        const valGrowth = Math.max(-0.005, Math.min(0.008, (monthlyGdpGrowthRate * 0.5) + ceoFactor));
        const valuationFloor = corp.stateOwned ? 0.5 : 3.0;
        corp.valuation = Math.max(valuationFloor, Math.min(300.0, +(corp.valuation * (1 + valGrowth)).toFixed(1)));
    });

    // 12. Commodity Market Fluctuations
    game.commodities.forEach(c => {
        const deltaPercent = (Math.random() * 3.0 - 1.4);
        c.price = Math.max(1.0, Math.min(5000.0, +(c.price * (1 + deltaPercent / 100)).toFixed(2)));
        c.trend = `${deltaPercent >= 0 ? '+' : ''}${deltaPercent.toFixed(1)}%`;
    });

    // 13. Regional community works or standard national projects.
    if (game.theme?.id === 'palestine-1936' && typeof processCommunityWorksMonthly === 'function') {
        processCommunityWorksMonthly();
    } else {
        game.projects.forEach(p => {
            if (p.active && p.progress < 100) {
                p.progress += 20;
                if (p.progress >= 100) {
                    p.active = false;
                    if (typeof p.reward === 'function') p.reward();
                    log(`MEGA-PROJECT COMPLETED: ${p.name.toUpperCase()}.`);
                    game.monthActions.push({
                        headline: `NATIONAL WORKS: ${p.name.toUpperCase()} COMMISSIONED`,
                        lead: `The throne celebrated the formal completion of ${p.name}.`
                    });
                }
            }
        });
    }

    game.blackProjects.forEach(bp => {
        if (bp.active && bp.progress < 100) {
            bp.progress += 25;
            if (bp.progress >= 100) {
                bp.active = false;
                if (typeof bp.reward === 'function') bp.reward();
                log(`BLACK PROJECT ACHIEVED: ${bp.name.toUpperCase()} ONLINE.`);
            }
        }
    });
}

// 3.5 PARLIAMENTARY TRUST & CONSTITUTIONAL CRISIS ENGINE
function simulateParliamentTrust() {
    if (game.theme?.id === "palestine-1936") return;
    if (!game.politics) return;

    // High authoritarianism or active emergency powers degrade parliamentary trust
    if (game.constitution?.emergencyActive) {
        game.politics.parliamentaryTrust = Math.max(0, game.politics.parliamentaryTrust - 1.5);
    } else if (game.politics.authoritarianism > 50) {
        game.politics.parliamentaryTrust = Math.max(0, game.politics.parliamentaryTrust - 0.5);
    } else {
        // Natural gradual recovery if democracy respected
        game.politics.parliamentaryTrust = Math.min(100, game.politics.parliamentaryTrust + 0.3);
    }

    // Low trust consequences
    if (game.politics.parliamentaryTrust < 30) {
        game.politics.opposition = Math.min(100, game.politics.opposition + 0.5);
        game.politics.parliamentSupport = Math.max(10, game.politics.parliamentSupport - 0.5);
    }

    // Extremely low trust triggers CONSTITUTIONAL CRISIS event (once triggered via aiDirector or queue)
    if (game.politics.parliamentaryTrust < 20 && !game.usedEvents.has("constitutional_crisis_event")) {
        game.usedEvents.add("constitutional_crisis_event");
        game.aiDirector.eventQueue.push({
            id: "constitutional_crisis_event",
            title: "⚖️ CONSTITUTIONAL CRISIS: PARLIAMENT DEFIANCE",
            desc: "Parliamentary Trust has fallen below 20%! Opposition parties have formed an emergency bloc and the Constitutional Court has declared recent executive decrees unconstitutional. Parliament refuses to pass the state budget!",
            choices: [
                {
                    text: "🏛️ Accept Parliamentary Supremacy (+25 Trust, -15 Authoritarianism)",
                    act: () => {
                        game.politics.parliamentaryTrust = 45;
                        game.politics.authoritarianism = Math.max(0, game.politics.authoritarianism - 15);
                        game.realm.approval = Math.min(100, game.realm.approval + 10);
                        log("CONSTITUTIONAL RESOLUTION: Crown accepted parliamentary supremacy.");
                    }
                },
                {
                    text: "📜 Dissolve Parliament & Call Emergency Elections (-10 Stability, +Opposition Seats)",
                    act: () => {
                        game.politics.nextElectionYear = game.date.getFullYear();
                        game.realm.stability = Math.max(0, game.realm.stability - 10);
                        log("CONSTITUTIONAL DECREE: Sovereign dissolved Parliament and called snap elections.");
                    }
                },
                {
                    text: "⚔️ Suspend Constitution & Enforce Direct Sovereign Rule (-30 Approval, +40 Fervor)",
                    act: () => {
                        game.constitution.emergencyActive = true;
                        game.politics.parliamentaryTrust = 0;
                        game.realm.approval = Math.max(0, game.realm.approval - 30);
                        game.regime.revolutionaryPressure = Math.min(100, game.regime.revolutionaryPressure + 40);
                        log("CRITICAL CRISIS: Sovereign suspended the constitution and enforced absolute direct rule!");
                    }
                }
            ]
        });
    }
}

// 4. DEMOGRAPHICS & ELECTIONS
function simulateDemographicsAndElections() {
    game.sanitizeState();

    let weightedApprovalSum = 0;
    let totalWeight = 0;

    game.demographics.forEach(d => {
        if (game.realm.inflation > 6) d.approval = Math.max(5, d.approval - 0.4);
        if (game.realm.unemployment > 8) d.approval = Math.max(5, d.approval - 0.5);
        if (game.realm.stability > 70) d.approval = Math.min(95, d.approval + 0.3);

        weightedApprovalSum += (d.approval * d.weight);
        totalWeight += d.weight;
    });

    if (totalWeight > 0) {
        const netPollApproval = Math.round(weightedApprovalSum / totalWeight);
        const eventModifier = game.realm.approvalEventModifier || 0;
        game.realm.approval = Math.max(5, Math.min(98, netPollApproval + eventModifier));
        game.realm.approvalEventModifier *= 0.85;
        if (Math.abs(game.realm.approvalEventModifier) < 0.1) {
            game.realm.approvalEventModifier = 0;
        }
    }

    const miseryIndex = game.realm.inflation + game.realm.unemployment;
    if (miseryIndex > 14 || game.realm.approval < 30) {
        game.regime.revolutionaryPressure = Math.min(100, game.regime.revolutionaryPressure + 0.8);
    } else {
        game.regime.revolutionaryPressure = Math.max(0, game.regime.revolutionaryPressure - 0.4);
    }

    if (game.date.getFullYear() >= game.politics.nextElectionYear && game.date.getMonth() === 9) {
        triggerGeneralElectionEvent();
    }

    game.sanitizeState();
}

// 5. MILITARY & GENERALS
function simulateMilitaryAndGenerals() {
    const militaryFaction = game.factions.find(f => f.id === 2);
    if (!militaryFaction) return;

    const militaryLoyalty = militaryFaction.loyalty;
    game.military.coupRisk = Math.max(0, Math.min(100, 8 + (88 - militaryLoyalty) * 0.9));
    game.military.officerConspiracy = Math.min(100, 38 + (88 - militaryLoyalty) * 0.4);

    if (militaryLoyalty < 40 && game.dynasty.successionSecurity < 50 && Math.random() < 0.2) {
        triggerCoupEvent();
    }
}

// 6. DIPLOMACY & FOREIGN POWERS
function simulateDiplomacyAndForeignPowers() {
    game.diplomacy.powers.forEach(p => {
        if (!p) return;

        if (p.war) {
            p.relations = Math.max(-100, p.relations - 1.4);
            p.borderTension = Math.min(100, (p.borderTension || 0) + 1.6);
            p.trade = Math.max(0, (p.trade || 0) - 0.8);
            game.realm.gdp = Math.max(20, +(game.realm.gdp * 0.995).toFixed(2));
            game.realm.inflation = Math.min(25, +(game.realm.inflation + 0.2).toFixed(1));
            game.realm.stability = Math.max(0, game.realm.stability - 0.5);
            game.military.warExhaustion = Math.min(100, (game.military.warExhaustion || 0) + 1.2);
            return;
        }

        if (p.embargo) {
            p.relations = Math.max(-100, p.relations - 0.8);
            p.trade = Math.max(0, (p.trade || 0) - 0.5);
            p.borderTension = Math.min(100, (p.borderTension || 0) + 0.7);
        }

        if (p.boycotted) {
            p.trade = Math.max(0, (p.trade || 0) - 0.4);
            p.relations = Math.max(-100, p.relations - 0.6);
        }

        if (p.economicAgreement) {
            p.trade = Math.min(15, (p.trade || 0) + 0.25);
            p.relations = Math.min(100, p.relations + 0.35);
        }

        if (game.realm.prestige > 1200) p.relations = Math.min(100, p.relations + 0.2);

        p.borderTension = Math.max(0, Math.min(100, (p.borderTension || 0) - 0.15));
    });
}

// 6.5 SCANDAL ENGINE & CORRUPTION ECOSYSTEM
function simulateScandalsAndCorruption() {
    if (!game.scandalEngine) game.scandalEngine = { activeScandals: [] };
    if (!game.corruptionSystem) game.corruptionSystem = { corruption: 28, taxEfficiency: 82, eliteCapture: 35, governmentWaste: 20 };

    const scandals = game.scandalEngine.activeScandals;
    const corruption = game.corruptionSystem;

    // Corruption affects tax efficiency and government waste
    corruption.taxEfficiency = Math.max(30, Math.min(100, 100 - corruption.corruption * 0.5));
    corruption.governmentWaste = Math.min(80, Math.max(5, corruption.corruption * 0.6));

    // Process active scandals monthly
    for (let i = scandals.length - 1; i >= 0; i--) {
        const s = scandals[i];

        // Media intensity grows or decays
        s.mediaIntensity = Math.min(100, Math.max(0, s.mediaIntensity + (s.publicBelief > 50 ? 5 : -5)));

        // Public belief drifts towards truth + evidence
        const targetBelief = Math.min(100, (s.truth * 0.4) + (s.evidence * 0.6));
        if (s.publicBelief < targetBelief) s.publicBelief = Math.min(100, s.publicBelief + 4);

        // Impact on realm metrics
        if (s.mediaIntensity > 40 && s.publicBelief > 40) {
            game.realm.approval = Math.max(0, game.realm.approval - 0.5);
            game.realm.reputation = Math.max(0, (game.realm.reputation || 50) - 0.5);
            game.politics.parliamentaryTrust = Math.max(0, (game.politics.parliamentaryTrust || 50) - 0.5);
        }

        // Dissolve scandal when intensity drops to 0
        if (s.mediaIntensity <= 0) {
            log(`SCANDAL FADED: The press and public interest in "${s.title}" has subsided.`);
            scandals.splice(i, 1);
        }
    }

    // Spontaneous scandal generation if corruption or wiretaps fail
    const intrigueDefense = Number(game.realm.characterCounterIntrigue) || 0;
    const scandalChance = Math.max(0.02, 0.08 - intrigueDefense * 0.0004);
    if (corruption.corruption > 40 && Math.random() < scandalChance && scandals.length < 3) {
        const minister = game.characters.find(c => c.type === "cabinet" && c.status === "Active");
        if (minister) {
            const newScandal = {
                id: Date.now(),
                title: `Corruption Scandal: ${minister.name}`,
                type: "Corruption",
                subjectId: minister.id,
                truth: Math.floor(50 + Math.random() * 40),
                publicBelief: 25,
                evidence: Math.floor(20 + Math.random() * 30),
                mediaIntensity: 60,
                politicalImpact: "Moderate"
            };
            scandals.push(newScandal);
            log(`SCANDAL BREAKS: Newspaper headlines report allegations that ${minister.name} siphoned state funds!`);
            game.monthActions.push({
                headline: `SCANDAL: ${minister.name.toUpperCase()} ACCUSED OF CORRUPTION`,
                lead: `Investigative reports claim ${minister.name} diverted state funds into unlisted offshore holding accounts.`
            });
        }
    }
}

// 7. NARRATIVE AI DIRECTOR
function simulateIntelligenceCases() {
    if (!game.intelligenceSystem) return;
    if (!game.intelligenceSystem.rumors) game.intelligenceSystem.rumors = [];
    if (!game.intelligenceSystem.cases) game.intelligenceSystem.cases = [];

    // Calculate dynamic intelligence case generation chance based on fervor, approval, and faction hostility
    const fervor = game.revolution?.fervor || 0;
    const approval = game.realm?.approval || 50;
    const baseChance = 0.05 + (fervor / 200) + ((100 - approval) / 300);

    const activeRumorCount = game.intelligenceSystem.rumors.filter(r => r.status !== "Resolved").length;
    if (Math.random() < baseChance && activeRumorCount < 5) {
        // Pick dynamic target character with secrets or high ambition
        const potentialTargets = game.characters.filter(c => c.status === 'Active' && c.id !== getHeadId());
        if (potentialTargets.length > 0) {
            const target = potentialTargets[Math.floor(Math.random() * potentialTargets.length)];
            const rumorTemplates = [
                `Held off-the-record meetings with regional garrison commandants.`,
                `Diverted southern tariff revenue into offshore accounts.`,
                `Held secret midnight consultations with opposition party whips.`,
                `Reported to be in private correspondence with foreign ambassadors.`,
                `Financed illegal student political committees in the capital.`
            ];
            const chosenText = `${target.name} ${rumorTemplates[Math.floor(Math.random() * rumorTemplates.length)]}`;
            
            // Check if rumor already exists
            const exists = game.intelligenceSystem.rumors.some(r => r.sourceId === target.id);
            if (!exists) {
                const newRumor = {
                    id: Date.now() + Math.floor(Math.random() * 1000),
                    text: chosenText,
                    sourceId: target.id,
                    confidence: Math.floor(50 + Math.random() * 40),
                    evidence: Math.floor(10 + Math.random() * 25),
                    sourceReliability: Math.floor(40 + Math.random() * 35),
                    verified: false,
                    status: "Rumor",
                    investigationProgress: 0,
                    risk: Math.random() > 0.5 ? "High" : "Medium",
                    createdAt: new Date(game.date)
                };
                game.intelligenceSystem.rumors.push(newRumor);
                if (typeof log === 'function') log(`🕵️ Counterintelligence flagged a new court rumor regarding ${target.name}.`);
            }
        }
    }

    // Auto-autosave check every 6 months
    if (game.totalMonthsPassed && game.totalMonthsPassed % 6 === 0) {
        if (typeof saveGameToAutosave === 'function') saveGameToAutosave();
    }
}

function clampPercent(value) {
    const num = Number(value);
    if (!isFinite(num)) return 0;
    return Math.min(100, Math.max(0, Math.round(num)));
}

function getRumorAssessmentLabel(rumor) {
    if (!rumor) return "Rumor";
    if (rumor.status) return rumor.status;
    if ((rumor.evidence || 0) >= 80 || (rumor.confidence || 0) >= 90) return "Confirmed";
    if ((rumor.evidence || 0) >= 55 || (rumor.confidence || 0) >= 65) return "Substantiated";
    if ((rumor.confidence || 0) <= 15 && (rumor.evidence || 0) <= 10) return "Discredited";
    return "Rumor";
}

function createIntelligenceCaseFromRumor(rumor, reason = "Investigative breakthrough") {
    if (!game.intelligenceSystem) return null;
    if (!game.intelligenceSystem.cases) game.intelligenceSystem.cases = [];

    const caseRecord = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        title: rumor?.text || "Unnamed intelligence case",
        sourceRumorId: rumor?.id || null,
        subjectId: rumor?.sourceId ?? null,
        status: "Open",
        priority: rumor?.risk || "Medium",
        evidence: clampPercent(rumor?.evidence || rumor?.confidence || 0),
        createdAt: new Date(game.date),
        notes: reason
    };

    game.intelligenceSystem.cases.push(caseRecord);
    return caseRecord;
}

function resolveRumorInvestigation(rumor) {
    if (!rumor) return { outcome: "Inconclusive", message: "No usable rumor dossier was available." };

    if (typeof rumor.investigationProgress !== "number") rumor.investigationProgress = 0;
    if (typeof rumor.evidence !== "number") rumor.evidence = Math.max(0, Math.min(100, Math.round((rumor.confidence || 0) * 0.35)));
    if (typeof rumor.sourceReliability !== "number") rumor.sourceReliability = Math.max(0, Math.min(100, Math.round((rumor.confidence || 50) * 0.9)));
    if (!rumor.status) rumor.status = "Rumor";

    const intelligence = game.intelligenceSystem || {};
    const domestic = intelligence.domestic || 50;
    const counterIntel = intelligence.counterIntel || 50;
    const oversight = (domestic + counterIntel) / 2;
    const target = game.characters.find(c => c.id === rumor.sourceId);
    const targetGuile = target ? ((target.ambition || 50) + (target.underSurveillance ? 10 : 0)) / 2 : 40;
    const leadQuality = (rumor.sourceReliability + rumor.evidence + oversight) / 3;
    const roll = Math.random() * 100;
    const detectionRoll = Math.random() * 100;
    const falseLeadRoll = Math.random() * 100;
    const pressure = (targetGuile + (rumor.risk === "High" ? 10 : 0)) / 2;

    rumor.investigationProgress = Math.min(100, rumor.investigationProgress + 25 + Math.floor(leadQuality / 10));

    if (falseLeadRoll < Math.max(8, 28 - leadQuality / 5)) {
        rumor.confidence = clampPercent(rumor.confidence - (15 + Math.random() * 20));
        rumor.evidence = clampPercent(rumor.evidence - (10 + Math.random() * 15));
        rumor.status = "False Lead";
        return {
            outcome: "False Lead",
            message: "The investigation was fed misleading trails and burned time without proving the allegation."
        };
    }

    if (detectionRoll < Math.max(6, 20 - oversight / 8)) {
        rumor.status = "Counterintelligence Failure";
        rumor.confidence = clampPercent(rumor.confidence + 5);
        if (target) target.underSurveillance = true;
        return {
            outcome: "Counterintelligence Failure",
            message: "The target detected the probe and likely knows the state is watching."
        };
    }

    if (roll + leadQuality / 2 > 130) {
        rumor.confidence = clampPercent(Math.max(rumor.confidence, 85));
        rumor.evidence = clampPercent(Math.max(rumor.evidence, 70));
        rumor.status = "Confirmed";
        const caseRecord = createIntelligenceCaseFromRumor(rumor, "Confirmed allegation");
        return {
            outcome: "Confirmed",
            message: caseRecord
                ? `The rumor was confirmed and converted into an intelligence case: ${caseRecord.title}.`
                : "The rumor was confirmed with strong supporting evidence."
        };
    }

    if (roll + leadQuality / 2 > 105) {
        rumor.confidence = clampPercent(Math.max(rumor.confidence, 65));
        rumor.evidence = clampPercent(Math.max(rumor.evidence, 45));
        rumor.status = "Substantiated";
        return {
            outcome: "Substantiated",
            message: "The allegation is supported, but the evidence stops short of a clean takedown."
        };
    }

    if (rumor.evidence >= 50 && roll > 60) {
        rumor.status = "Source Exposed";
        if (target) {
            game.intelligenceSystem.discoveredSecrets.add(target.id);
        }
        return {
            outcome: "Source Exposed",
            message: target
                ? `The investigation exposed the source network behind ${target.name}'s rumor stream.`
                : "The investigation exposed the source network behind the rumor."
        };
    }

    if (roll > 80 && rumor.evidence >= 35 && pressure > 35) {
        rumor.status = "Rumor Becomes Intelligence Case";
        rumor.confidence = clampPercent(Math.max(rumor.confidence, 60));
        rumor.evidence = clampPercent(Math.max(rumor.evidence, 55));
        const caseRecord = createIntelligenceCaseFromRumor(rumor, "Escalated from rumor to active case");
        return {
            outcome: "Rumor Becomes Intelligence Case",
            message: caseRecord
                ? `The rumor turned into an intelligence case: ${caseRecord.title}.`
                : "The rumor escalated into a broader intelligence case."
        };
    }

    if (rumor.confidence < 35) {
        rumor.status = "Discredited";
        rumor.confidence = clampPercent(rumor.confidence - (10 + Math.random() * 10));
        rumor.evidence = clampPercent(rumor.evidence - (5 + Math.random() * 10));
        return {
            outcome: "Discredited",
            message: "The investigation weakened the rumor and made it look substantially less credible."
        };
    }

    rumor.status = "Inconclusive";
    rumor.investigationProgress = Math.min(100, rumor.investigationProgress + 5);
    rumor.evidence = clampPercent(rumor.evidence + 4);
    return {
        outcome: "Inconclusive",
        message: "The probe produced fragments, but nothing decisive enough to close the file."
    };
}

function runNarrativeAIDirector() {
    if (game.theme?.id === "palestine-1936") return;
    const ai = game.aiDirector;

    if (game.budget.sovereignDebt > 12.0 && !game.usedEvents.has("debt_crisis")) {
        ai.tensions.deficit = "Critical";
        ai.eventQueue.push({
            id: "debt_crisis",
            title: "SOVEREIGN DEBT CRISIS",
            desc: "Foreign bondholders and credit agencies have downgraded Vancurian sovereign debt. Interest rates have spiked.",
            choices: [
                { text: "Enforce austerity package (-15 Approval, -$2.0B Debt)", act: () => { game.budget.sovereignDebt -= 2.0; game.realm.approval -= 15; log("Enforced sovereign austerity package."); } },
                { text: "Seek emergency IMF restructuring loan (+10 Inflation, -$3.0B Debt)", act: () => { game.budget.sovereignDebt -= 3.0; game.realm.inflation += 4.0; log("Accepted IMF restructuring loan."); } }
            ]
        });
        game.usedEvents.add("debt_crisis");
    }

    const rebelliousProv = game.provinces.find(p => p.separatism > 55);
    if (rebelliousProv && !game.usedEvents.has(`revolt_${rebelliousProv.id}`)) {
        ai.tensions.separatism = "High";
        const gov = game.characters.find(c => c.id === rebelliousProv.governorId);
        ai.eventQueue.push({
            id: `revolt_${rebelliousProv.id}`,
            title: `PROVINCIAL DEFIANCE IN ${rebelliousProv.name.toUpperCase()}`,
            desc: `Governor ${gov ? gov.name : 'Emissary'} has formally refused to remit provincial tax revenues to the Citadel Treasury!`,
            choices: [
                { text: `Deploy Gendarmerie to arrest Governor ${gov ? gov.name : ''} (+20 Unrest, Restore Tax)`, act: () => { rebelliousProv.unrest += 20; rebelliousProv.separatism -= 15; log(`Deployed gendarmes to quell tax revolt in ${rebelliousProv.name}.`); } },
                { text: "Grant regional tax retention rights (-$0.3B Monthly Revenue, +15 Loyalty)", act: () => { rebelliousProv.separatism -= 25; rebelliousProv.loyalty += 15; log(`Granted regional tax concessions to ${rebelliousProv.name}.`); } }
            ]
        });
        game.usedEvents.add(`revolt_${rebelliousProv.id}`);
    }
}

function triggerGeneralElectionEvent() {
    game.politics.nextElectionYear = game.date.getFullYear() + 4;
    log("NATIONAL GENERAL ELECTION CONCLUDED ACROSS ALL PROVINCES!");

    const rcp = game.parties.find(p => p.id === 'rcp');
    const rc = game.parties.find(p => p.id === 'rc');

    if (game.realm.approval > 50) {
        if (rcp) rcp.seats = 42;
        if (rc) rc.seats = 18;
    } else {
        if (rcp) rcp.seats = 22;
        if (rc) rc.seats = 36;
    }

    triggerEventModal({
        title: `GENERAL ELECTION — ${game.date.getFullYear()}`,
        desc: `Voters across all 8 provinces have cast their ballots. ${game.realm.approval > 50 ? 'The Royal Conservative Coalition retained parliamentary majority.' : 'The Reformist Opposition gained significant parliamentary seats.'}`,
        choices: [
            { text: "Accept Parliamentary Certified Election Results", act: () => { game.adjustMetric(game.realm, 'legitimacy', 10, 0, 100); updateUI(); } }
        ]
    });
}

function triggerCoupEvent() {
    log("CRITICAL CRISIS: High Command has issued an ultimatum to House Vance!");
    game.realm.stability = Math.max(0, game.realm.stability - 30);
    triggerEventModal({
        title: "MILITARY COUP IN PROGRESS",
        desc: "Generals have seized key broadcasting towers. Purge the High Command or negotiate terms immediately.",
        choices: [
            { text: "Purge the High Command (-20 Readiness, +30 Stability)", act: () => { game.military.readiness = Math.max(10, game.military.readiness - 20); game.realm.stability += 30; log("You purged the High Command. Order restored."); } },
            { text: "Concede defense budget & cabinet posts (+15 Loyalty, -$0.8B)", act: () => { game.factions.find(f=>f.id===2).loyalty += 15; game.realm.treasury -= 0.8; log("You granted military concessions."); } }
        ]
    });
}

function publishWorldInformationEcosystem() {
    publishNewspaper();
}
