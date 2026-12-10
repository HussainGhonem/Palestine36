// Palestine 1936 political movement and uprising progression.

const REV_STAGES = ["dormant", "agitation", "organization", "unrest", "insurrection", "revolution", "civil_war", "new_regime"];

function rInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function rChoice(items) { return items[Math.floor(Math.random() * items.length)]; }

function advanceRevStage() {
    const r = game.revolution;
    const index = REV_STAGES.indexOf(r.stage);
    if (index < 0 || index >= REV_STAGES.length - 1) return;
    r.stage = REV_STAGES[index + 1];
    const label = r.stage.replaceAll("_", " ");
    log(`Political movement stage advanced to ${label}.`);
    game.generationalTimeline.unshift({ year: game.date.getFullYear(), text: `Political movement advanced to ${label} stage.` });
}

function spawnRevolutionaryCell() {
    const r = game.revolution;
    const provinces = game.provinces.filter(province => province.unrest > 10);
    if (!provinces.length) return null;
    const province = rChoice(provinces);
    const cell = {
        id: `cell_${Date.now()}_${rInt(1, 999)}`,
        province: province.name,
        provinceId: province.id,
        strength: rInt(10, 35),
        support: rInt(20, 65),
        secrecy: rInt(50, 92),
        armed: false
    };
    r.cells.push(cell);
    log(`Local volunteer network organized in ${province.name}.`);
    return cell;
}

function expandRevolutionaryCells() {
    const r = game.revolution;
    if (game.theme?.id !== "palestine-1936" || !["insurrection", "revolution", "civil_war"].includes(r.stage)) return;
    if (r.organization < 15) return;
    const chance = 0.25 + (r.organization / 100) * 0.30;
    if (Math.random() < chance && r.cells.length < 12) spawnRevolutionaryCell();
    r.cells.forEach(cell => {
        if (!cell.armed && r.armedSupport > 30 && Math.random() < 0.18) {
            cell.armed = true;
            r.organizations.forEach(organization => { organization.armedCells = (organization.armedCells || 0) + 1; });
            log(`A volunteer network in ${cell.province} has gained access to arms.`);
        }
        cell.strength = Math.min(100, cell.strength + rInt(0, 3));
    });
}

function tickRevolutionStats() {
    const r = game.revolution;
    game.sanitizeState();
    const organizationBonus = r.cells.length * 2 + r.organizations.length * 4;
    r.organization = Math.min(100, r.organization + rInt(0, 2) + (organizationBonus > 0 ? 1 : 0));
    const supportBonus = game.realm.approval < 40 ? 2 : (game.realm.approval < 55 ? 1 : 0);
    r.popularSupport = Math.min(100, r.popularSupport + rInt(0, 2) + supportBonus);
    if (r.organization > 30) r.armedSupport = Math.min(100, r.armedSupport + rInt(0, 1));
    const legitimacyBonus = (r.leaders.length > 0 ? 2 : 0) + (r.popularSupport > 50 ? 1 : 0);
    r.revolutionaryLegitimacy = Math.min(100, r.revolutionaryLegitimacy + rInt(0, 1) + legitimacyBonus);
    r.governmentResponse = Math.max(0, r.governmentResponse - 1);
    r.cells.forEach(cell => {
        const province = game.provinces.find(item => item.id === cell.provinceId);
        if (province) province.unrest = Math.min(100, province.unrest + rInt(0, 2));
    });
    if (r.cooldown > 0) r.cooldown--;
}

function checkRevolutionStageTransitions() {
    const r = game.revolution;
    const upgrades = {
        agitation: () => r.organization >= 20 && r.popularSupport >= 25,
        organization: () => r.organization >= 40 && r.cells.length >= 2,
        unrest: () => r.armedSupport >= 15 || (r.popularSupport >= 60 && r.organization >= 50),
        insurrection: () => r.armedSupport >= 35 && r.organization >= 60 && r.popularSupport >= 55,
        revolution: () => r.armedSupport >= 50 && r.popularSupport >= 70 && r.revolutionaryLegitimacy >= 40
    };
    if (upgrades[r.stage]?.()) advanceRevStage();
}

function resolvePalestinianUprisingOutcome() {
    const r = game.revolution;
    if (game.theme?.id !== "palestine-1936" || !r?.revolutionDeclared || r.revolutionSucceeded || game.theme.alternateHistoryOutcome) return false;
    if ((Number(r.frontScore) || 0) >= 100 || (Number(r.mandateSecurityManpower) || 0) <= 0) {
        r.frontScore = 100;
        r.activeOperations = [];
        log("The uprising has reached a decisive victory. British Mandate authorities can no longer maintain control; an alternate-history interim administration is forming.");
        triggerRegimeChange();
        return true;
    }
    if ((Number(r.frontScore) || 0) <= -100 || (Number(r.armedManpower) || 0) <= 0) {
        r.frontScore = -100;
        r.activeOperations = [];
        log("The uprising has been decisively defeated. British Mandate authorities retain control; political organizing must continue under renewed pressure.");
        triggerRevolutionCrushed();
        return true;
    }
    return false;
}

function triggerRegimeChange() {
    const r = game.revolution;
    r.revolutionSucceeded = true;
    r.active = false;
    r.stage = "new_regime";
    let leader = r.leaders.map(id => game.characters.find(character => character.id === id && character.status === "Active")).find(Boolean);
    leader ||= game.characters.find(character => character.status === "Active" && character.type === "family") || game.characters.find(character => character.status === "Active");
    const leaderName = leader?.name || "the political leadership";
    const administration = "Palestinian interim administration (alternate-history outcome)";
    game.constitution.headOfState = administration;
    game.realm.government = administration;
    game.realm.regime = "Interim administration";
    game.realm.name = "Palestine (Interim Administration)";
    game.realm.approval = Math.max(game.realm.approval || 0, 55);
    game.realm.legitimacy = Math.max(game.realm.legitimacy || 0, 60);
    game.theme.alternateHistoryOutcome = true;
    game.theme.historicalNote = "Alternate-history outcome: a negotiated interim Palestinian administration has replaced British Mandate rule. This is a speculative game result, not a claim about actual events.";
    game.constitution.parliamentPower = "A representative system remains to be negotiated";
    if (leader) {
        game.characters.forEach(character => { character.isPlayer = character.id === leader.id; });
        leader.role = "Chair of the Palestinian interim administration (You)";
        game.dynasty.headId = leader.id;
        game.realm.rulerId = leader.id;
    }
    game.generationalTimeline.unshift({ year: game.date.getFullYear(), text: `ALTERNATE HISTORY: ${leaderName} leads a Palestinian interim administration after British Mandate authority loses control.` });
    log(`In this alternate-history campaign, ${leaderName} assumes responsibility for a Palestinian interim administration.`);
    game.aiDirector.eventQueue.push({
        id: "palestinian_interim_administration",
        title: "PALESTINIAN INTERIM ADMINISTRATION",
        desc: "In this alternate-history outcome, British Mandate authority has lost control of political administration. The new leadership must build civic institutions while the territory's international status remains unresolved.",
        choices: [
            { text: "Open negotiations with Britain", act: () => { game.realm.legitimacy = Math.min(100, game.realm.legitimacy + 8); const britain = game.diplomacy.powers.find(power => power.id === "britain"); if (britain) britain.relations = Math.min(100, (Number(britain.relations) || 0) + 5); log("Negotiations are proposed to establish a political transition."); } },
            { text: "Build local civic administration", act: () => { game.realm.stability = Math.min(100, game.realm.stability + 8); log("Local civic administration receives priority."); } },
            { text: "Consult political and community leaders", act: () => { game.revolution.popularSupport = Math.min(100, game.revolution.popularSupport + 8); log("Political and community consultations begin."); } }
        ]
    });
}

function triggerRevolutionCrushed() {
    const r = game.revolution;
    r.crushed = true;
    r.active = false;
    r.civilWar = false;
    r.stage = "dormant";
    log("British Mandate authorities suppress the movement; political organizing is forced underground.");
    game.realm.stability = Math.min(100, game.realm.stability + 20);
    game.military.readiness = Math.min(100, game.military.readiness + 10);
    game.regime.revolutionaryPressure = Math.max(0, game.regime.revolutionaryPressure - 40);
    const remainingCombatants = Math.max(0, Number(r.armedManpower) || 0);
    if (remainingCombatants && typeof addPrisoners === "function") {
        addPrisoners({ revolutionaries: remainingCombatants });
        r.woundedRebels = 0;
        log(`${remainingCombatants.toLocaleString()} remaining combatants have been detained.`);
    }
    r.armedManpower = 0;
    r.woundedRebels = 0;
    r.leaders.forEach(id => {
        const leader = game.characters.find(character => character.id === id);
        if (!leader || leader.status !== "Active") return;
        leader.status = "Imprisoned";
        leader.imprisoned = true;
        if (typeof registerPrisonerCharacter === "function") registerPrisonerCharacter(leader, "revolutionaries");
        log(`${leader.name} has been imprisoned.`);
    });
    r.cells = [];
    r.organizations = [];
    game.aiDirector.eventQueue.push({
        id: "palestinian_movement_suppressed",
        title: "MANDATE AUTHORITIES SUPPRESS THE MOVEMENT",
        desc: "British Mandate authorities have disrupted the organized movement and detained some leaders. Political grievances remain unresolved, and future organizing will take place under greater pressure.",
        choices: [
            { text: "Appeal for detainees' release", act: () => { game.realm.legitimacy = Math.min(100, game.realm.legitimacy + 5); log("The committee appeals for the release of detained organizers."); } },
            { text: "Rebuild community networks quietly", act: () => { game.revolution.organization = Math.min(100, game.revolution.organization + 5); log("Community networks begin rebuilding under pressure."); } }
        ]
    });
}

function activateRevolutionaryMovement() {
    const r = game.revolution;
    if (game.theme?.id !== "palestine-1936") return false;
    r.active = true;
    r.stage = "agitation";
    r.fervor = game.regime.revolutionaryPressure;
    r.popularSupport = Math.max(r.popularSupport || 0, 25);
    r.organization = Math.max(r.organization || 0, 10);
    r.armedManpower = 0;
    r.woundedRebels = 0;
    r.rebelWounded = 0;
    r.rebelDeaths = 0;
    r.clashes = 0;
    r.governmentCasualties = 0;
    r.rebelCasualties = 0;
    r.governmentDeaths = 0;
    r.governmentWounded = 0;
    r.governmentCaptives = 0;
    r.rebelCaptives = 0;
    r.deaths = 0;
    r.mandateSecurityManpower = Math.max(25000, Number(r.mandateSecurityManpower) || 0);
    r.mandateSecurityWounded = 0;
    r.mandateDeaths = 0;
    r.mandateWounded = 0;
    log("Political organizing regains momentum under British Mandate rule.");
    return true;
}

function simulateRevolution() {
    const r = game.revolution;
    if (game.theme?.id !== "palestine-1936") return;
    if (resolvePalestinianUprisingOutcome()) return;
    if (game.regime.revolutionaryPressure >= 100 && !r.active && !r.crushed && !r.revolutionSucceeded) {
        activateRevolutionaryMovement();
        return;
    }
    if (game.regime.revolutionaryPressure >= 100 && r.crushed) {
        r.crushed = false;
        r.leaders = [];
        r.organizations = [];
        r.cells = [];
        r.eventHistory = [];
        r.monthsActive = 0;
        activateRevolutionaryMovement();
        return;
    }
    if (!r.active) return;
    r.monthsActive++;
    tickRevolutionStats();
    expandRevolutionaryCells();
    checkRevolutionStageTransitions();
    if (r.governmentResponse >= 80 && r.popularSupport < 20 && r.armedSupport < 15) triggerRevolutionCrushed();
}
