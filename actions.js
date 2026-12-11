// actions.js – User-Triggered Action Handlers & Systems Controllers

function getLocalizedConfirmation(message) {
    return typeof translateText === "function" ? translateText(message) : message;
}

function setSpeed(s) {
    game.speed = s;
    document.querySelectorAll('.time-btn').forEach(b => b.classList.remove('active'));
    
    const btnPause = document.getElementById('btn-pause');
    const btnPlay = document.getElementById('btn-play');
    const btnFast = document.getElementById('btn-fast');

    if (s === 0 && btnPause) btnPause.classList.add('active');
    if (s === 1 && btnPlay) btnPlay.classList.add('active');
    if (s === 2 && btnFast) btnFast.classList.add('active');

    clearInterval(game.timer);
    if (game.speed > 0) {
        game.timer = setInterval(simulateDay, game.speed === 1 ? 2400 : 800);
    }
}

function bypassMonth() {
    if (game.activeEvent || game.gameOver) {
        log("Resolve the current event before advancing the month.");
        return;
    }
    setSpeed(0);
    const startingMonth = game.totalMonthsPassed || 0;
    while (
        (game.totalMonthsPassed || 0) === startingMonth &&
        !game.activeEvent &&
        !game.gameOver
    ) {
        simulateDay(true);
    }
    if (game.activeEvent) {
        saveGame();
        updateUI();
    }
}

function switchMainView(v) {
    document.querySelectorAll('.view-panel').forEach(p => {
        p.style.display = 'none';
        p.setAttribute('aria-hidden', 'true');
    });
    document.querySelectorAll('.nav-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
        b.tabIndex = -1;
    });

    const targetView = document.getElementById(`view-${v}`);
    if (targetView) {
        targetView.style.display = 'flex';
        targetView.setAttribute('aria-hidden', 'false');
    }

    const navBtn = document.querySelector(`.nav-btn[data-tab-name="${v}"]`) ||
        document.querySelector(`.nav-btn[onclick*="'${v}'"]`) ||
        document.querySelector(`.nav-btn[onclick*='"${v}"']`);
    if (navBtn) {
        navBtn.classList.add('active');
        navBtn.setAttribute('aria-selected', 'true');
        navBtn.tabIndex = 0;
    } else {
        const btns = document.querySelectorAll('.nav-btn');
        for (const btn of btns) {
            if (btn.textContent.trim().toLowerCase().includes(v)) {
                btn.classList.add('active');
                btn.setAttribute('aria-selected', 'true');
                btn.tabIndex = 0;
                break;
            }
        }
    }

    if (v === 'map') selectProvince(game.selectedProvinceId);
    updateUI();
}

function switchTab(t) {
    game.currentTab = t;
    document.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
        b.tabIndex = -1;
    });
    const btns = document.querySelectorAll('.tab-btn');
    for (const btn of btns) {
        if (btn.dataset.tabName === t || btn.textContent.trim().toLowerCase().includes(t)) {
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            btn.tabIndex = 0;
            const panel = document.getElementById("sidebar-panel");
            if (panel) panel.setAttribute("aria-labelledby", btn.id);
            break;
        }
    }
    renderCourt();
}

function adjustTax(dir) {
    game.realm.taxRate = Math.max(0.5, Math.min(2.0, game.realm.taxRate + (dir * 0.1)));
    log(game.theme?.id === "palestine-1936"
        ? (dir > 0 ? "Increased local contributions to the political organization." : "Reduced local contributions requested from supporters.")
        : (dir > 0 ? "Increased national corporate levies." : "Decreased corporate tax burdens."));
    updateUI();
}

const PROCUREMENT_PROGRAMS = {
    smallArms: { name: "Small Arms & Logistics", cost: 0.25, duration: 3, readinessGain: 3, modernizationGain: 0, equipmentGain: 3, midpointEquipmentGain: 1, industrialCapacityGain: 1 },
    armored: { name: "Armored Forces", cost: 0.75, duration: 5, readinessGain: 8, modernizationGain: 0, equipmentGain: 5, midpointEquipmentGain: 2, powerField: "armyPower", powerGain: 4, industrialCapacityGain: 2 },
    airforce: { name: "Air Force Modernization", cost: 1.2, duration: 8, readinessGain: 12, modernizationGain: 8, equipmentGain: 4, midpointEquipmentGain: 4, powerField: "airPower", powerGain: 20, industrialCapacityGain: 2 },
    navy: { name: "Naval Expansion", cost: 1.5, duration: 10, readinessGain: 10, modernizationGain: 4, equipmentGain: 5, midpointEquipmentGain: 4, powerField: "navalPower", powerGain: 10, industrialCapacityGain: 3 },
    strategic: { name: "Strategic Weapons Program", cost: 3, duration: 14, readinessGain: 20, modernizationGain: 12, equipmentGain: 6, midpointEquipmentGain: 5, powerField: "armyPower", powerGain: 20, industrialCapacityGain: 4, diplomaticPenalty: 8 }
};

const PALESTINE_VOLUNTEER_RECRUITMENT = {
    count: 100,
    cost: 1.0,
    monthlyMaintenancePerVolunteer: 0.005,
    maximum: 25000
};
const PALESTINE_LOCAL_PUBLIC_WORKS_COST = 0.5;
const PALESTINE_REVOLUTION_OPERATIONS = {
    armedResistance: { name: "Armed resistance", cost: 0.2, duration: 2 },
    districtDefense: { name: "District defense", cost: 0.15, duration: 2 },
    generalStrike: { name: "Coordinated general strike", cost: 0.1, duration: 1 },
    outpostRaid: { name: "Raid on a British outpost", cost: 0.3, duration: 1 },
    patrolAmbush: { name: "Ambush a British patrol", cost: 0.25, duration: 1 }
};

function recordPalestineConduct(action, scoreChange) {
    if (game.theme?.id !== "palestine-1936") return;
    const conduct = game.theme.playerConduct || (game.theme.playerConduct = { score: 0, actions: [] });
    conduct.score = Math.max(0, Math.min(100, (Number(conduct.score) || 0) + scoreChange));
    conduct.actions ||= [];
    conduct.actions.unshift({ action, date: game.date.toISOString(), score: conduct.score });
    conduct.actions = conduct.actions.slice(0, 12);
    conduct.label = conduct.score >= 80 ? "Guerrilla fighter"
        : conduct.score >= 55 ? "Rebel organizer"
            : conduct.score >= 25 ? "Militant organizer"
                : "Peaceful professional";
}

function organizePalestinianCollectiveAction(actionId, provinceId) {
    if (game.theme?.id !== "palestine-1936" || game.theme.playerCommunity === "jewish-agency") return;
    if (game.activeEvent) {
        log("Resolve the current dispatch before organizing a public action.");
        return;
    }

    const province = game.provinces.find(candidate => String(candidate.id) === String(provinceId));
    const action = {
        protest: { name: "Public protest", cost: 0.05, support: 2, organization: 2, unrest: 2, conduct: 5 },
        strike: { name: "Organized strike", cost: 0.15, support: 4, organization: 4, unrest: 5, conduct: 14 }
    }[actionId];
    if (!province || !action) {
        log("Public action could not be organized: choose a valid action and district.");
        return;
    }
    if (province.actionTakenThisMonth) {
        log(`Local organizers in ${province.name} have completed this month's committee action.`);
        return;
    }
    const actionCost = typeof applyDifficultyCost === 'function' ? applyDifficultyCost(action.cost) : action.cost;
    if (game.realm.treasury < actionCost) {
        log(`${action.name} in ${province.name} requires P£${actionCost.toFixed(2)}M in committee funds.`);
        return;
    }

    const undoSnapshot = typeof beginCampaignAction === 'function'
        ? beginCampaignAction(`${action.name} in ${province.name}`)
        : null;
    game.realm.treasury = +(game.realm.treasury - actionCost).toFixed(2);
    province.unrest = Math.min(100, (Number(province.unrest) || 0) + (typeof applyDifficultyPenalty === 'function' ? applyDifficultyPenalty(action.unrest) : action.unrest));
    province.loyalty = Math.min(100, (Number(province.loyalty) || 0) + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(action.support) : action.support));
    province.actionTakenThisMonth = true;
    province.eventHistory ||= [];
    province.eventHistory.push({ date: game.date.toISOString(), type: 'player action', title: `${action.name} organized` });
    game.revolution.organization = Math.min(100, (Number(game.revolution.organization) || 0) + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(action.organization) : action.organization));
    game.revolution.popularSupport = Math.min(100, (Number(game.revolution.popularSupport) || 0) + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(action.support) : action.support));
    game.regime.revolutionaryPressure = Math.min(100, (Number(game.regime.revolutionaryPressure) || 0) + (typeof applyDifficultyPenalty === 'function' ? applyDifficultyPenalty(actionId === "strike" ? 3 : 1) : (actionId === "strike" ? 3 : 1)));
    if (actionId === "strike") game.realm.gdp = Math.max(20, game.realm.gdp - 0.05);
    recordPalestineConduct(action.name, action.conduct);
    game.monthActions.push({
        headline: `${action.name.toUpperCase()} IN ${province.name.toUpperCase()}`,
        lead: `Local organizers report a ${action.name.toLowerCase()} in ${province.name}. Support and organization shifted, while Mandate pressure and disruption rose.`
    });
    if (typeof recordCampaignPlayerAction === 'function') recordCampaignPlayerAction(`Public action: ${province.name}`, action.name);
    log(`${action.name} organized in ${province.name}; local support increased and public pressure rose.`);
    updateUI();
    saveGame();
    if (typeof completeCampaignAction === 'function') completeCampaignAction(undoSnapshot);
}

function organizeJewishCommunityAction(actionId) {
    if (game.theme?.id !== "palestine-1936" || game.theme.playerCommunity !== "jewish-agency") return;
    if (game.activeEvent) {
        log("Resolve the current dispatch before organizing a community initiative.");
        return;
    }

    const jewishCampaign = game.theme.jewishCampaign || (game.theme.jewishCampaign = { support: 48, security: 35, diplomacy: 35, relief: 0 });
    const actions = {
        relief: { name: "Fund neighborhood relief", cost: 0.3, support: 3, relief: 5, diplomacy: 0, conduct: -4, relations: 2 },
        labor: { name: "Organize a labor council", cost: 0.2, support: 4, relief: 0, diplomacy: 1, conduct: 4 },
        protest: { name: "Organize a public protest", cost: 0.05, support: 2, relief: 0, diplomacy: 1, conduct: 5, relations: 1 },
        strike: { name: "Organize a labor strike", cost: 0.15, support: 4, relief: 0, diplomacy: 0, conduct: 14 },
        petition: { name: "Petition the Mandate Commission", cost: 0.1, support: 1, relief: 0, diplomacy: 5, conduct: -3 },
        dialogue: { name: "Open intercommunal talks", cost: 0.2, support: 2, relief: 2, diplomacy: 6, conduct: -6, relations: 6 },
        protection: { name: "Expand community protection networks", cost: 0.25, support: 1, relief: 0, diplomacy: 0, conduct: 8, security: 5 }
    };
    const action = actions[actionId];
    if (!action) {
        log("Community initiative could not be organized: choose a valid initiative.");
        return;
    }
    const actionCost = typeof applyDifficultyCost === 'function' ? applyDifficultyCost(action.cost) : action.cost;
    if (game.realm.treasury < actionCost) {
        log(`${action.name} requires P£${actionCost.toFixed(2)}M in community funds.`);
        return;
    }
    const undoSnapshot = typeof beginCampaignAction === 'function'
        ? beginCampaignAction(action.name)
        : null;
    game.realm.treasury = +(game.realm.treasury - actionCost).toFixed(2);
    jewishCampaign.support = Math.min(100, jewishCampaign.support + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(action.support) : action.support));
    jewishCampaign.relief = Math.min(100, jewishCampaign.relief + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(action.relief) : action.relief));
    jewishCampaign.diplomacy = Math.min(100, jewishCampaign.diplomacy + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(action.diplomacy) : action.diplomacy));
    jewishCampaign.security = Math.min(100, jewishCampaign.security + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(action.security || 0) : (action.security || 0)));
    game.theme.communityRelations = Math.max(0, Math.min(100, (Number(game.theme.communityRelations) || 35) + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(action.relations || 0) : (action.relations || 0))));
    if (actionId === "protest") game.realm.stability = Math.max(0, game.realm.stability - 0.5);
    if (actionId === "strike") game.realm.gdp = Math.max(20, game.realm.gdp - 0.05);
    recordPalestineConduct(action.name, action.conduct);
    game.monthActions.push({
        headline: `${action.name.toUpperCase()}`,
        lead: `Jewish Agency and community organizers report progress on ${action.name.toLowerCase()}.`
    });
    if (typeof recordCampaignPlayerAction === 'function') recordCampaignPlayerAction('Jewish Agency community action', action.name);
    log(`${action.name} completed; Jewish community support is now ${jewishCampaign.support}%.`);
    updateUI();
    saveGame();
    if (typeof completeCampaignAction === 'function') completeCampaignAction(undoSnapshot);
}

function declarePalestinianRevolution() {
    if (game.theme?.id !== "palestine-1936" || game.theme.alternateHistoryOutcome) return;
    if (game.activeEvent) {
        log("Resolve the current dispatch before declaring an armed uprising.");
        return;
    }

    const revolution = game.revolution;
    if (revolution.revolutionDeclared) {
        log("The alternate-history armed uprising has already been declared.");
        return;
    }
    if (!window.confirm(getLocalizedConfirmation("Declare an armed uprising? This creates a major alternate-history divergence and brings ongoing conflict and risk. Undo is available only until time advances, another action is taken, or the page is reloaded. Continue?"))) return;

    const undoSnapshot = typeof beginCampaignAction === 'function'
        ? beginCampaignAction("declared an armed uprising")
        : null;
    revolution.active = true;
    revolution.crushed = false;
    revolution.revolutionDeclared = true;
    revolution.stage = "revolution";
    revolution.civilWar = true;
    revolution.fervor = Math.min(99, Math.max(70, Number(revolution.fervor) || 0));
    game.regime.revolutionaryPressure = Math.min(99, Math.max(70, Number(game.regime.revolutionaryPressure) || 0));
    game.theme.alternateHistoryDivergence = "Alternate-history divergence: the movement has declared an armed uprising against British Mandate rule. This is a speculative game choice, not the historical course of 1936.";
    game.generationalTimeline.unshift({
        year: game.date.getFullYear(),
        text: "ALTERNATE HISTORY: The political movement declares an armed uprising against British Mandate rule."
    });
    log("ALTERNATE HISTORY: The political movement declares an armed uprising against British Mandate rule.");
    updateUI();
    saveGame();
    if (typeof completeCampaignAction === 'function') completeCampaignAction(undoSnapshot);
}

function organizePalestinianArmedVolunteers() {
    if (game.theme?.id !== "palestine-1936" || game.theme.alternateHistoryOutcome) return;
    if (game.activeEvent) {
        log("Resolve the current dispatch before organizing volunteers.");
        return;
    }

    const revolution = game.revolution;
    const recruitment = PALESTINE_VOLUNTEER_RECRUITMENT;
    const availableWorkers = Math.floor(Math.max(0, Number(game.demographics?.civilianWorkforce) || 0) * 1000000);
    const remainingCapacity = recruitment.maximum - Math.max(0, Number(revolution.armedManpower) || 0);
    if (game.realm.treasury < recruitment.cost || availableWorkers < recruitment.count || remainingCapacity < recruitment.count) {
        log(`Volunteer organizing requires P£${recruitment.cost.toFixed(2)}M, ${recruitment.count.toLocaleString()} available adult volunteers, and remaining capacity.`);
        return;
    }
    if (!window.confirm(getLocalizedConfirmation(`Organize ${recruitment.count.toLocaleString()} armed volunteers? This alternate-history choice spends funds and adds recurring monthly maintenance. Undo is available only until time advances, another action is taken, or the page is reloaded. Continue?`))) return;

    const undoSnapshot = typeof beginCampaignAction === 'function'
        ? beginCampaignAction("organized armed volunteers")
        : null;
    game.realm.treasury = +(game.realm.treasury - recruitment.cost).toFixed(2);
    revolution.active = true;
    revolution.armedManpower = Math.max(0, Number(revolution.armedManpower) || 0) + recruitment.count;
    revolution.armedSupport = Math.min(100, (Number(revolution.armedSupport) || 0) + 5);
    revolution.organization = Math.min(100, (Number(revolution.organization) || 0) + 3);
    game.updateNationalPopulationMetrics?.();

    if (!game.theme.alternateHistoryDivergence) {
        game.theme.alternateHistoryDivergence = "Alternate-history divergence: the movement has organized armed volunteers. This is a speculative game choice, not the historical course of 1936.";
    }
    log(`ALTERNATE HISTORY: ${recruitment.count.toLocaleString()} armed volunteers join the movement; P£${recruitment.cost.toFixed(2)}M is spent on organizing, with P£${(recruitment.count * recruitment.monthlyMaintenancePerVolunteer).toFixed(2)}M monthly maintenance.`);
    updateUI();
    saveGame();
    if (typeof completeCampaignAction === 'function') completeCampaignAction(undoSnapshot);
}

function launchPalestinianOperation(operationId, provinceId) {
    if (game.theme?.id !== "palestine-1936" || !game.revolution?.revolutionDeclared || game.theme.alternateHistoryOutcome) return;
    if (game.activeEvent) {
        log("Resolve the current dispatch before launching an operation.");
        return;
    }

    const operation = PALESTINE_REVOLUTION_OPERATIONS[operationId];
    const province = game.provinces.find(candidate => String(candidate.id) === String(provinceId));
    if (!operation || !province) {
        log("Operation could not be launched: choose a valid operation and district.");
        return;
    }
    game.revolution.activeOperations ||= [];
    if (game.revolution.activeOperations.length > 0) {
        log("An operation is already underway. Let it resolve before launching another.");
        return;
    }
    if (game.realm.treasury < operation.cost) {
        log(`Operation could not be launched: P£${operation.cost.toFixed(2)}M in committee funds is required.`);
        return;
    }
    if (operationId === "armedResistance" && (Number(game.revolution.armedManpower) || 0) < 500) {
        log("An armed resistance operation requires at least 500 organized volunteers.");
        return;
    }
    if (["outpostRaid", "patrolAmbush"].includes(operationId) && (Number(game.revolution.armedManpower) || 0) < 100) {
        log(`${operation.name} requires at least 100 organized volunteers.`);
        return;
    }
    if (!window.confirm(getLocalizedConfirmation(`Start ${operation.name} in ${province.name}? This alternate-history operation spends funds and may have lasting consequences. Undo is available only until time advances, another action is taken, or the page is reloaded. Continue?`))) return;

    const undoSnapshot = typeof beginCampaignAction === 'function'
        ? beginCampaignAction(`${operation.name} in ${province.name}`)
        : null;
    game.realm.treasury = +(game.realm.treasury - operation.cost).toFixed(2);
    game.revolution.activeOperations.push({
        operationId,
        name: operation.name,
        provinceId: province.id,
        provinceName: province.name,
        duration: operation.duration,
        monthsRemaining: operation.duration,
        progress: 0,
        startedAt: game.date.toISOString()
    });
    recordPalestineConduct(operation.name, operationId === "outpostRaid" ? 55 : 60);
    log(`ALTERNATE HISTORY: ${operation.name} begins in ${province.name}; expected duration ${operation.duration} month(s).`);
    updateUI();
    saveGame();
    if (typeof completeCampaignAction === 'function') completeCampaignAction(undoSnapshot);
}

function completePalestinianUprising() {
    if (game.theme?.id !== "palestine-1936" || game.activeEvent) return;
    if (typeof resolvePalestinianUprisingOutcome !== "function" || !resolvePalestinianUprisingOutcome()) {
        log("The uprising has not reached a decisive outcome yet.");
        return;
    }

    const queue = game.aiDirector?.eventQueue || [];
    const eventIndex = queue.findIndex(event =>
        event.id === "palestinian_interim_administration" || event.id === "palestinian_movement_suppressed"
    );
    if (eventIndex >= 0) {
        const [event] = queue.splice(eventIndex, 1);
        triggerEventModal(event);
    }
    updateUI();
    saveGame();
}

function fundCommunityOrganizing() {
    if (game.theme?.id !== "palestine-1936" || game.theme.playerCommunity === 'jewish-agency') return;
    const cost = typeof applyDifficultyCost === 'function' ? applyDifficultyCost(0.1) : 0.1;
    if ((Number(game.realm?.treasury) || 0) < cost) {
        log("Community organizing could not be funded: campaign funds are insufficient.");
        return;
    }
    const undoSnapshot = typeof beginCampaignAction === 'function'
        ? beginCampaignAction('funded community organizing')
        : null;
    game.realm.treasury -= cost;
    game.revolution.organization = Math.min(100, (game.revolution.organization || 0) + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(3) : 3));
    game.revolution.popularSupport = Math.min(100, (game.revolution.popularSupport || 0) + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(2) : 2));
    game.dynasty.influence = Math.min(100, (game.dynasty.influence || 0) + (typeof applyDifficultyGain === 'function' ? applyDifficultyGain(2) : 2));
    if (typeof recordCampaignPlayerAction === 'function') recordCampaignPlayerAction('Community organization', 'Funded local relief, communications, and political organizing');
    const community = game.theme.playerCommunity === "jewish-agency" ? "Jewish Agency" : "Arab Higher Committee";
    log(`${community} funds support local relief, communications, and political organizing.`);
    game.monthActions.push({
        headline: "LOCAL ORGANIZING EXPANDS",
        lead: `${community} allocates funds to strengthen community relief and political coordination.`
    });
    updateUI();
    if (typeof saveGame === 'function') saveGame();
    if (typeof completeCampaignAction === 'function') completeCampaignAction(undoSnapshot);
}

function defenseProcurement(categoryId = 'armored') {
    const specification = PROCUREMENT_PROGRAMS[categoryId] || PROCUREMENT_PROGRAMS.armored;
    const military = game.military;
    const cost = specification.cost;

    military.procurementHistory ||= [];
    military.procurementPrograms ||= [];

    if (game.realm.treasury < cost) {
        log(`Defense procurement request denied: insufficient treasury funds for ${specification.name}.`);
        return;
    }

    game.realm.treasury -= cost;
    military.procurementBudget = (military.procurementBudget || 0) + cost;
    military.procurementPrograms.push({
        id: `procurement_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ...specification,
        status: "In Production",
        monthsCompleted: 0,
        progress: 0,
        midpointDelivered: false,
        contractedDate: game.date.toISOString()
    });

    military.readiness = Math.min(150, (military.readiness || 0) + 1);
    game.economy ||= {};
    game.economy.industrialCapacity = Math.min(100, (game.economy.industrialCapacity || 0) + specification.industrialCapacityGain);
    const militaryFaction = game.factions?.find(f => f.id === 2);
    if (militaryFaction) militaryFaction.loyalty = Math.min(100, (militaryFaction.loyalty || 0) + 8);
    game.realm.approval = Math.max(0, (game.realm.approval || 0) - (specification.diplomaticPenalty ? 4 : 2));
    if (specification.diplomaticPenalty) {
        game.diplomacy?.powers?.forEach(power => { power.relations = Math.max(-100, (power.relations || 0) - specification.diplomaticPenalty); });
    }

    log(`Defense procurement approved: ${specification.name} contracted for $${cost.toFixed(2)}B. Production begins; readiness +1, industrial capacity +${specification.industrialCapacityGain}.`);
    game.monthActions.push({
        headline: `${specification.name.toUpperCase()} CONTRACT SIGNED`,
        lead: `The government authorized $${cost.toFixed(2)}B for a ${specification.duration}-month military modernization program. Treasury funds have been committed and production has begun.`
    });
    updateUI();
}

function adjustMilitaryBudget(cost) {
    defenseProcurement(cost === 0.5 ? 'armored' : 'smallArms');
}

function collectCommunityContributions(amount) {
    if (game.theme?.id === "palestine-1936") {
        const contribution = Math.max(0, Number(amount) || 0);
        if ((game.realm.inflation || 0) >= 20) {
            log("Contributions are paused while prices remain exceptionally unstable.");
            return;
        }
        const undoSnapshot = typeof beginCampaignAction === 'function'
            ? beginCampaignAction('collected community contributions')
            : null;
        game.realm.treasury += contribution;
        log(`Supporters contribute P£${contribution.toFixed(1)}M to the committee fund.`);
        updateUI();
        if (typeof saveGame === 'function') saveGame();
        if (typeof completeCampaignAction === 'function') completeCampaignAction(undoSnapshot);
        return;
    }
    const debtCeiling = game.getSovereignDebtCeiling();
    const debt = game.budget.sovereignDebt || 0;
    const inflation = game.realm.inflation || 0;
    if (debt >= debtCeiling) {
        log(`BOND ISSUE BLOCKED: Debt is already at the sovereign ceiling of $${debtCeiling.toFixed(1)}B.`);
        return;
    }
    if (inflation >= 20) {
        log("BOND ISSUE BLOCKED: Inflation is too high to borrow responsibly. Reduce inflation first.");
        return;
    }
    const approvedAmount = Math.min(amount, debtCeiling - debt);
    game.budget.sovereignDebt += approvedAmount;
    game.budget.issuedBonds += approvedAmount;
    game.realm.treasury += approvedAmount;
    log(`ISSUED $${approvedAmount.toFixed(1)}B IN SOVEREIGN DEBT BONDS. Debt ceiling: $${debtCeiling.toFixed(1)}B.`);
    updateUI();
}

// Preserve compatibility with existing saved campaigns or bookmarked UI actions.
function issueSovereignBonds(amount) {
    return collectCommunityContributions(amount);
}

function declareSovereignBankruptcy() {
    if (!game.realm.bankrupt) {
        log("Bankruptcy is available only after the realm reaches sovereign insolvency.");
        return;
    }

    const debtBefore = Math.max(0, Number(game.budget.sovereignDebt) || 0);
    const restructuredDebt = +(debtBefore * 0.5).toFixed(5);
    const debtRelief = +(debtBefore - restructuredDebt).toFixed(5);
    const settledArrears = Math.max(0, Number(game.realm.unpaidBills) || 0);
    const expenditure = game.budget.expenditure;
    ['military', 'infrastructure', 'education'].forEach(sector => {
        expenditure[sector] = Math.max(0.1, +((Number(expenditure[sector]) || 0) * 0.85).toFixed(2));
    });

    game.budget.sovereignDebt = restructuredDebt;
    game.budget.restructuredDebt = +((game.budget.restructuredDebt || 0) + debtRelief).toFixed(5);
    game.budget.issuedBonds = Math.max(0, (Number(game.budget.issuedBonds) || 0) - debtRelief);
    game.realm.unpaidBills = 0;
    game.realm.bankrupt = false;
    game.realm.stability = Math.max(0, (game.realm.stability || 0) - 12);
    game.realm.approval = Math.max(0, (game.realm.approval || 0) - 10);
    game.realm.legitimacy = 0;
    game.realm.prestige = 0;
    game.realm.inflation = Math.min(25, (game.realm.inflation || 0) + 2);

    log(`SOVEREIGN BANKRUPTCY DECLARED: $${debtRelief.toFixed(2)}B of debt was written down and $${settledArrears.toFixed(2)}B in arrears restructured. Military, infrastructure, and education budgets were cut by 15%.`);
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUI === 'function') updateUI();
}

function amendConstitution(article, value) {
    game.constitution[article] = value;
    if (article === 'headOfState') {
        const effects = {
            'Monarchic Supreme Executive': [3, 0, -4, 8, 0],
            'Constitutional Crown': [1, 3, 2, 2, -2],
            'Ceremonial Monarch': [-1, 6, 5, -6, -4]
        }[value] || [0, 0, 0, 0, 0];
        game.realm.stability = Math.max(0, Math.min(100, (game.realm.stability || 0) + effects[0]));
        game.realm.legitimacy = Math.max(0, Math.min(100, (game.realm.legitimacy || 0) + effects[1]));
        game.realm.approval = Math.max(0, Math.min(100, (game.realm.approval || 0) + effects[2]));
        game.politics.authoritarianism = Math.max(0, Math.min(100, (game.politics.authoritarianism || 0) + effects[3]));
        game.politics.parliamentSupport = Math.max(0, Math.min(100, (game.politics.parliamentSupport || 0) + effects[4]));
    } else if (article === 'judiciaryIndependence') {
        const effects = {
            'Royal Courts': [2, -5, 3, 7, 4],
            'Medium Independent Bench': [0, 2, 1, 0, 0],
            'Independent Supreme Bench': [-1, 8, 0, -8, -4]
        }[value] || [0, 0, 0, 0, 0];
        game.realm.stability = Math.max(0, Math.min(100, (game.realm.stability || 0) + effects[0]));
        game.realm.legitimacy = Math.max(0, Math.min(100, (game.realm.legitimacy || 0) + effects[1]));
        game.realm.approval = Math.max(0, Math.min(100, (game.realm.approval || 0) + effects[2]));
        game.politics.authoritarianism = Math.max(0, Math.min(100, (game.politics.authoritarianism || 0) + effects[3]));
        game.politics.opposition = Math.max(0, Math.min(100, (game.politics.opposition || 0) + effects[4]));
        game.constitution.judicialOversight = value === 'Independent Supreme Bench';
    }
    log(`AMENDED CONSTITUTION: ${article} updated to "${value}".`);
    updateUI();
}

function toggleEmergencyPowers() {
    game.constitution.emergencyActive = !game.constitution.emergencyActive;
    if (game.constitution.emergencyActive) {
        game.realm.stability += 15;
        game.realm.approval -= 10;
        game.politics.authoritarianism = Math.min(100, (game.politics.authoritarianism || 0) + 12);
        game.politics.opposition = Math.min(100, (game.politics.opposition || 0) + 8);
        game.constitution.emergencyMonths = 0;
        log("DECLARED NATIONAL EMERGENCY EXECUTIVE DECREE.");
    } else {
        game.realm.approval += 10;
        game.realm.stability = Math.max(0, game.realm.stability - 5);
        game.politics.authoritarianism = Math.max(0, (game.politics.authoritarianism || 0) - 8);
        game.constitution.emergencyMonths = 0;
        log("REVOKED EMERGENCY POWERS. Standard constitutional order restored.");
    }
    if (typeof saveGame === 'function') saveGame();
    updateUI();
}

function hostLifestyleEvent(type) {
    if (game.theme?.id === "palestine-1936") {
        if (type === 'gala') {
            game.dynasty.influence = Math.min(100, (game.dynasty.influence || 0) + 2);
            game.revolution.popularSupport = Math.min(100, (game.revolution.popularSupport || 0) + 1);
            log("Political leaders meet to coordinate the committee's response.");
        } else if (type === 'retreat') {
            game.realm.stress = Math.max(0, game.realm.stress - 10);
            log("The leadership consults local communities and civic organizers.");
        } else if (type === 'inspection') {
            game.revolution.organization = Math.min(100, (game.revolution.organization || 0) + 2);
            log("Community organizers strengthen local relief and communications networks.");
        }
        updateUI();
        return;
    }

    if (type === 'gala') {
        if (game.realm.treasury >= 0.1) {
            game.realm.treasury -= 0.1;
            game.realm.prestige += 15;
            game.realm.stress = Math.max(0, game.realm.stress - 10);
            log("Hosted Royal Gala at Citadel Palace.");
        }
    } else if (type === 'retreat') {
        if (game.realm.treasury >= 0.05) {
            game.realm.treasury -= 0.05;
            game.realm.stress = Math.max(0, game.realm.stress - 20);
            log("Retreated to Country Estate for private rest.");
        }
    } else if (type === 'inspection') {
        if (game.realm.treasury >= 0.05) {
            game.realm.treasury -= 0.05;
            game.military.readiness += 5;
            log("Conducted sovereign military parade & inspection.");
        }
    }
    updateUI();
}

function negotiateTreaty(powerId) {
    const p = game.diplomacy.powers.find(x => x.id === powerId);
    if (!p) return;
    if (game.theme?.id === "palestine-1936") {
        const cost = typeof applyDifficultyCost === 'function' ? applyDifficultyCost(0.1) : 0.1;
        if (game.realm.treasury < cost) {
            log(`The committee cannot fund a political delegation to ${p.name}.`);
            return;
        }
        game.realm.treasury -= cost;
        p.relations = Math.min(100, p.relations + 8);
        game.dynasty.influence = Math.min(100, (game.dynasty.influence || 0) + 1);
        log(`A political delegation seeks support and recognition from ${p.name}.`);
        updateUI();
        return;
    }
    if (game.realm.treasury >= 0.1) {
        game.realm.treasury -= 0.1;
        p.relations = Math.min(100, p.relations + 15);
        p.borderTension = Math.max(0, p.borderTension - 5);
        log(`Dispatched diplomatic mission to ${p.name}. Bilateral relations improved.`);
        updateUI();
    }
}

function signEconomicAgreement(powerId) {
    const p = game.diplomacy.powers.find(x => x.id === powerId);
    if (!p) return;
    if (game.realm.treasury < 0.4) {
        log(`Insufficient treasury reserves to negotiate an economic agreement with ${p.name}.`);
        return;
    }

    game.realm.treasury -= 0.4;
    p.economicAgreement = true;
    p.trade = +(p.trade + 1.5).toFixed(1);
    p.relations = Math.min(100, p.relations + 12);
    p.borderTension = Math.max(0, p.borderTension - 8);
    log(`Economic framework signed with ${p.name}. Trade and investment flows expand.`);
    updateUI();
}

function imposeBoycott(powerId) {
    const p = game.diplomacy.powers.find(x => x.id === powerId);
    if (!p) return;

    p.boycotted = !p.boycotted;
    if (p.boycotted) {
        p.relations = Math.max(-100, p.relations - 18);
        p.trade = Math.max(0, +(p.trade - 1.2).toFixed(1));
        p.embargo = true;
        log(`Economic boycott imposed against ${p.name}. Trade channels have been restricted.`);
    } else {
        p.relations = Math.min(100, p.relations + 8);
        p.embargo = false;
        log(`Boycott on ${p.name} has been lifted. Commercial channels reopen.`);
    }
    updateUI();
}

function imposeSanctions(powerId) {
    const p = game.diplomacy.powers.find(x => x.id === powerId);
    if (!p) return;

    p.embargo = !p.embargo;
    p.sanctions = p.embargo ? 3 : 0;
    p.relations = p.embargo ? Math.max(-100, p.relations - 12) : Math.min(100, p.relations + 10);
    p.borderTension = Math.min(100, p.borderTension + (p.embargo ? 10 : -6));
    log(p.embargo ? `Sanctions and trade restrictions imposed on ${p.name}.` : `Sanctions on ${p.name} have been withdrawn.`);
    updateUI();
}

function declareWarOnPower(powerId) {
    const p = game.diplomacy.powers.find(x => x.id === powerId);
    if (!p) return;

    if (!p.war) resetWarCampaign(p);
    p.war = true;
    p.boycotted = true;
    p.embargo = true;
    p.sanctions = 5;
    p.relations = Math.max(-100, p.relations - 25);
    p.borderTension = Math.min(100, p.borderTension + 20);
    game.realm.treasury = Math.max(0, +(game.realm.treasury - 1.5).toFixed(2));
    game.realm.stability = Math.max(0, game.realm.stability - 10);
    game.military.readiness = Math.max(0, game.military.readiness - 8);
    const initialMobilization = Math.min(25000, game.military.reserves || 0);
    if (initialMobilization > 0) {
        game.military.reserves = Math.max(0, (game.military.reserves || 0) - initialMobilization);
        game.military.mobilized = (game.military.mobilized || 0) + initialMobilization;
        game.military.manpower = (game.military.manpower || 0) + initialMobilization;
    }
    log(`Declared a state of war against ${p.name}. Military mobilization and economic strangulation are now underway.`);
    updateUI();
}

function setSuccessionLaw(law) {
    if (!game.succession?.laws?.includes(law)) return false;
    game.succession.law = law;
    game.updateSuccessionRegistry();
    log(`Succession law changed to ${law}.`);
    updateUI();
    return true;
}

function designateDynasticHeir(characterId) {
    const ruler = game.characters.find(character => character.id === (game.dynasty?.headId || game.realm?.rulerId));
    const candidate = game.characters.find(character => character.id === characterId);
    if (!ruler || !candidate || candidate.id === ruler.id || candidate.houseId !== ruler.houseId ||
        candidate.type !== "family" || game.isCharacterDeceased(candidate) ||
        (game.succession.law === "Male Only" && candidate.gender !== "Male")) {
        log('Only a living member of the ruling house can be designated as dynastic heir.');
        return false;
    }
    game.succession.designatedHeirId = candidate.id;
    game.dynasty.heirId = candidate.id;
    game.realm.heirId = candidate.id;
    game.updateSuccessionRegistry();
    game.dynasty.heirId = candidate.id;
    game.realm.heirId = candidate.id;
    log(`${candidate.name} has been designated as the dynastic heir.`);
    updateUI();
    if (typeof openCharModal === 'function') openCharModal(candidate.id);
    return true;
}

function patronizeClergy(characterId) {
    const ruler = game.characters.find(character => character.id === characterId);
    if (!ruler || ruler.id !== game.realm?.rulerId || ruler.piety < 25) return false;

    ruler.piety -= 25;
    game.realm.legitimacy = Math.min(100, game.realm.legitimacy + 4);
    log('The clergy praises the Crown for its patronage. Legitimacy rises by 4.');
    closeModal();
    updateUI();
    return true;
}

function getEligibleMarriageCandidates(characterId) {
    const character = game.characters.find(candidate => candidate.id === Number(characterId));
    if (!character) return [];
    const ancestorIds = subject => {
        const found = new Set();
        let currentIds = [subject.parentId, subject.motherId, subject.fatherId, ...(subject.parents || [])].filter(Boolean);
        for (let generation = 0; generation < 3 && currentIds.length; generation++) {
            const nextIds = [];
            currentIds.forEach(id => {
                if (found.has(id)) return;
                found.add(id);
                const parent = game.characters.find(candidate => candidate.id === id);
                if (parent) nextIds.push(parent.parentId, parent.motherId, parent.fatherId, ...(parent.parents || []));
            });
            currentIds = nextIds.filter(Boolean);
        }
        return found;
    };
    const characterAncestors = ancestorIds(character);
    return game.characters.filter(candidate =>
        candidate.id !== character.id &&
        candidate.gender !== character.gender &&
        candidate.age >= 12 &&
        candidate.status === "Active" &&
        !candidate.married &&
        !candidate.betrothed &&
        !game.isCharacterDeceased(candidate) &&
        ![...ancestorIds(candidate)].some(id => characterAncestors.has(id))
    );
}

function divorceCharacter(characterId) {
    const character = game.characters.find(candidate => candidate.id === Number(characterId));
    const rulerId = game.dynasty?.headId || game.realm?.rulerId;
    if (!character || character.id !== rulerId || !character.married) return false;
    const spouse = game.getSpouse(character);
    if (!spouse) {
        character.married = false;
        character.spouseId = null;
        character.marriageType = null;
        log("Marriage record cleared; no living spouse was found.");
        updateUI();
        return true;
    }
    if (Number(character.piety) >= 10) {
        character.piety -= 10;
    } else if (game.realm.treasury >= 0.5) {
        game.realm.treasury -= 0.5;
    } else {
        log("Divorce requires 10 Piety or $0.5B in treasury funds.");
        return false;
    }

    character.married = false;
    character.spouseId = null;
    character.marriageType = null;
    spouse.married = false;
    spouse.spouseId = null;
    spouse.marriageType = null;
    game.setRelation(character.id, spouse.id, 0, "Former Spouses", false);
    log(`${character.name} and ${spouse.name} have formally divorced. Their children retain their house and succession status.`);
    updateUI();
    return true;
}

function createCharacterMarriageProposal() {
    const proposerId = Number(document.getElementById('marriage-proposer')?.value);
    const candidateId = Number(document.getElementById('marriage-candidate')?.value);
    const marriageType = document.getElementById('marriage-type')?.value || "patrilineal";
    const proposer = game.characters.find(character => character.id === proposerId);
    const candidate = game.characters.find(character => character.id === candidateId);
    if (!proposer || proposer.type !== "family" || proposer.age < 12 ||
        proposer.status !== "Active" || proposer.married || proposer.betrothed || game.isCharacterDeceased(proposer) ||
        !["patrilineal", "matrilineal"].includes(marriageType) ||
        !getEligibleMarriageCandidates(proposerId).some(match => match.id === candidateId)) {
        log("Marriage proposal requires two eligible, unmarried characters aged 12 or older.");
        updateUI();
        return false;
    }
    if (game.marriageProposals.some(proposal =>
        [proposal.vanceCharId, proposal.candidateId].includes(proposerId) &&
        [proposal.vanceCharId, proposal.candidateId].includes(candidateId)
    )) {
        log("A proposal for this match is already awaiting a decision.");
        return false;
    }

    const isBetrothal = proposer.age < 16 || candidate.age < 16;
    game.marriageProposals.push({
        id: Date.now(),
        proposerId: proposer.id,
        proposerName: proposer.name,
        vanceCharId: proposer.id,
        vanceCharName: proposer.name,
        candidateId: candidate.id,
        candidateName: candidate.name,
        houseId: candidate.houseId,
        houseName: game.houses.find(house => house.id === candidate.houseId)?.name || candidate.houseId,
        marriageType,
        isBetrothal,
        politicalValue: Math.max(0, Math.round((candidate.titleTier || 0) * 10 + (candidate.opinion || 50) / 5)),
        wealthGain: 0,
        loyaltyGain: 5,
        isPlayerArranged: true
    });
    log(`Marriage proposal sent: ${proposer.name} and ${candidate.name} (${marriageType}).`);
    updateUI();
    return true;
}

function completeBetrothal(proposal) {
    const first = game.characters.find(character => character.id === proposal.firstCharacterId);
    const second = game.characters.find(character => character.id === proposal.secondCharacterId);
    if (!first || !second || game.isCharacterDeceased(first) || game.isCharacterDeceased(second) ||
        first.married || second.married || first.age < 16 || second.age < 16) return false;
    game.setSpouse(first, second, proposal.marriageType);
    first.betrothed = false;
    first.betrothedTo = null;
    second.betrothed = false;
    second.betrothedTo = null;
    game.setRelation(first.id, second.id, 80, "Marriage Alliance", true);
    const firstPrestige = Number(first.personalPrestige) || 0;
    const secondPrestige = Number(second.personalPrestige) || 0;
    first.personalPrestige = firstPrestige + secondPrestige * 0.02;
    second.personalPrestige = secondPrestige + firstPrestige * 0.02;
    log(`BETROTHAL FULFILLED: ${first.name} and ${second.name} married upon reaching adulthood.`);
    return true;
}

function processCharacterBetrothals() {
    game.betrothedCouples ||= [];
    game.betrothedCouples = game.betrothedCouples.filter(proposal => {
        const first = game.characters.find(character => character.id === proposal.firstCharacterId);
        const second = game.characters.find(character => character.id === proposal.secondCharacterId);
        if (!first || !second || game.isCharacterDeceased(first) || game.isCharacterDeceased(second) ||
            (first.married && first.spouseId !== second.id) || (second.married && second.spouseId !== first.id)) {
            if (first) { first.betrothed = false; first.betrothedTo = null; }
            if (second) { second.betrothed = false; second.betrothedTo = null; }
            return false;
        }
        if (first.age >= 16 && second.age >= 16) return !completeBetrothal(proposal);
        return true;
    });
}

function mobilizeReserves(amount = 50000) {
    const m = game.military;
    if (!m) return;
    const available = Math.min(Math.max(0, amount), m.reserves || 0);
    if (available <= 0) return log('No military reserves are available for mobilization.');
    const cost = +(available / 50000 * 0.4).toFixed(2);
    if (game.realm.treasury < cost) return log(`Mobilization requires at least $${cost.toFixed(2)}B in the treasury.`);
    m.reserves -= available;
    m.mobilized += available;
    m.manpower += available;
    m.readiness = Math.min(150, (m.readiness || 0) + 4);
    game.realm.treasury = +(game.realm.treasury - cost).toFixed(2);
    game.updateNationalPopulationMetrics?.();
    log(`Mobilized ${available.toLocaleString()} reserve personnel for active service (-$${cost.toFixed(2)}B).`);
    updateUI();
}

function mobilizeAdultWorkforce(amount = 50000) {
    const m = game.military;
    if (!m) return;
    const demographics = game.updateNationalPopulationMetrics?.() || game.demographics || {};
    const limit = Math.max(0, 250000 - (m.adultCivilianMobilized || 0));
    const availableWorkers = Math.floor((demographics.civilianWorkforce || 0) * 1000000);
    const recruits = Math.min(Math.max(0, Math.floor(amount)), limit, availableWorkers);
    if (recruits <= 0) return log('No additional adult civilian personnel are eligible for mobilization.');
    const cost = +(recruits / 50000 * 0.5).toFixed(2);
    if (game.realm.treasury < cost) return log(`Adult mobilization requires at least $${cost.toFixed(2)}B in the treasury.`);

    game.realm.treasury = +(game.realm.treasury - cost).toFixed(2);
    m.adultCivilianMobilized = (m.adultCivilianMobilized || 0) + recruits;
    m.mobilized = (m.mobilized || 0) + recruits;
    m.manpower = (m.manpower || 0) + recruits;
    game.realm.approval = Math.max(0, (game.realm.approval || 0) - 2);
    game.updateNationalPopulationMetrics?.();
    log(`Mobilized ${recruits.toLocaleString()} adult civilians (18+) for military service. Civilian workforce reduced; approval -2.`);
    updateUI();
}

function mobilizeWomenService(amount = 25000) {
    const m = game.military;
    if (!m) return;
    const demographics = game.updateNationalPopulationMetrics?.() || game.demographics || {};
    const eligibleAdults = Math.floor((demographics.workingAgePopulation || 0) * 1000000 * 0.5);
    const cap = Math.max(0, Math.min(150000, eligibleAdults) - (m.womenMobilized || 0));
    const availableWorkers = Math.floor((demographics.civilianWorkforce || 0) * 1000000);
    const recruits = Math.min(Math.max(0, Math.floor(amount)), cap, availableWorkers);
    if (recruits <= 0) return log('No additional adult women are eligible for this mobilization tier.');
    const cost = +(recruits / 25000 * 0.35).toFixed(2);
    if (game.realm.treasury < cost) return log(`Women's auxiliary service expansion requires at least $${cost.toFixed(2)}B in the treasury.`);

    game.realm.treasury = +(game.realm.treasury - cost).toFixed(2);
    m.womenMobilized = (m.womenMobilized || 0) + recruits;
    m.mobilized = (m.mobilized || 0) + recruits;
    m.manpower = (m.manpower || 0) + recruits;
    m.readiness = Math.max(0, (m.readiness || 0) - 2);
    game.realm.approval = Math.max(0, (game.realm.approval || 0) - 1);
    game.updateNationalPopulationMetrics?.();
    log(`Mobilized ${recruits.toLocaleString()} adult women (18+) in the emergency service corps. Training temporarily reduces readiness by 2.`);
    updateUI();
}

function expandRecruitment() {
    const m = game.military;
    if (!m) return;
    if (game.realm.treasury < 0.25) return log('Recruitment expansion requires $0.25B.');
    game.realm.treasury = +(game.realm.treasury - 0.25).toFixed(2);
    m.recruitmentRate = Math.min(12000, (m.recruitmentRate || 3000) + 1000);
    m.readiness = Math.max(0, (m.readiness || 0) - 2);
    log(`Recruitment expanded. Monthly intake increased to ${m.recruitmentRate.toLocaleString()} personnel.`);
    updateUI();
}

function fundFieldHospitals() {
    const m = game.military;
    if (!m) return;
    if (game.realm.treasury < 0.35) return log('Field hospitals require $0.35B.');
    game.realm.treasury = +(game.realm.treasury - 0.35).toFixed(2);
    m.medicalCapacity = Math.min(100, (m.medicalCapacity || 0) + 15);
    log(`Emergency field hospitals funded. Medical capacity increased to ${m.medicalCapacity}%.`);
    updateUI();
}

function launchMilitaryOperation(operationId, powerId, recurring = false) {
    const m = game.military;
    const p = game.diplomacy?.powers?.find(x => String(x.id) === String(powerId));
    if (!m || !p) return false;
    if (!p.war) {
        log(`A military operation cannot be launched against ${p.name} while no state of war exists.`);
        return false;
    }

    const operations = {
        raid: { name: 'Border Raid', cost: 0.25, duration: 2, intensity: 0.7, manpowerCost: 5000 },
        offensive: { name: 'Limited Offensive', cost: 1.2, duration: 4, intensity: 1.8, manpowerCost: 18000 },
        sabotage: { name: 'Strategic Sabotage', cost: 0.7, duration: 3, intensity: 1.1, manpowerCost: 2500 },
        cityStrike: { name: 'Enemy City Strike', cost: 1.5, duration: 2, intensity: 1.25, manpowerCost: 2500 }
    };
    const template = operations[operationId];
    if (!template) return false;
    if (m.activeOperations.some(op => String(op.targetId) === String(powerId))) {
        log(`Another operation is already targeting ${p.name}.`);
        return false;
    }
    if (game.realm.treasury < template.cost) {
        log(`This operation requires $${template.cost.toFixed(2)}B.`);
        return false;
    }
    const availableManpower = game.getDeployableMilitaryManpower();
    const manpowerCost = operationId === 'cityStrike'
        ? Math.max(1, Math.min(template.manpowerCost, Math.round(availableManpower * 0.01)))
        : template.manpowerCost;
    if (availableManpower < manpowerCost) {
        log('Insufficient able-bodied manpower for this operation; wounded personnel cannot be deployed.');
        return false;
    }

    game.realm.treasury = +(game.realm.treasury - template.cost).toFixed(2);
    if (operationId === 'cityStrike' && recurring) {
        m.recurringCityStrikes ||= {};
        m.recurringCityStrikes[String(powerId)] = true;
        if (m.recurringCityStrikeWaiting) delete m.recurringCityStrikeWaiting[String(powerId)];
    }
    m.activeOperations.push({
        id: `${operationId}-${Date.now()}`,
        operationId,
        name: template.name,
        targetId: powerId,
        targetName: p.name,
        duration: template.duration,
        monthsRemaining: template.duration,
        progress: 0,
        intensity: template.intensity,
        manpowerCost,
        recurring
    });
    m.warExhaustion = Math.min(100, (m.warExhaustion || 0) + 2);
    log(`${template.name} launched against ${p.name}${recurring ? ' with automatic repeat enabled' : ''}. Deployment will take ${template.duration} months.`);
    updateUI();
    return true;
}

function toggleRecurringCityStrikes(powerId) {
    const m = game.military;
    const p = game.diplomacy?.powers?.find(power => String(power.id) === String(powerId));
    if (!m || !p) return false;
    m.recurringCityStrikes ||= {};
    m.recurringCityStrikeWaiting ||= {};
    const key = String(powerId);
    if (m.recurringCityStrikes[key]) {
        m.recurringCityStrikes[key] = false;
        delete m.recurringCityStrikeWaiting[key];
        log(`Automatic city strikes against ${p.name} are disabled. Any strike already underway will finish.`);
        updateUI();
        return true;
    }

    m.recurringCityStrikes[key] = true;
    const activeOperation = m.activeOperations?.find(operation => String(operation.targetId) === key);
    if (activeOperation) {
        if (activeOperation.operationId === 'cityStrike') {
            activeOperation.recurring = true;
            delete m.recurringCityStrikeWaiting[key];
            log(`Automatic city strikes against ${p.name} enabled. The strike already underway will repeat when it completes.`);
        } else {
            m.recurringCityStrikeWaiting[key] = 'operation';
            log(`Automatic city strikes against ${p.name} queued until the current operation finishes.`);
        }
        updateUI();
        return true;
    }

    if (p.warCampaign?.outcomePending) {
        m.recurringCityStrikeWaiting[key] = 'war-decision';
        log(`Automatic city strikes against ${p.name} are queued until the current war decision is resolved.`);
        updateUI();
        return true;
    }

    if (launchMilitaryOperation('cityStrike', key, true)) return true;
    const availableManpower = game.getDeployableMilitaryManpower();
    m.recurringCityStrikeWaiting[key] = game.realm.treasury < 1.5
        ? 'funds'
        : availableManpower < 1
            ? 'manpower'
            : 'operation';
    log(`Automatic city strikes against ${p.name} are queued and will begin when resources are available.`);
    updateUI();
    return true;
}

function offerCeasefire(powerId) {
    const p = game.diplomacy.powers.find(x => x.id === powerId);
    if (!p) return;

    p.war = false;
    if (game.military?.recurringCityStrikes) game.military.recurringCityStrikes[String(powerId)] = false;
    p.embargo = false;
    p.boycotted = false;
    p.sanctions = 0;
    p.relations = Math.min(100, p.relations + 10);
    p.borderTension = Math.max(0, p.borderTension - 15);
    const mobilized = Math.floor(game.military.mobilized || 0);
    const demobilized = Math.floor(mobilized * 0.6);
    if (demobilized > 0) {
        const demobilizedRatio = mobilized > 0 ? demobilized / mobilized : 0;
        game.military.mobilized = Math.max(0, mobilized - demobilized);
        game.military.reserves = (game.military.reserves || 0) + demobilized;
        game.military.manpower = Math.max(0, (game.military.manpower || 0) - demobilized);
        game.military.adultCivilianMobilized = Math.max(0, (game.military.adultCivilianMobilized || 0) * (1 - demobilizedRatio));
        game.military.womenMobilized = Math.max(0, (game.military.womenMobilized || 0) * (1 - demobilizedRatio));
    }
    game.military.activeOperations = (game.military.activeOperations || []).filter(op => String(op.targetId) !== String(powerId));
    log(`Ceasefire agreed with ${p.name}. The front is cooling down; ${demobilized.toLocaleString()} reserve personnel are standing down.`);
    updateUI();
}

function startProject(id, provinceId) {
    if (game.theme?.id === 'palestine-1936' && typeof startCommunityWorksProject === 'function') {
        return startCommunityWorksProject(id, provinceId);
    }
    const p = game.projects.find(x => x.id === id);
    if (!p) return;
    if (game.realm.treasury >= p.cost) {
        game.realm.treasury -= p.cost;
        p.active = true;
        log(`Authorized state mega-project: ${p.name}.`);
        game.monthActions.push({
            headline: `SOVEREIGN DECREE: ${p.name.toUpperCase()} AUTHORIZED`,
            lead: `Treasury reserves released $${p.cost}B to construct ${p.name}.`
        });
        updateUI();
    } else {
        log(`Insufficient funds to initiate ${p.name}.`);
    }
}

function startBlackProject(id) {
    const bp = game.blackProjects.find(x => x.id === id);
    if (!bp) return;
    if (game.realm.treasury >= bp.cost) {
        game.realm.treasury -= bp.cost;
        bp.active = true;
        log(`CLASSIFIED DECREE: Authorized ${bp.name}.`);
        updateUI();
    } else {
        log(`Insufficient treasury reserves for classified R&D project ${bp.name}.`);
    }
}

function investigateRumor(rumorId) {
    const rIndex = game.intelligenceSystem.rumors.findIndex(r => r.id === rumorId);
    if (rIndex === -1) return;
    const rumor = game.intelligenceSystem.rumors[rIndex];
    if (rumor.status === "Resolved") {
        log("This intelligence rumor is closed and can no longer be investigated.");
        return;
    }

    if (game.realm.treasury < 0.2) {
        log("Insufficient intelligence budget to conduct rumor investigation.");
        return;
    }

    game.realm.treasury -= 0.2;
    const resolution = typeof resolveRumorInvestigation === 'function'
        ? resolveRumorInvestigation(rumor)
        : null;

    if (resolution) {
        log(`RUMOR INVESTIGATION CONCLUDED: ${resolution.outcome} - ${resolution.message}`);
    } else {
        rumor.confidence = Math.min(100, rumor.confidence + 20);
        rumor.verified = true;

        const sourceChar = game.characters.find(c => c.id === rumor.sourceId);
        if (sourceChar && sourceChar.secret) {
            game.intelligenceSystem.discoveredSecrets.add(sourceChar.id);
            log(`RUMOR INVESTIGATION CONCLUDED: Verified rumor! Dossier unlocked for ${sourceChar.name}: "${sourceChar.secret}"`);
        } else {
            log(`RUMOR INVESTIGATION CONCLUDED: Rumor verified with ${rumor.confidence}% confidence rating.`);
        }
    }

    updateUI();
}

function closeIntelligenceCase(caseId, reason = "Closed by sovereign decision") {
    const cases = game.intelligenceSystem?.cases;
    if (!Array.isArray(cases)) return;
    const caseRecord = cases.find(c => c.id === caseId);
    if (!caseRecord || caseRecord.status === "Closed") return;

    caseRecord.status = "Closed";
    caseRecord.closedAt = game.date.toISOString();
    caseRecord.closureReason = reason;
    log(`INTELLIGENCE CASE CLOSED: ${caseRecord.title}. Reason: ${reason}.`);
    game.monthActions ||= [];
    game.monthActions.push({
        headline: "INTELLIGENCE CASE CLOSED",
        lead: `${caseRecord.title} has been closed by sovereign decision. The case record remains archived for future review.`
    });
    updateUI();
}

function closeRumor(rumorId, reason = "Closed without conclusive finding") {
    const rumors = game.intelligenceSystem?.rumors;
    if (!Array.isArray(rumors)) return;
    const rumor = rumors.find(r => r.id === rumorId);
    if (!rumor || rumor.status === "Resolved") return;

    rumor.status = "Resolved";
    rumor.resolution = "Closed by sovereign decision";
    rumor.resolvedAt = game.date.toISOString();
    rumor.resolutionNote = reason;
    rumor.investigated = true;
    log(`RUMOR CLOSED: ${rumor.text}. Reason: ${reason}.`);
    game.monthActions ||= [];
    game.monthActions.push({
        headline: "RUMOR CLOSED BY THE CROWN",
        lead: `The allegation concerning ${rumor.text} was closed without a conclusive finding. The dossier remains archived.`
    });
    updateUI();
}

function mollifyFaction(id) {
    const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
    const f = game.factions.find(x => x.id === numericId);
    if (!f) return;

    const cooldown = game.factionCooldowns?.[f.id]?.concession;
    if (cooldown && (game.totalMonthsPassed - cooldown) < game.config.concessionCooldownMonths) {
        log(`Fiscal concession to ${f.name} is on cooldown.`);
        return;
    }

    if (game.realm.treasury >= 0.3) {
        game.realm.treasury -= 0.3;
        f.loyalty = Math.min(100, f.loyalty + 15);
        if (!game.factionCooldowns[f.id]) game.factionCooldowns[f.id] = {};
        game.factionCooldowns[f.id].concession = game.totalMonthsPassed;
        log(game.theme?.id === "palestine-1936"
            ? `Committee funds support local priorities raised by ${f.name}.`
            : `Granted fiscal concessions to ${f.name}.`);
        updateUI();
    } else {
        log(`Insufficient funds for concessions to ${f.name}.`);
    }
}

function toggleSurveillance(factionId) {
    const numericId = typeof factionId === 'string' ? parseInt(factionId, 10) : factionId;
    const faction = game.factions.find(x => x.id === numericId);
    if (!faction) return;

    const setupCost = game.config?.surveillanceSetupCost ?? 0.5;

    if (!faction.underSurveillance) {
        if (game.realm.treasury < setupCost) {
            log("Insufficient funds to initiate surveillance.");
            return;
        }
        game.realm.treasury -= setupCost;
        faction.underSurveillance = true;
        log(`Initiated active intelligence surveillance on ${faction.name}.`);
    } else {
        faction.underSurveillance = false;
        log(`Terminated surveillance operations on ${faction.name}.`);
    }

    updateUI();
}

// Character Modal & Court Actions
function getCharacterModelPalette(character) {
    const palettes = [
        { coat: '#3b82f6', hair: '#1f2937', skin: '#f2c9a0', accent: '#fbbf24' },
        { coat: '#10b981', hair: '#5b3a29', skin: '#d9a06c', accent: '#f8fafc' },
        { coat: '#ef4444', hair: '#0f172a', skin: '#e7b383', accent: '#f59e0b' },
        { coat: '#8b5cf6', hair: '#0b1120', skin: '#d4a373', accent: '#38bdf8' },
        { coat: '#f97316', hair: '#1e293b', skin: '#f1c27d', accent: '#f8fafc' },
        { coat: '#14b8a6', hair: '#1f2937', skin: '#db9c6b', accent: '#fbbf24' }
    ];

    const dnaSeed = hashString(character.dna || `${character.id || ''}-${character.name || ''}`);
    const index = dnaSeed % palettes.length;
    return palettes[index];
}

function hashString(value) {
    let hash = 0;
    const text = String(value || '');
    for (let i = 0; i < text.length; i++) {
        hash = ((hash << 5) - hash + text.charCodeAt(i)) >>> 0;
    }
    return hash;
}

function getCharacterRoleClass(character) {
    const roleText = (character.role || '').toLowerCase();
    if (roleText.includes('soldier') || roleText.includes('general') || roleText.includes('military')) return 'role-soldier';
    if (roleText.includes('minister') || roleText.includes('chief') || roleText.includes('foreign') || roleText.includes('intel')) return 'role-official';
    if (roleText.includes('duke') || roleText.includes('prince') || roleText.includes('queen') || roleText.includes('royal') || roleText.includes('consort')) return 'role-noble';
    if (roleText.includes('peasant') || roleText.includes('citizen') || roleText.includes('worker')) return 'role-citizen';
    return 'role-generic';
}

function getCharacterAgeClass(character) {
    const age = Number(character.age || 0);
    if (age >= 60) return 'age-elder';
    if (age <= 25) return 'age-young';
    return 'age-adult';
}

function getCharacterPortraitVariant(character) {
    const gender = (typeof game.normalizeCharacterGender === 'function'
        ? game.normalizeCharacterGender(character)
        : (character.gender || 'Unknown')).toLowerCase();
    const isFemale = gender === 'female';
    const age = Number(character.age || 0);
    const roleClass = getCharacterRoleClass(character);
    const seed = hashString(`${character.dna || ''}-${character.id || character.name || 'unnamed'}-${character.houseId || character.role || ''}`);
    const noble = roleClass === 'role-noble' || roleClass === 'role-official';
    const hairSet = isFemale ? ['long', 'wave', 'braided', 'crown'] : ['short', 'sideburns', 'mop', 'imperial'];
    const beardSet = ['none', 'classic', 'pointed', 'full', 'short'];
    const faceSet = ['oval', 'round', 'narrow', 'strong'];
    const hairStyle = hairSet[seed % hairSet.length];
    const beardStyle = !isFemale && age >= 28 && (seed % 3 !== 0) ? beardSet[(seed + age) % beardSet.length] : 'none';
    const faceShape = faceSet[seed % faceSet.length];
    const hairTone = age >= 55 ? '#d9d7d2' : (isFemale ? '#3b2a22' : '#171f2d');
    const nobleStyle = noble && (seed % 2 === 0) ? 'royal' : 'court';

    return {
        hairStyle,
        beardStyle,
        faceShape,
        hairTone,
        nobleStyle,
        isFemale,
        age,
        coat: getCharacterModelPalette(character).coat,
        accent: getCharacterModelPalette(character).accent,
        skin: getCharacterModelPalette(character).skin,
        collarColor: roleClass === 'role-noble' ? '#f9d976' : (roleClass === 'role-official' ? '#dbeafe' : '#cbd5e1'),
        cloakFill: noble ? '#c5a05c' : '#17212f'
    };
}

function getHairMarkup(variant) {
    const hairTone = variant.hairTone;
    if (variant.isFemale) {
        const femaleStyles = {
            long: `
                <path d="M83 97 Q110 66 137 97 L133 133 Q121 147 110 147 Q99 147 87 133 Z" fill="${hairTone}" opacity="0.98"/>
                <path d="M88 114 Q110 106 132 114" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2" stroke-linecap="round"/>
            `,
            wave: `
                <path d="M82 96 Q104 60 122 72 Q137 80 138 100 L133 130 Q121 145 110 146 Q99 145 87 130 Z" fill="${hairTone}" opacity="0.98"/>
                <path d="M95 92 Q110 78 125 92" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2" stroke-linecap="round"/>
            `,
            braided: `
                <path d="M84 95 Q110 62 136 95 L130 130 Q118 147 110 147 Q102 147 90 130 Z" fill="${hairTone}" opacity="0.98"/>
                <path d="M97 95 L110 72 L123 95" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2.5" stroke-linecap="round"/>
                <path d="M92 128 Q110 108 128 128" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2" stroke-linecap="round"/>
            `,
            crown: `
                <path d="M84 96 Q99 68 110 67 Q121 68 136 96 L131 132 Q121 146 110 147 Q99 146 89 132 Z" fill="${hairTone}" opacity="0.98"/>
                <path d="M90 82 L99 68 L110 76 L121 68 L130 82" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2" stroke-linecap="round"/>
            `
        };
        return femaleStyles[variant.hairStyle] || femaleStyles.long;
    }

    const maleStyles = {
        short: `
            <path d="M81 94 Q110 69 139 94 L132 127 Q120 141 110 141 Q100 141 88 127 Z" fill="${hairTone}" opacity="0.96"/>
            <path d="M90 98 Q110 83 130 98" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2" stroke-linecap="round"/>
        `,
        sideburns: `
            <path d="M83 96 Q99 76 110 76 Q121 76 137 96 L132 128 Q119 139 110 139 Q101 139 88 128 Z" fill="${hairTone}" opacity="0.96"/>
            <path d="M88 88 L79 110 M132 88 L141 110" fill="none" stroke="${hairTone}" stroke-width="5" stroke-linecap="round"/>
        `,
        mop: `
            <path d="M80 94 Q106 58 110 58 Q114 58 140 94 L133 132 Q121 145 110 146 Q99 145 87 132 Z" fill="${hairTone}" opacity="0.98"/>
            <path d="M92 92 Q110 74 128 92" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2" stroke-linecap="round"/>
        `,
        imperial: `
            <path d="M83 96 Q110 54 137 96 L134 130 Q122 146 110 146 Q98 146 86 130 Z" fill="${hairTone}" opacity="0.98"/>
            <path d="M92 86 L100 70 L110 78 L120 70 L128 86" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2" stroke-linecap="round"/>
        `
    };
    return maleStyles[variant.hairStyle] || maleStyles.short;
}

function getBeardMarkup(variant) {
    if (variant.isFemale || variant.beardStyle === 'none') return '';

    const beardStyles = {
        classic: `
            <path d="M94 122 Q110 132 126 122 L126 144 Q117 151 110 152 Q103 151 94 144 Z" fill="${variant.hairTone}" opacity="0.96"/>
            <path d="M99 124 Q110 130 121 124" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.5" stroke-linecap="round"/>
        `,
        pointed: `
            <path d="M92 121 L106 136 L110 151 L114 136 L128 121 L121 148 L110 158 L99 148 Z" fill="${variant.hairTone}" opacity="0.96"/>
        `,
        full: `
            <path d="M90 120 Q110 142 130 120 L130 153 Q118 164 110 164 Q102 164 90 153 Z" fill="${variant.hairTone}" opacity="0.97"/>
            <path d="M100 130 Q110 137 120 130" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.8" stroke-linecap="round"/>
        `,
        short: `
            <path d="M93 122 Q110 130 127 122 Q127 137 110 142 Q93 137 93 122 Z" fill="${variant.hairTone}" opacity="0.96"/>
        `
    };

    return beardStyles[variant.beardStyle] || beardStyles.classic;
}

const palestinianMalePortraits = [
    '1930s Levantine Leader Portrait.png',
    'Levantine Gentleman in a Gilded Medallion.png',
    'Levantine Portrait with Palestinian Crest.png',
    'Palestinian Statesman Portrait in Jerusalem.png',
    'Regal Jerusalem Portrait with Palestinian Heraldry.png',
    'Stoic Levantine Portrait with Palestinian Crest.png'
];
const palestinianFemalePortraits = [
    'Levantine Heritage Portrait in Gold Frame-5.png',
    'Levantine Heritage Portrait with Golden Dome-2.png',
    'Levantine Noblewoman in a Gilded Frame-4.png',
    'Levantine Noblewoman in an Ornate Gilded Frame-1.png',
    'Levantine Noblewoman in Ornate Portrait Frame-3.png'
];
const israeliMalePortraits = [
    '1930s Jerusalem Statesman Portrait-6.png',
    'Historical Jerusalem Portrait Emblem-1.png',
    'Historical Statesman in Jerusalem-3.png',
    'Historical Zionist Strategist Portrait-4.png',
    'Vintage Gentleman of Jerusalem-5.png',
    'Zionist Portrait in a Gilded Frame-2.png'
];
const israeliFemalePortraits = [
    '1930s Jerusalem Strategy Portrait-2.png',
    'Vintage Jerusalem Portrait in a Heraldic Medallion-5.png',
    'Vintage Jerusalem Portrait in Heraldic Frame-1.png',
    'Vintage Jerusalem Portrait with Heraldic Shield-3.png',
    'Vintage Strategy Portrait_ Woman in Blue-4.png'
];
const britishMalePortraits = [
    '1930s London Statesman Portrait.png',
    'Aristocratic Portrait Over Westminster.png',
    'Gemini_Generated_Image_1j2dma1j2dma1j2d.jpg',
    'Gemini_Generated_Image_vu6yiuvu6yiuvu6y.jpg'
];
const britishFemalePortraits = [
    'Gemini_Generated_Image_vau5buvau5buvau5.jpg',
    'Gemini_Generated_Image_xf42eqxf42eqxf42.jpg',
    'Gemini_Generated_Image_ycl2z4ycl2z4ycl2.jpg'
];

function getCharacterPortrait(character) {
    const gender = typeof game?.normalizeCharacterGender === 'function'
        ? game.normalizeCharacterGender(character)
        : character?.gender;
    const isPalestinian = character?.culture === 'Palestinian Arab';
    const isJewishCharacter = character?.culture === 'Jewish Palestinian' || character?.religion === 'Jewish';
    const isJewishIsraeliPortrait = isJewishCharacter && (gender === 'Male' || gender === 'Female');
    const isBritishCharacter = character?.culture === 'British' && (gender === 'Male' || gender === 'Female');
    if (!isPalestinian && !isJewishIsraeliPortrait && !isBritishCharacter) return null;

    const portraits = isJewishIsraeliPortrait
        ? (gender === 'Female' ? israeliFemalePortraits : israeliMalePortraits)
        : isBritishCharacter ? (gender === 'Female' ? britishFemalePortraits : britishMalePortraits)
        : gender === 'Female' ? palestinianFemalePortraits : palestinianMalePortraits;
    if (!portraits.includes(character.portraitImage)) {
        character.portraitImage = portraits[Math.floor(Math.random() * portraits.length)];
    }
    const folder = isJewishIsraeliPortrait
        ? `Israeli%20${gender === 'Female' ? 'Females' : 'Males'}`
        : isBritishCharacter ? `British%20${gender === 'Female' ? 'Females' : 'Males'}`
        : `Palestinian%20${gender === 'Female' ? 'Female' : 'Male'}`;
    return `./portraits/${folder}/${encodeURIComponent(character.portraitImage)}`;
}

function renderCharacterModel(character) {
    const portraitImage = getCharacterPortrait(character);
    if (portraitImage) {
        return `<div class="character-portrait-photo"><img src="${portraitImage}" alt="Character portrait"></div>`;
    }

    const palette = getCharacterModelPalette(character);
    const variant = getCharacterPortraitVariant(character);
    const genderClass = variant.isFemale ? 'gender-female' : 'gender-male';
    const roleClass = getCharacterRoleClass(character);
    const ageClass = getCharacterAgeClass(character);
    const collarColor = variant.collarColor;
    const skinTone = palette.skin;
    const hairTone = variant.hairTone;

    const ageLines = variant.age >= 55 ? `
        <path d="M99 120 Q103 123 107 120" fill="none" stroke="rgba(80,50,30,0.52)" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M113 120 Q117 123 121 120" fill="none" stroke="rgba(80,50,30,0.52)" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M103 126 Q110 130 117 126" fill="none" stroke="rgba(80,50,30,0.38)" stroke-width="1.1" stroke-linecap="round"/>
    ` : '';

    const nobleCrown = roleClass === 'role-noble' ? `
        <path d="M88 70 L96 54 L110 63 L124 54 L132 70" fill="none" stroke="#f8d76d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="110" cy="52" r="4" fill="#f8d76d"/>
    ` : '';

    const royalCape = variant.nobleStyle === 'royal' ? `
        <path d="M58 170 L84 134 L110 128 L136 134 L162 170 L159 205 L110 220 L61 205 Z" fill="${variant.accent}" opacity="0.8"/>
        <path d="M75 172 L90 146 L110 142 L130 146 L145 172" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    ` : `
        <path d="M60 168 L84 136 L110 131 L136 136 L160 166 L152 204 L110 214 L68 204 Z" fill="${variant.cloakFill}" opacity="0.82"/>
    `;

    const headOuter = variant.isFemale
        ? 'M83 88 Q110 58 137 88 L136 145 Q121 160 110 160 Q99 160 84 145 Z'
        : 'M80 90 Q110 58 140 90 L136 146 Q120 160 110 160 Q100 160 84 146 Z';

    const foreheadPlane = `
        <path d="M90 86 Q110 68 130 86 L129 103 Q110 93 91 103 Z" fill="rgba(255,255,255,0.08)"/>
    `;

    const browRidge = `
        <path d="M92 92 Q100 84 108 92" fill="none" stroke="rgba(65,42,28,0.48)" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M112 92 Q120 84 128 92" fill="none" stroke="rgba(65,42,28,0.48)" stroke-width="3.2" stroke-linecap="round"/>
    `;

    const eyeSocket = `
        <path d="M96 101 Q101 97 106 101 Q101 105 96 101 Z" fill="rgba(110,72,52,0.32)"/>
        <path d="M114 101 Q119 97 124 101 Q119 105 114 101 Z" fill="rgba(110,72,52,0.32)"/>
        <ellipse cx="101" cy="101" rx="2.7" ry="2.2" fill="rgba(255,255,255,0.18)"/>
        <ellipse cx="119" cy="101" rx="2.7" ry="2.2" fill="rgba(255,255,255,0.18)"/>
    `;

    const noseBridge = `
        <path d="M110 94 Q106 101 110 112 Q114 101 110 94" fill="none" stroke="rgba(82,55,41,0.35)" stroke-width="2.3" stroke-linecap="round"/>
    `;

    const cheekPlane = `
        <path d="M91 109 Q99 118 101 126" fill="none" stroke="rgba(196,138,104,0.29)" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M129 109 Q121 118 119 126" fill="none" stroke="rgba(196,138,104,0.29)" stroke-width="3.4" stroke-linecap="round"/>
    `;

    const mouth = `
        <path d="M100 125 Q110 130 120 125" fill="none" stroke="rgba(140,78,67,0.62)" stroke-width="2.2" stroke-linecap="round"/>
    `;

    const jawline = `
        <path d="M95 112 Q88 121 90 136 Q95 149 110 149 Q125 149 130 136 Q132 121 125 112" fill="none" stroke="rgba(61,41,31,0.18)" stroke-width="3.2" stroke-linecap="round"/>
    `;

    const chinHighlight = `
        <path d="M104 132 Q110 139 116 132" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.6" stroke-linecap="round"/>
    `;

    const faceMain = `
        <path d="${headOuter}" fill="${skinTone}" opacity="0.98"/>
        <path d="M88 92 Q110 74 132 92 L130 143 Q117 154 110 154 Q103 154 90 143 Z" fill="url(#faceShade)" opacity="0.96"/>
        ${foreheadPlane}
        ${browRidge}
        ${eyeSocket}
        ${noseBridge}
        ${cheekPlane}
        ${jawline}
        ${chinHighlight}
    `;

    const femaleHair = {
        long: `
            <path d="M82 83 Q110 52 138 83 L138 146 Q121 163 110 163 Q99 163 82 146 Z" fill="${hairTone}" opacity="0.98"/>
            <path d="M85 114 Q110 98 135 114" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M88 126 Q110 116 132 126" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2" stroke-linecap="round"/>
        `,
        wave: `
            <path d="M82 85 Q104 58 124 71 Q139 81 139 93 L136 145 Q120 163 110 163 Q99 163 84 145 Z" fill="${hairTone}" opacity="0.98"/>
            <path d="M92 86 Q110 72 128 89" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2.4" stroke-linecap="round"/>
        `,
        braided: `
            <path d="M82 85 Q110 52 138 85 L134 145 Q120 163 110 163 Q100 163 86 145 Z" fill="${hairTone}" opacity="0.98"/>
            <path d="M98 88 L110 69 L122 88" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M92 126 Q110 109 128 126" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="2.2" stroke-linecap="round"/>
        `,
        crown: `
            <path d="M84 86 Q99 63 110 62 Q121 63 136 86 L133 145 Q119 163 110 163 Q101 163 87 145 Z" fill="${hairTone}" opacity="0.98"/>
            <path d="M90 78 L99 63 L110 72 L121 63 L130 78" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2.2" stroke-linecap="round"/>
        `
    };

    const maleHair = {
        short: `
            <path d="M82 86 Q110 68 138 86 L135 145 Q121 160 110 160 Q99 160 85 145 Z" fill="${hairTone}" opacity="0.97"/>
            <path d="M90 90 Q110 82 130 90" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2.4" stroke-linecap="round"/>
        `,
        sideburns: `
            <path d="M82 86 Q101 68 110 68 Q120 68 138 86 L134 145 Q120 160 110 160 Q100 160 86 145 Z" fill="${hairTone}" opacity="0.97"/>
            <path d="M88 90 L80 110 M132 90 L140 110" fill="none" stroke="${hairTone}" stroke-width="5" stroke-linecap="round"/>
        `,
        mop: `
            <path d="M80 84 Q106 52 110 52 Q114 52 140 84 L134 145 Q120 161 110 161 Q100 161 86 145 Z" fill="${hairTone}" opacity="0.98"/>
            <path d="M91 90 Q110 78 129 90" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2.4" stroke-linecap="round"/>
        `,
        imperial: `
            <path d="M83 86 Q110 48 137 86 L134 145 Q121 161 110 161 Q99 161 86 145 Z" fill="${hairTone}" opacity="0.98"/>
            <path d="M92 78 L100 63 L110 72 L120 63 L128 78" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2.2" stroke-linecap="round"/>
        `
    };

    const hairMarkup = variant.isFemale
        ? (femaleHair[variant.hairStyle] || femaleHair.long)
        : (maleHair[variant.hairStyle] || maleHair.short);

    const beardStyles = {
        classic: `<path d="M96 121 Q110 136 124 121 L125 148 Q116 156 110 156 Q104 156 95 148 Z" fill="${hairTone}" opacity="0.97"/>`,
        pointed: `<path d="M94 121 L108 137 L110 154 L112 137 L126 121 L120 150 L110 159 L100 150 Z" fill="${hairTone}" opacity="0.97"/>`,
        full: `<path d="M92 120 Q110 145 128 120 L130 156 Q118 166 110 166 Q102 166 90 156 Z" fill="${hairTone}" opacity="0.97"/>`,
        short: `<path d="M94 121 Q110 130 126 121 Q126 139 110 144 Q94 139 94 121 Z" fill="${hairTone}" opacity="0.96"/>`
    };

    const beardMarkup = (!variant.isFemale && variant.beardStyle !== 'none') ? (beardStyles[variant.beardStyle] || beardStyles.classic) : '';

    const clothMarkup = `
        <path d="M76 150 Q92 141 110 144 Q128 141 144 150 L137 200 Q110 212 83 200 Z" fill="${palette.coat}" opacity="0.9"/>
        <path d="M83 154 L98 164 L110 177 L122 164 L137 154" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M90 176 Q110 186 130 176" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M70 158 L52 182 L58 206 L84 210 L94 184 Z" fill="rgba(15,23,42,0.18)"/>
        <path d="M150 158 L168 182 L162 206 L136 210 L126 184 Z" fill="rgba(15,23,42,0.18)"/>
        <path d="M95 155 L110 163 L125 155" fill="none" stroke="${collarColor}" stroke-width="3" stroke-linecap="round"/>
        <path d="M72 154 L110 166 L148 154" fill="none" stroke="url(#cloakGloss)" stroke-width="6" stroke-linecap="round" opacity="0.42"/>
    `;

    const neckMarkup = `
        <path d="M103 146 L110 159 L117 146 L117 171 Q110 178 103 171 Z" fill="${skinTone}" opacity="0.96"/>
    `;

    const shoulders = `
        <path d="M72 160 L50 185 L60 206 L89 200 L96 168 Z" fill="rgba(15,23,42,0.15)"/>
        <path d="M148 160 L170 185 L160 206 L131 200 L124 168 Z" fill="rgba(15,23,42,0.15)"/>
    `;

    const shadowBelow = `
        <path d="M88 150 Q110 156 132 150" fill="none" stroke="rgba(70,45,32,0.18)" stroke-width="8" stroke-linecap="round"/>
    `;

    return `
        <div class="character-figure ${genderClass} ${roleClass} ${ageClass}" style="--coat-color:${palette.coat}; --hair-color:${variant.hairTone}; --skin-color:${palette.skin}; --accent-color:${palette.accent};">
            <canvas class="portrait-canvas" width="440" height="760" role="img" aria-label="${(character.name || 'Character').replace(/"/g, '&quot;')}" data-character-id="${character.id}"></canvas>
        </div>
    `;
}

function drawCharacterPortrait(canvas, character) {
    if (!canvas || !character) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const cssW = canvas.clientWidth || 220;
    const cssH = canvas.clientHeight || 380;
    const w = Math.max(220, Math.floor(cssW * dpr));
    const h = Math.max(380, Math.floor(cssH * dpr));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.scale(w / 220, h / 380);

    const variant = getCharacterPortraitVariant(character);
    const skin = variant.skin;
    const hair = variant.hairTone;
    const accent = variant.accent;
    const isFemale = variant.isFemale;

    ctx.fillStyle = '#120f0e';
    ctx.fillRect(0, 0, 220, 380);

    const bg = ctx.createRadialGradient(110, 100, 10, 110, 120, 160);
    bg.addColorStop(0, 'rgba(78, 70, 64, 0.92)');
    bg.addColorStop(0.45, 'rgba(31, 28, 27, 0.98)');
    bg.addColorStop(1, 'rgba(6, 6, 7, 1)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 220, 380);

    const glow = ctx.createRadialGradient(110, 80, 8, 110, 100, 100);
    glow.addColorStop(0, 'rgba(255, 244, 222, 0.16)');
    glow.addColorStop(1, 'rgba(255, 244, 222, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(110, 100, 100, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let x = 58; x <= 162; x += 10) ctx.fillRect(x, 18, 1, 340);

    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.beginPath();
    ctx.ellipse(110, 360, 82, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Full body clothing with extended robe/dress
    if (isFemale) {
        const robe = ctx.createLinearGradient(40, 76, 180, 350);
        robe.addColorStop(0, '#e0d2c1');
        robe.addColorStop(0.35, '#c8b7a5');
        robe.addColorStop(0.7, '#a89584');
        robe.addColorStop(1, '#8b7a68');
        ctx.fillStyle = robe;
        ctx.beginPath();
        ctx.moveTo(44, 96);
        ctx.quadraticCurveTo(60, 78, 70, 84);
        ctx.quadraticCurveTo(64, 132, 66, 200);
        ctx.quadraticCurveTo(68, 280, 62, 350);
        ctx.lineTo(38, 350);
        ctx.quadraticCurveTo(32, 280, 34, 200);
        ctx.quadraticCurveTo(38, 120, 38, 112);
        ctx.quadraticCurveTo(39, 102, 44, 96);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(176, 96);
        ctx.quadraticCurveTo(160, 78, 150, 84);
        ctx.quadraticCurveTo(156, 132, 154, 200);
        ctx.quadraticCurveTo(152, 280, 158, 350);
        ctx.lineTo(182, 350);
        ctx.quadraticCurveTo(188, 280, 186, 200);
        ctx.quadraticCurveTo(182, 120, 182, 112);
        ctx.quadraticCurveTo(181, 102, 176, 96);
        ctx.closePath();
        ctx.fill();

        const dress = ctx.createLinearGradient(84, 98, 136, 350);
        dress.addColorStop(0, '#f7f1e8');
        dress.addColorStop(0.4, '#e3d9cc');
        dress.addColorStop(0.8, '#cabfad');
        dress.addColorStop(1, '#a89584');
        ctx.fillStyle = dress;
        ctx.beginPath();
        ctx.moveTo(84, 108);
        ctx.quadraticCurveTo(110, 100, 136, 108);
        ctx.lineTo(142, 350);
        ctx.quadraticCurveTo(110, 365, 78, 350);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(194, 165, 96, 0.95)';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(83, 104);
        ctx.lineTo(83, 349);
        ctx.moveTo(137, 104);
        ctx.lineTo(137, 349);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(194, 165, 96, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(85, 349);
        ctx.lineTo(94, 343);
        ctx.lineTo(103, 349);
        ctx.moveTo(117, 349);
        ctx.lineTo(126, 343);
        ctx.lineTo(135, 349);
        ctx.stroke();

        const sleeves = ctx.createLinearGradient(48, 110, 170, 340);
        sleeves.addColorStop(0, 'rgba(214, 205, 193, 0.92)');
        sleeves.addColorStop(0.5, 'rgba(190, 179, 166, 0.88)');
        sleeves.addColorStop(1, 'rgba(158, 146, 132, 0.8)');
        ctx.fillStyle = sleeves;
        ctx.beginPath();
        ctx.moveTo(48, 104);
        ctx.quadraticCurveTo(30, 128, 32, 200);
        ctx.quadraticCurveTo(32, 280, 36, 340);
        ctx.quadraticCurveTo(50, 320, 58, 240);
        ctx.quadraticCurveTo(58, 160, 58, 124);
        ctx.quadraticCurveTo(58, 104, 48, 104);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(172, 104);
        ctx.quadraticCurveTo(190, 128, 188, 200);
        ctx.quadraticCurveTo(188, 280, 184, 340);
        ctx.quadraticCurveTo(170, 320, 162, 240);
        ctx.quadraticCurveTo(162, 160, 162, 124);
        ctx.quadraticCurveTo(162, 104, 172, 104);
        ctx.closePath();
        ctx.fill();

        // Shoes/feet for female
        ctx.fillStyle = '#3d2a1f';
        ctx.beginPath();
        ctx.ellipse(92, 356, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(128, 356, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(227, 190, 171, 0.3)';
        ctx.beginPath();
        ctx.ellipse(92, 355, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(128, 355, 6, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        const jewelry = ctx.createLinearGradient(103, 54, 117, 122);
        jewelry.addColorStop(0, 'rgba(219, 194, 130, 0.95)');
        jewelry.addColorStop(1, 'rgba(139, 105, 43, 0.92)');
        ctx.strokeStyle = jewelry;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(110, 122);
        ctx.lineTo(110, 136);
        ctx.stroke();

        ctx.fillStyle = 'rgba(219, 194, 130, 0.92)';
        ctx.beginPath();
        ctx.arc(110, 138, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(111, 138, 1.0, 0, Math.PI * 2);
        ctx.fill();
    } else {
        const coat = ctx.createLinearGradient(42, 82, 178, 340);
        coat.addColorStop(0, '#182b33');
        coat.addColorStop(0.35, '#1b4c49');
        coat.addColorStop(0.7, '#0f3a38');
        coat.addColorStop(1, '#0b1118');
        ctx.fillStyle = coat;
        ctx.beginPath();
        ctx.moveTo(48, 102);
        ctx.quadraticCurveTo(66, 84, 72, 90);
        ctx.quadraticCurveTo(68, 140, 70, 210);
        ctx.quadraticCurveTo(72, 280, 64, 340);
        ctx.lineTo(44, 340);
        ctx.quadraticCurveTo(36, 280, 38, 210);
        ctx.quadraticCurveTo(42, 140, 42, 116);
        ctx.quadraticCurveTo(44, 106, 48, 102);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(172, 102);
        ctx.quadraticCurveTo(154, 84, 148, 90);
        ctx.quadraticCurveTo(152, 140, 150, 210);
        ctx.quadraticCurveTo(148, 280, 156, 340);
        ctx.lineTo(176, 340);
        ctx.quadraticCurveTo(184, 280, 182, 210);
        ctx.quadraticCurveTo(178, 140, 178, 116);
        ctx.quadraticCurveTo(176, 106, 172, 102);
        ctx.closePath();
        ctx.fill();

        // Male pants/legs
        const pants = ctx.createLinearGradient(75, 200, 145, 340);
        pants.addColorStop(0, '#1a2c2e');
        pants.addColorStop(0.5, '#0f1f22');
        pants.addColorStop(1, '#050a0c');
        ctx.fillStyle = pants;
        ctx.beginPath();
        ctx.moveTo(80, 200);
        ctx.lineTo(72, 340);
        ctx.lineTo(88, 340);
        ctx.lineTo(96, 200);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(140, 200);
        ctx.lineTo(148, 340);
        ctx.lineTo(164, 340);
        ctx.lineTo(132, 200);
        ctx.closePath();
        ctx.fill();

        // Shoes/feet for male
        ctx.fillStyle = '#1a1410';
        ctx.beginPath();
        ctx.ellipse(80, 346, 8, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(156, 346, 8, 7, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    const neck = ctx.createLinearGradient(102, 128, 118, 164);
    neck.addColorStop(0, skin);
    neck.addColorStop(1, '#8f634c');
    ctx.fillStyle = neck;
    ctx.fillRect(103, 132, 14, 26);
    ctx.fillRect(101, 154, 18, 8);

    const face = ctx.createLinearGradient(90, 44, 130, 136);
    face.addColorStop(0, '#fff4ea');
    face.addColorStop(0.42, skin);
    face.addColorStop(0.78, '#c78f71');
    face.addColorStop(1, '#9b6754');
    ctx.fillStyle = face;
    ctx.beginPath();
    ctx.moveTo(94, 62);
    ctx.quadraticCurveTo(110, 46, 126, 62);
    ctx.quadraticCurveTo(131, 86, 128, 108);
    ctx.quadraticCurveTo(124, 131, 110, 140);
    ctx.quadraticCurveTo(96, 131, 92, 108);
    ctx.quadraticCurveTo(89, 86, 94, 62);
    ctx.closePath();
    ctx.fill();

    const hairGrad = ctx.createLinearGradient(84, 24, 136, 108);
    hairGrad.addColorStop(0, '#a39cac');
    hairGrad.addColorStop(0.4, hair);
    hairGrad.addColorStop(1, '#2a232d');
    ctx.fillStyle = hairGrad;
    ctx.beginPath();
    if (isFemale) {
        ctx.moveTo(84, 58);
        ctx.quadraticCurveTo(88, 24, 110, 20);
        ctx.quadraticCurveTo(132, 24, 136, 58);
        ctx.quadraticCurveTo(140, 88, 132, 104);
        ctx.quadraticCurveTo(123, 116, 110, 118);
        ctx.quadraticCurveTo(97, 116, 88, 104);
        ctx.quadraticCurveTo(80, 88, 84, 58);
    } else {
        ctx.moveTo(84, 56);
        ctx.quadraticCurveTo(92, 32, 110, 28);
        ctx.quadraticCurveTo(128, 32, 136, 56);
        ctx.quadraticCurveTo(140, 80, 132, 96);
        ctx.quadraticCurveTo(124, 108, 110, 112);
        ctx.quadraticCurveTo(96, 108, 88, 96);
        ctx.quadraticCurveTo(80, 80, 84, 56);
    }
    ctx.closePath();
    ctx.fill();

    if (isFemale) {
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.beginPath();
        ctx.moveTo(95, 35);
        ctx.lineTo(102, 26);
        ctx.lineTo(110, 32);
        ctx.lineTo(118, 26);
        ctx.lineTo(125, 35);
        ctx.lineTo(110, 41);
        ctx.closePath();
        ctx.fill();
    }

    if (variant.nobleStyle === 'royal' || variant.nobleStyle === 'court') {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(96, 48);
        ctx.lineTo(102, 40);
        ctx.lineTo(110, 45);
        ctx.lineTo(118, 40);
        ctx.lineTo(124, 48);
        ctx.closePath();
        ctx.fill();
    }

    ctx.fillStyle = '#25293a';
    ctx.beginPath();
    ctx.ellipse(100, 86, 5.3, 3.4, -0.05, 0, Math.PI * 2);
    ctx.ellipse(120, 86, 5.3, 3.4, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5f1ea';
    ctx.beginPath();
    ctx.arc(100, 86, 1, 0, Math.PI * 2);
    ctx.arc(120, 86, 1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(73, 46, 42, 0.72)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(110, 88);
    ctx.quadraticCurveTo(108, 94, 110, 99);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(155, 91, 88, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(102, 112);
    ctx.quadraticCurveTo(110, 117, 118, 112);
    ctx.stroke();

    if (isFemale) {
        ctx.strokeStyle = 'rgba(169, 137, 103, 0.58)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(93, 80);
        ctx.quadraticCurveTo(98, 76, 103, 79);
        ctx.moveTo(127, 80);
        ctx.quadraticCurveTo(122, 76, 117, 79);
        ctx.stroke();
    }

    if (!isFemale && variant.beardStyle !== 'none') {
        ctx.fillStyle = 'rgba(49, 38, 40, 0.88)';
        ctx.beginPath();
        if (variant.beardStyle === 'full') {
            ctx.moveTo(94, 112);
            ctx.quadraticCurveTo(110, 128, 126, 112);
            ctx.lineTo(123, 130);
            ctx.quadraticCurveTo(110, 140, 97, 130);
        } else if (variant.beardStyle === 'pointed') {
            ctx.moveTo(95, 112);
            ctx.quadraticCurveTo(110, 126, 125, 112);
            ctx.lineTo(119, 128);
            ctx.lineTo(110, 140);
            ctx.lineTo(101, 128);
        } else if (variant.beardStyle === 'short') {
            ctx.moveTo(95, 114);
            ctx.quadraticCurveTo(110, 123, 125, 114);
            ctx.lineTo(123, 126);
            ctx.quadraticCurveTo(110, 132, 97, 126);
        } else {
            ctx.moveTo(95, 114);
            ctx.quadraticCurveTo(110, 122, 125, 114);
            ctx.lineTo(123, 126);
            ctx.quadraticCurveTo(110, 132, 97, 126);
        }
        ctx.closePath();
        ctx.fill();
    }

    // subtle dress shadow and hand cue for the reference-like stance
    if (isFemale) {
        ctx.fillStyle = 'rgba(88, 78, 68, 0.22)';
        ctx.beginPath();
        ctx.moveTo(118, 142);
        ctx.quadraticCurveTo(126, 154, 126, 200);
        ctx.quadraticCurveTo(124, 280, 118, 340);
        ctx.quadraticCurveTo(112, 350, 108, 352);
        ctx.quadraticCurveTo(104, 350, 102, 340);
        ctx.quadraticCurveTo(106, 280, 108, 200);
        ctx.quadraticCurveTo(112, 154, 118, 142);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(94, 68, 62, 0.92)';
        ctx.beginPath();
        ctx.ellipse(136, 200, 4.4, 12, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(227, 190, 171, 0.96)';
        ctx.beginPath();
        ctx.ellipse(136, 200, 3.1, 10, -0.2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

function openCharModal(id) {
    const c = game.characters.find(x => x.id === id);
    if (!c) return;
    game.initializeCharacterProfile(c);
    const displayGender = typeof game.normalizeCharacterGender === 'function'
        ? game.normalizeCharacterGender(c)
        : (c.gender || 'Unknown');

    const modalName = document.getElementById('modal-char-name');
    const modalOpinion = document.getElementById('modal-char-opinion');
    const modalDetails = document.getElementById('modal-char-details');
    const modalClaim = document.getElementById('modal-claim-box');
    const modalMemory = document.getElementById('modal-memory-box');
    const modelScene = document.getElementById('char-model-scene');
    const actionsEl = document.getElementById('modal-actions');

    if (modelScene) {
        modelScene.innerHTML = typeof renderCharacterModel === 'function'
            ? renderCharacterModel(c)
            : `<div class="emoji-portrait"><span class="emoji-portrait-name">${c.name || 'Unknown Character'}</span></div>`;
        const portraitCanvas = modelScene.querySelector('canvas');
        if (portraitCanvas && typeof drawCharacterPortrait === 'function') drawCharacterPortrait(portraitCanvas, c);
    }

    const spouse = game.getSpouse(c) || (c.spouseId
        ? game.characters.find(ch => ch.id === c.spouseId)
        : game.characters.find(ch => ch.id !== c.id && ch.spouseId === c.id));
    const parentIds = Array.isArray(c.parents) && c.parents.length
        ? c.parents
        : [c.parentId, c.motherId].filter(Boolean);
    const parentNames = parentIds
        .map(id => game.characters.find(parent => parent.id === id)?.name)
        .filter(Boolean);
    const traitCategories = {};
    (c.traits || []).forEach(trait => {
        const category = game.characterTraitMetadata?.[trait]?.category || "Personality";
        const effect = game.characterTraitEffects?.[trait] || {};
        const modifiers = Object.entries(effect).map(([key, value]) => {
            const labels = {
                all: "all skills",
                diplomacy: "diplomacy",
                martial: "martial",
                stewardship: "stewardship",
                intrigue: "intrigue",
                learning: "learning",
                health: "health",
                fertility: "fertility",
                combat: "combat",
                prestigeRate: "monthly prestige",
                pietyRate: "monthly piety",
                wealthRate: "monthly wealth",
                rationality: "rationality",
                zeal: "zeal",
                greed: "greed",
                honor: "honor",
                ambition: "ambition"
            };
            const label = labels[key];
            return label ? `${value > 0 ? '+' : ''}${value} ${label}` : null;
        }).filter(Boolean);
        (traitCategories[category] ||= []).push(`${trait}${modifiers.length ? ` (${modifiers.join(', ')})` : ''}`);
    });
    const traitCategoryDetails = Object.entries(traitCategories)
        .map(([category, traits]) => `<strong>${category}:</strong> ${traits.join(', ')}`)
        .join('<br>');
    const formatList = (value, fallback = 'None') => {
        if (Array.isArray(value)) return value.length ? value.join(', ') : fallback;
        return value == null || value === '' ? fallback : String(value);
    };
    const numericValue = value => Number.isFinite(Number(value)) ? Number(value) : 0;
    const educationText = c.educationTrait
        ? `${c.educationTrait.name || 'Education'} (+${numericValue(c.educationTrait.bonus)} ${game.educationPaths?.[c.educationTrait.focus]?.label || c.educationTrait.focus || 'skill'})`
        : (c.education || 'Uneducated');
    const skillStats = c.stats || {};
    const attributeRows = [
        ['Position', c.role || 'Unknown'],
        ['Gender', displayGender || 'Unknown'],
        ['Status', c.status || 'Unknown'],
        ['Spouse', spouse ? `${spouse.name || 'Unknown'}${spouse.role ? ` (${spouse.role})` : ''}` : (c.married ? 'Unconfirmed' : 'None')],
        ['Traits', formatList(c.traits)],
        ['Parents', parentNames.length ? parentNames.join(' and ') : 'None recorded'],
        ['Title', `${c.title || 'Courtier'} (Tier ${numericValue(c.titleTier)})`],
        ['Landed Titles', formatList(c.landedTitles)],
        ['Culture', c.culture || 'Unknown'],
        ['Religion', c.religion || 'Unknown'],
        ['Government', c.government || game.realm?.government || 'Unknown'],
        ['Marriage', c.married ? (c.marriageType || 'Patrilineal') : 'Unmarried'],
        ['Bloodlines', formatList(c.bloodlines)],
        ['Personal Wealth', `$${numericValue(c.personalWealth).toFixed(2)}B`],
        ['Prestige', String(Math.round(numericValue(c.personalPrestige)))],
        ['Piety', String(Math.round(numericValue(c.piety)))],
        ['Health', `${numericValue(c.healthRating).toFixed(1)}/10`],
        ['Fertility', `${Math.round(numericValue(c.fertility))}%`],
        ['Combat', String(Math.round(numericValue(skillStats.personalCombat)))],
        ['Education', educationText],
        ['Background', c.background || 'Not recorded'],
        ['DNA', c.dna || 'Not recorded'],
        ['Conditions', formatList(c.healthConditions)],
        ['Goal', c.goal || 'Not recorded'],
        ['Fear', `${Math.round(numericValue(c.fear))}%`],
        ['Demeanor', c.demeanor || 'Not recorded'],
        ['Skills', `Diplomacy ${numericValue(skillStats.diplomacy)} · Martial ${numericValue(skillStats.martial)} · Stewardship ${numericValue(skillStats.stewardship)} · Intrigue ${numericValue(skillStats.intrigue)} · Learning ${numericValue(skillStats.learning)}`]
    ];

    if (modalName) modalName.innerText = c.name;
    if (modalOpinion) modalOpinion.innerText = `Opinion: ${c.opinion ?? 0}/100`;
    if (modalDetails) {
        const rows = document.createDocumentFragment();
        attributeRows.forEach(([labelText, valueText]) => {
            const row = document.createElement('div');
            row.className = 'character-attribute-row';
            const label = document.createElement('span');
            label.className = 'character-attribute-label';
            label.textContent = labelText;
            const value = document.createElement('span');
            value.className = 'character-attribute-value';
            value.textContent = String(valueText ?? 'Not recorded');
            row.append(label, value);
            rows.append(row);
        });
        modalDetails.replaceChildren(rows);
    }

    const isDossierUnlocked = game.intelligenceSystem.discoveredSecrets.has(c.id);

    if (modalClaim) {
        const ideo = c.ideology || { economic: 0, authoritarian: 0, traditional: 0, nationalist: 0, centralized: 0 };
        modalClaim.innerHTML = `
            <strong>Dynastic Profile & Ambition:</strong><br>
            • Public Goal: <strong style="color:var(--accent-gold)">${c.ambitionGoal || 'Maintain Status'}</strong> (${c.ambition}% Ambition)<br>
            • Secret Ambition: <strong style="color:var(--danger)">${c.secretAmbition || 'Unknown'}</strong><br>
            • Power Base: <strong>${c.powerBase || 'Court'}</strong> (${(c.followers || 1000).toLocaleString()} Followers)<br>
            • Loyalty: Personal ${c.personalLoyalty || 50}% • Dynastic ${c.dynasticLoyalty || 50}% • Fear: ${c.fear || 10}%<br>
            • Trait effects by category:<br>${traitCategoryDetails || 'None'}<br>
            • Ideology Vector: Econ ${ideo.economic > 0 ? '+' : ''}${ideo.economic} | Auth ${ideo.authoritarian > 0 ? '+' : ''}${ideo.authoritarian} | Trad ${ideo.traditional > 0 ? '+' : ''}${ideo.traditional}<br>
            ${isDossierUnlocked ? `<span style="color:var(--danger)"><strong>Intelligence Dossier:</strong> ${c.secret}</span>` : 'No suspicious dossier unlocked. Deploy wiretap or investigate rumors.'}
        `;
    }

    if (modalMemory) {
        if (!c.memory || c.memory.length === 0) {
            modalMemory.innerHTML = `<span style="color:var(--text-muted)">No past memory interactions recorded.</span>`;
        } else {
            modalMemory.innerHTML = c.memory.map(m => `
                <div><strong style="color:${m.delta >= 0 ? 'var(--success)' : 'var(--danger)'}">[${m.year}] ${m.delta >= 0 ? '+' : ''}${m.delta} Op.</strong> — ${m.reason}</div>
            `).join('');
        }
    }

    if (actionsEl) {
        let relHtml = '<div style="margin-top:8px; border-top:1px solid var(--panel-border); padding-top:6px;">';
        relHtml += '<h4 style="color:var(--text-muted); font-size:0.7rem; margin-bottom:4px;">Multi-Vector Relationship Matrix</h4>';
        game.characters.forEach(other => {
            if (other.id === c.id || game.isCharacterDeceased(other)) return;
            const rel = game.getRelation(c.id, other.id);
            const color = rel.value >= 40 ? 'var(--success)' : (rel.value <= -40 ? 'var(--danger)' : 'var(--accent-gold)');
            relHtml += `<div style="display:flex; justify-content:space-between; align-items:center; font-size:0.68rem; padding:3px 0; border-bottom:1px solid rgba(255,255,255,0.05);">`;
            relHtml += `<span><strong>${other.name}</strong> (${rel.type}${rel.alliance ? ` ${gameIconMarkup('olivebranch')}` : ''})</span>`;
            relHtml += `<span style="color:${color};">Love:${rel.love ?? 50} Respect:${rel.respect ?? 50} Fear:${rel.fear ?? 10} Trust:${rel.trust ?? 30} Jealousy:${rel.jealousy ?? 20}</span>`;
            relHtml += `</div>`;
        });
        relHtml += '</div>';

        const headId = typeof getHeadId === 'function' ? getHeadId() : (game.dynasty?.headId || game.realm?.rulerId);
        const activeRuler = typeof getRulerCharacter === 'function' ? getRulerCharacter() : game.characters.find(ch => ch.isPlayer);
        const isSelf = c.isPlayer || c.id === headId || c.id === activeRuler?.id || c.id === game.realm?.rulerId;
        const isAllied = game.getRelation(headId, c.id).alliance;

        let actionBtns = '';
        if (game.isCharacterDeceased(c)) {
            actionBtns = `<div style="grid-column:1/-1; text-align:center; padding:8px; color:var(--text-muted);">${gameIconMarkup('justice')}Deceased Historical Character</div>`;
        } else if (isSelf && game.theme?.id === "palestine-1936") {
            actionBtns = `
                <div style="grid-column:1/-1;text-align:center;padding:8px;color:var(--accent-gold);font-weight:bold;">Community Political Lead (You)</div>
                ${c.married ? `<button class="action-btn" onclick="divorceCharacter(${c.id})">Record Separation</button>` : ''}
            `;
        } else if (isSelf) {
            actionBtns = `
                <div style="grid-column:1/-1; text-align:center; padding:8px; color:var(--accent-gold); font-weight:bold;">${gameIconMarkup('prestige')}Reigning Sovereign (Active Player)</div>
                <button class="action-btn" onclick="patronizeClergy(${c.id})" ${c.piety < 25 ? 'disabled' : ''}>${gameIconMarkup('book')}Patronize Clergy (-25 Piety, +4 Legitimacy)</button>
                ${c.married ? `<button class="action-btn" onclick="divorceCharacter(${c.id})">${gameIconMarkup('document')}Divorce (${c.piety >= 10 ? '10 Piety' : '$0.5B'})</button>` : ''}
            `;
        } else if (c.status === "Imprisoned" && game.theme?.id === "palestine-1936") {
            actionBtns = `<button class="action-btn" onclick="petitionDetaineeRelease(${c.id})">Petition Mandate authorities for release</button>`;
        } else if (c.status === "Imprisoned") {
            actionBtns = `
                <button class="action-btn" onclick="charAction(${c.id}, 'pardon')">${gameIconMarkup('peace')}Royal Pardon</button>
                <button class="action-btn" onclick="charAction(${c.id}, 'execute')">${gameIconMarkup('justice')}Execute Treason</button>
            `;
        } else if (game.theme?.id === "palestine-1936") {
            actionBtns = `
                <button class="action-btn" onclick="charAction(${c.id}, 'dinner')">Request political meeting (P£0.1M)</button>
                <button class="action-btn" onclick="charAction(${c.id}, 'bribe')">Offer community relief support (P£0.3M)</button>
                ${isAllied ? `<button class="action-btn" onclick="breakAllianceWith(${c.id})">End political cooperation</button>` : `<button class="action-btn" onclick="formAllianceWith(${c.id})">Build political cooperation</button>`}
            `;
        } else {
            actionBtns = `
                ${c.houseId === game.characters.find(ch => ch.id === game.dynasty?.headId)?.houseId && c.type === "family" ? `<button class="action-btn" onclick="designateDynasticHeir(${c.id})">${gameIconMarkup('prestige')}Designate Dynastic Heir</button>` : ''}
                <button class="action-btn" onclick="charAction(${c.id}, 'dinner')">${gameIconMarkup('chat')}Host Dinner (-$0.1B)</button>
                <button class="action-btn" onclick="charAction(${c.id}, 'bribe')">${gameIconMarkup('wealth')}Bribe (-$0.3B)</button>
                ${game.theme?.id !== "palestine-1936" ? `<button class="action-btn" onclick="charAction(${c.id}, 'arrest')">${gameIconMarkup('justice')}Order Arrest</button>` : ''}
                <button class="action-btn" onclick="charAction(${c.id}, 'wiretap')">${gameIconMarkup('eye')}Electronic Wiretap</button>
                <button class="action-btn" onclick="charAction(${c.id}, 'marriage')">${gameIconMarkup('diplomacy')}Dynastic Alliance</button>
                <button class="action-btn" onclick="charAction(${c.id}, 'plot')">${gameIconMarkup('war')}Covert Strike (-150P)</button>
                <button class="action-btn" onclick="charAction(${c.id}, 'title')">${gameIconMarkup('document')}Confer Title</button>
                ${isAllied ? 
                    `<button class="action-btn" onclick="breakAllianceWith(${c.id})">${gameIconMarkup('diplomacy')}Break Alliance</button>` :
                    `<button class="action-btn" onclick="formAllianceWith(${c.id})">${gameIconMarkup('olivebranch')}Form Alliance</button>`
                }
            `;
        }

        actionsEl.innerHTML = relHtml + '<div class="action-grid" style="margin-top:8px;">' + actionBtns + '</div>';
    }
    
    const modal = document.getElementById('char-modal');
    if (modal) modal.style.display = 'flex';
}

function closeModal() {
    const modal = document.getElementById('char-modal');
    if (modal) modal.style.display = 'none';
}

function charAction(id, type) {
    const c = game.characters.find(x => x.id === id);
    if (!c) return;
    closeModal();

    if (!c.memory) c.memory = [];

    if (type === 'dinner') {
        if (game.realm.treasury >= 0.1) {
            game.realm.treasury -= 0.1;
            c.opinion = Math.min(100, c.opinion + 15);
            const palestineCampaign = game.theme?.id === "palestine-1936";
            c.memory.push({ year: game.date.getFullYear(), delta: 15, reason: palestineCampaign ? "Held a political meeting" : "Hosted Citadel dinner" });
            game.improveRelation(game.dynasty.headId, c.id, 10);
            log(palestineCampaign ? `Held a political meeting with ${c.name}.` : `Hosted private dinner at Citadel for ${c.name}.`);
        }
    } else if (type === 'arrest') {
        if (game.theme?.id === "palestine-1936") {
            log("The Arab Higher Committee has no police or judicial authority to arrest anyone. Use petitions, negotiations, or public pressure.");
            return;
        }
        c.status = "Imprisoned";
        c.opinion -= 60;
        c.memory.push({ year: game.date.getFullYear(), delta: -60, reason: "Placed under royal arrest" });
        game.realm.prestige += 15;
        log(`Decreed formal arrest and detainment of ${c.name}.`);
        if (typeof game.triggerCascade === 'function') {
            game.triggerCascade("Arrest of Political Figure", c.name);
        }
    } else if (type === 'pardon') {
        c.status = "Active";
        c.opinion += 30;
        const palestineCampaign = game.theme?.id === "palestine-1936";
        c.imprisoned = false;
        c.memory.push({ year: game.date.getFullYear(), delta: 30, reason: palestineCampaign ? "Released after a political petition" : "Granted royal pardon" });
        log(palestineCampaign ? `${c.name} was released after political representations to the Mandate authorities.` : `Granted royal pardon to ${c.name}.`);
    } else if (type === 'execute') {
        log(`Executed ${c.name} following tribunal sentencing.`);
        game.characters = game.characters.filter(x => x.id !== c.id);
    } else if (type === 'bribe') {
        if (game.realm.treasury >= 0.3) {
            game.realm.treasury -= 0.3;
            c.opinion = Math.min(100, c.opinion + 25);
            const palestineCampaign = game.theme?.id === "palestine-1936";
            c.memory.push({ year: game.date.getFullYear(), delta: 25, reason: palestineCampaign ? "Received community relief support" : "Discretionary funds transfer" });
            log(palestineCampaign ? `Community relief support was provided to ${c.name}'s local work.` : `Authorized discretionary transfers to ${c.name}.`);
        }
    } else if (type === 'wiretap') {
        game.intelligenceSystem.activeWiretaps.add(c.id);
        c.memory.push({ year: game.date.getFullYear(), delta: -10, reason: "Electronic surveillance installed" });
        log(`Installed electronic surveillance over ${c.name}'s quarters.`);
    } else if (type === 'marriage') {
        if (!c.married) {
            const player = game.characters.find(ch => ch.isPlayer && ch.status === "Active");
            if (player) {
                game.setSpouse(c, player);
            } else {
                c.married = true;
            }
            game.realm.prestige += 80;
            c.memory.push({ year: game.date.getFullYear(), delta: 25, reason: "Arranged dynastic marriage" });
            log(`Celebrated high-profile diplomatic marriage for ${c.name}.`);
        }
    } else if (type === 'plot') {
        if (game.realm.prestige >= 150) {
            game.realm.prestige -= 150;
            game.realm.activePlot = { targetId: c.id, targetName: c.name, progress: 20 };
            log(`Authorized covert operation targeting ${c.name}.`);
        }
    } else if (type === 'title') {
        c.opinion = Math.min(100, c.opinion + 20);
        c.memory.push({ year: game.date.getFullYear(), delta: 20, reason: "Conferred sovereign title" });
        game.realm.prestige += 20;
        log(`Conferred sovereign honors upon ${c.name}.`);
    }

    updateUI();
}

function petitionDetaineeRelease(id) {
    if (game.theme?.id !== "palestine-1936") return;
    const character = game.characters.find(item => item.id === id && item.status === "Imprisoned");
    if (!character) return;
    character.memory ||= [];
    character.memory.push({ year: game.date.getFullYear(), delta: 2, reason: "Political leadership petitioned the Mandate authorities for release" });
    game.revolution.popularSupport = Math.min(100, (Number(game.revolution.popularSupport) || 0) + 1);
    game.dynasty.influence = Math.min(100, (Number(game.dynasty.influence) || 0) + 1);
    game.monthActions.push({
        headline: "PETITION FOR DETAINEE RELEASE",
        lead: `${character.name} remains in Mandate custody while community leaders press the authorities to review the detention.`
    });
    log(`Political leaders petition the British Mandate authorities for ${character.name}'s release; the decision remains with the authorities.`);
    closeModal();
    updateUI();
}

function formAllianceWith(id) {
    const fromId = game.dynasty.headId;
    const rel = game.getRelation(fromId, id);
    if (!rel.alliance && rel.value >= 20) {
        game.formAlliance(fromId, id);
        log(`Formed political alliance with ${game.characters.find(c=>c.id===id).name}.`);
        updateUI();
        openCharModal(id);
    } else {
        log("Relationship too low to form alliance (needs 20+).");
    }
}

function breakAllianceWith(id) {
    const fromId = game.dynasty.headId;
    const rel = game.getRelation(fromId, id);
    if (rel.alliance) {
        game.breakAlliance(fromId, id);
        log(`Broke alliance with ${game.characters.find(c=>c.id===id).name}.`);
        updateUI();
        openCharModal(id);
    }
}

function log(msg) {
    const dateStr = game.date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    const logBox = document.getElementById('log');
    if (logBox) {
        logBox.innerHTML = `<div><strong style="color:var(--accent-blue)">[${dateStr}]</strong> ${msg}</div>` + logBox.innerHTML;
    }
}

// Save & Load
function saveGame() {
    const validDate = (game.date instanceof Date && !isNaN(game.date.getTime())) ? game.date : new Date();
    const saveData = {
        saveVersion: 2,
        ...game,
        date: validDate.toISOString(),
        activeEvent: null,
        usedEvents: Array.from(game.usedEvents || []),
        activeWiretaps: Array.from(game.intelligenceSystem?.activeWiretaps || []),
        discoveredSecrets: Array.from(game.intelligenceSystem?.discoveredSecrets || []),
        logHistory: document.getElementById('log') ? document.getElementById('log').innerHTML : ""
    };
    localStorage.setItem('vancuria_save', JSON.stringify(saveData));
}

function loadGame() {
    const saved = localStorage.getItem('vancuria_save');
    if (!saved) return false;

    try {
        const loaded = JSON.parse(saved);
        if (loaded.saveVersion !== 2) {
            localStorage.removeItem('vancuria_save');
            return false;
        }
        if (typeof clearCampaignUndo === 'function') clearCampaignUndo();
        Object.assign(game, loaded);
        if (!loaded.theme?.id) game.theme = null;

        game.date = loaded.date ? new Date(loaded.date) : new Date();
        if (isNaN(game.date.getTime())) game.date = new Date();

        game.activeEvent = null;
        game.usedEvents = new Set(loaded.usedEvents || []);

        // Sanitize any non-finite numeric state restored from localStorage
        if (!game.realm || !isFinite(game.realm.treasury)) game.realm.treasury = 10.45;
        if (!isFinite(game.realm.gdp) || game.realm.gdp <= 0) game.realm.gdp = 82.4;
        if (!game.budget || !isFinite(game.budget.sovereignDebt)) game.budget.sovereignDebt = 5.0;
        if (!isFinite(game.realm.taxRate)) game.realm.taxRate = 1.0;
        if (game.corporations) {
            game.corporations.forEach(c => {
                if (!isFinite(c.valuation) || c.valuation <= 0) c.valuation = 15.0;
                c.valuation = Math.min(300.0, c.valuation);
            });
        }

        if (game.intelligenceSystem) {
            game.intelligenceSystem.activeWiretaps = new Set(loaded.activeWiretaps || []);
            game.intelligenceSystem.discoveredSecrets = new Set(loaded.discoveredSecrets || []);
        }

        if (typeof game.bindStateMetrics === 'function') {
            game.bindStateMetrics();
        }

        const logBox = document.getElementById('log');
        if (logBox && loaded.logHistory) {
            logBox.innerHTML = loaded.logHistory;
        }

        return true;
    } catch (e) {
        console.error("Failed to restore saved game:", e);
        return false;
    }
}

function confirmResetGame() {
    showNewGameModal();
}

function configureCampaignPerspective() {
    const jewishCampaign = document.getElementById('ng-community')?.value === "jewish-agency";
    const values = jewishCampaign
        ? {
            ruler: "David Ben-Gurion",
            organization: "Jewish Agency",
            government: "British Mandate; Jewish Agency Community Council",
            age: 49
        }
        : {
            ruler: "Amin al-Husayni",
            organization: "Arab Higher Committee",
            government: "British Mandate; Arab Higher Committee Leadership",
            age: 40
        };
    document.getElementById('ng-ruler-name').value = values.ruler;
    document.getElementById('ng-dynasty-name').value = values.organization;
    document.getElementById('ng-ruler-age').value = values.age;
    const government = document.getElementById('ng-government');
    government.innerHTML = `<option value="${values.government}" selected>${values.government}</option>`;
}

function startNewGameConfigured(config = {}) {
    if (game.theme?.id && !window.confirm(getLocalizedConfirmation("Start a new campaign and replace the current one? Export a save first if you want to keep it. Continue?"))) return;
    if (typeof clearCampaignUndo === 'function') clearCampaignUndo();
    if (typeof game.applyPalestine1936Scenario === 'function') game.applyPalestine1936Scenario();
    const jewishCampaign = config.playerCommunity === "jewish-agency";
    game.theme.playerCommunity = jewishCampaign ? "jewish-agency" : "arab-higher-committee";
    game.theme.playerConduct = { score: 0, label: "Peaceful community organizer", actions: [] };
    game.theme.roleplayEventState = { nextAtMonth: 2, sequence: 0 };
    game.theme.lastTimelineDate = new Date(1936, 3, 18).toISOString();
    game.theme.communityRelations = 35;
    if (jewishCampaign) {
        game.theme.title = "Palestine, 1936 — Jewish Agency";
        game.theme.subtitle = "Jewish community leadership under the British Mandate";
        game.theme.leaderTitle = "Jewish Agency Executive";
        game.theme.historicalNote = "You lead a Jewish community organization under British Mandate rule. The campaign focuses on civic life, labor, diplomacy, security, and relations among communities; it is not a sovereign government.";
        game.theme.jewishCampaign = { support: 48, security: 35, diplomacy: 35, relief: 0 };
        game.realm.rulerId = 7;
        game.realm.heirId = 8;
        game.realm.government = config.government || "British Mandate; Jewish Agency Community Council";
        game.dynasty.headId = 7;
        game.dynasty.heirId = 8;
        game.dynasty.name = config.dynastyName || "Jewish Agency";
        game.dynasty.reputation = "Jewish community leadership";
        game.dynasty.branches = [
            { id: "agency", name: "Jewish Agency Executive", headId: 7, seats: ["Jerusalem"], loyalty: 65, ambition: "Community security, civic development, and political representation" }
        ];
        game.houses.push({ id: "house_jewish_agency", name: "Jewish Agency Council", type: "Political organization", headId: 7, wealth: 5, prestige: 720, loyaltyToCrown: 55, status: "Active" });
        const leader = game.characters.find(character => character.id === 7);
        if (leader) {
            leader.houseId = "house_jewish_agency";
            leader.type = "family";
            leader.isPlayer = true;
            leader.role = "Jewish Agency Executive";
            leader.government = game.realm.government;
        }
        game.characters
            .filter(character => character.id === 1 || character.id === 2)
            .forEach(character => { character.type = "cabinet"; });
        game.characters.forEach(character => {
            if (character.id !== 7) character.isPlayer = false;
        });
        game.characters.push({
            id: 8, name: "Ruth Cohen", gender: "Female", houseId: "house_jewish_agency",
            type: "family", role: "Community Council Successor", age: 36, health: 82,
            opinion: 65, ambition: 58, ambitionGoal: "Expand civic services and community dialogue",
            personalLoyalty: 70, dynasticLoyalty: 70, followers: 12000,
            powerBase: "Jewish community councils", ideology: { economic: -5, authoritarian: -10, traditional: 0, nationalist: 15, centralized: -5 },
            claimStrength: 55, publicSupport: 54, traits: ["Diligent", "Diplomatic"],
            isPlayer: false, status: "Active", married: false, children: [],
            baseStats: { diplomacy: 13, martial: 5, stewardship: 12, intrigue: 8, learning: 14 },
            culture: "Jewish Palestinian", religion: "Jewish", government: game.realm.government
        });
        game.parties.push(
            { id: "jewish-agency", name: "Jewish Agency", seats: 0, popularity: 44, leaderId: 7, stance: "Community representation and civic development", ideology: { economic: 0, authoritarian: 0, traditional: 0, nationalist: 20, centralized: 10 } },
            { id: "jewish-labor", name: "Jewish Labor Council", seats: 0, popularity: 30, leaderId: 8, stance: "Labor rights and community services", ideology: { economic: -20, authoritarian: -10, traditional: 0, nationalist: 10, centralized: 0 } }
        );
        const jewishDemographic = game.demographics.find(group => group.id === "jewish");
        if (jewishDemographic) jewishDemographic.approval = 52;
        game.revolution.active = false;
        game.revolution.stage = "dormant";
        game.revolution.revolutionDeclared = false;
        game.revolution.fervor = 0;
        game.revolution.organization = 20;
        game.revolution.popularSupport = 48;
        game.revolution.leaders = [7, 8];
        game.regime.revolutionaryPressure = 15;
        game.succession.designatedHeirId = 8;
        game.monthActions = [{
            headline: "JEWISH AGENCY COMMUNITY CAMPAIGN OPENS",
            lead: "The Jewish Agency Executive convenes community representatives to address labor, civic services, political representation, and relations among Palestine's communities."
        }];
    } else {
        game.theme.jewishCampaign = null;
    }

    const rulerName = config.rulerName || (jewishCampaign ? "David Ben-Gurion" : "Amin al-Husayni");
    const dynastyName = config.dynastyName || (jewishCampaign ? "Jewish Agency" : "Arab Higher Committee");
    const realmName = config.realmName || "Palestine (British Mandate)";
    const capitalName = config.capitalName || "Jerusalem";
    const government = config.government || (jewishCampaign ? "British Mandate; Jewish Agency Community Council" : "British Mandate; Arab Higher Committee Leadership");
    const difficulty = config.difficulty || "Normal";
    const scenario = config.scenario || "1936-strike";
    const rulerAge = Math.max(16, Math.min(70, Math.floor(Number(config.rulerAge) || 40)));
    const rulerFocus = game.educationPaths?.[config.rulerFocus] ? config.rulerFocus : "stewardship";
    const rulerTrait = ["Genius", "Quick", "Strong", "Inbred", "Imbecile"].includes(config.rulerTrait)
        ? config.rulerTrait : null;
    const traitAgeCost = { Genius: 10, Quick: 5, Strong: 3, Inbred: -5, Imbecile: -10 };

    game.date = new Date(1936, 3, 25);
    game.totalMonthsPassed = 0;
    game.gameOver = false;
    game.technology = { military: 0, economic: 0, cultural: 0 };
    game.usedEvents = new Set();
    game.succession.designatedHeirId = null;
    
    game.realm.name = realmName;
    game.realm.capital = capitalName;
    game.realm.government = government;
    game.realm.difficulty = difficulty;
    game.realm.scenario = scenario;
    if (game.constitution) game.constitution.headOfState = government;

    if (game.dynasty) {
        game.dynasty.name = dynastyName;
    }

    const ruler = typeof getRulerCharacter === 'function' ? getRulerCharacter() : null;
    game.characters.forEach(character => { character.government = government; });
    if (ruler) {
        ruler.name = rulerName;
        ruler.age = Math.max(16, Math.min(80, rulerAge + (traitAgeCost[rulerTrait] || 0)));
        ruler.baseStats ||= { diplomacy: 8, martial: 8, stewardship: 8, intrigue: 8, learning: 8 };
        ruler.baseStats[rulerFocus] = Math.min(20, (Number(ruler.baseStats[rulerFocus]) || 8) + 4);
        if (rulerTrait) game.addCharacterTrait(ruler, rulerTrait);
        ruler.educationTrait = null;
        ruler.aptitude = 80;
        game.initializeCharacterProfile(ruler);
        game.applyCharacterEducation(ruler, rulerFocus, 3, false);
    }

    // Apply scenario modifier
    const scenarioMap = {
        "1936-strike": { approval: 48, fervor: 35, treasury: 5.0, mandateResponse: 45, stability: 48 },
        stable: { approval: 58, fervor: 18, treasury: 6.0, mandateResponse: 35, stability: 65 },
        crisis: { approval: 42, fervor: 48, treasury: 4.5, mandateResponse: 55, stability: 40 },
        revolution: { approval: 36, fervor: 68, treasury: 4.0, mandateResponse: 65, stability: 32 },
        military: { approval: 45, fervor: 28, treasury: 4.5, mandateResponse: 68, stability: 52 }
    };
    const mod = scenarioMap[scenario] || scenarioMap["1936-strike"];
    if (jewishCampaign) {
        const starts = {
            '1936-strike': { support: 48, security: 35, diplomacy: 35, relief: 0, relations: 35 },
            stable: { support: 58, security: 42, diplomacy: 42, relief: 8, relations: 45 },
            crisis: { support: 42, security: 28, diplomacy: 30, relief: 0, relations: 25 },
            revolution: { support: 36, security: 25, diplomacy: 24, relief: 0, relations: 25 },
            military: { support: 45, security: 30, diplomacy: 32, relief: 0, relations: 35 }
        };
        game.theme.jewishCampaign = { ...(starts[scenario] || starts['1936-strike']) };
        game.theme.communityRelations = game.theme.jewishCampaign.relations;
    } else {
        const relations = { '1936-strike': 35, stable: 45, crisis: 25, revolution: 25, military: 35 };
        game.theme.communityRelations = relations[scenario] || 35;
    }
    game.realm.approval = mod.approval;
    game.realm.treasury = mod.treasury;
    game.realm.stability = mod.stability ?? game.realm.stability;
    if (game.revolution) {
        game.revolution.fervor = mod.fervor;
        game.revolution.popularSupport = mod.approval;
        game.revolution.active = scenario === "1936-strike" || scenario === "crisis" || mod.fervor >= 70;
        game.revolution.stage = game.revolution.active ? "agitation" : "dormant";
    }
    if (game.regime) game.regime.revolutionaryPressure = mod.fervor;
    game.revolution.governmentResponse = mod.mandateResponse;
    const difficultyRules = {
        Story: { costMultiplier: 0.8, gainMultiplier: 1.2, eventPenaltyMultiplier: 0.75 },
        Normal: { costMultiplier: 1, gainMultiplier: 1, eventPenaltyMultiplier: 1 },
        Hard: { costMultiplier: 1.15, gainMultiplier: 0.9, eventPenaltyMultiplier: 1.15 },
        Brutal: { costMultiplier: 1.35, gainMultiplier: 0.75, eventPenaltyMultiplier: 1.35 }
    };
    game.difficultyRules = { ...(difficultyRules[difficulty] || difficultyRules.Normal) };
    game.theme.scenarioDescription = SCENARIO_DETAILS[scenario] || SCENARIO_DETAILS['1936-strike'];
    game.theme.campaignStartedAt = game.date.toISOString();
    game.theme.campaignEnded = false;
    game.history = { timeline: [], legacyPoints: 0, events: [], milestones: {}, networkActions: [], regionalActions: [], playerActions: [] };
    game.theme.regionalContacts = [
        { id: 'transjordan', name: 'Transjordan', relationship: 25 },
        { id: 'egypt', name: 'Egypt', relationship: 25 },
        { id: 'syria', name: 'Syria', relationship: 25 },
        { id: 'lebanon', name: 'Lebanon', relationship: 25 }
    ];
    if (typeof initializePalestineHistoricalTimeline === 'function') {
        initializePalestineHistoricalTimeline();
        game.theme.lastTimelineDate = game.date.toISOString();
    }

    // Reset intelligence
    game.intelligenceSystem = {
        agency: "Political and community networks",
        domestic: 20, foreign: 12, cyber: 0, counterIntel: 8,
        activeWiretaps: new Set(),
        discoveredSecrets: new Set(),
        rumors: [], cases: []
    };

    if (typeof updateUI === 'function') updateUI();
    if (typeof log === 'function') log(`The campaign begins in April 1936. ${rulerName} leads the ${dynastyName} under British Mandate rule.`);
}

function confirmStartNewGame() {
    const rulerName = document.getElementById('ng-ruler-name')?.value || "Amin al-Husayni";
    const dynastyName = document.getElementById('ng-dynasty-name')?.value || "Arab Higher Committee";
    const realmName = document.getElementById('ng-realm-name')?.value || "Palestine (British Mandate)";
    const capitalName = document.getElementById('ng-capital-name')?.value || "Jerusalem";
    const government = document.getElementById('ng-government')?.value || "British Mandate; Arab Higher Committee Leadership";
    const difficulty = document.getElementById('ng-difficulty')?.value || "Normal";
    const scenario = document.getElementById('ng-scenario')?.value || "1936-strike";
    const rulerAge = document.getElementById('ng-ruler-age')?.value || 40;
    const rulerFocus = document.getElementById('ng-ruler-focus')?.value || "stewardship";
    const rulerTrait = document.getElementById('ng-ruler-trait')?.value || "none";
    const playerCommunity = document.getElementById('ng-community')?.value || "arab-higher-committee";

    const newGameConfig = {
        playerCommunity,
        rulerName,
        dynastyName,
        realmName,
        capitalName,
        government,
        difficulty,
        scenario,
        rulerAge,
        rulerFocus,
        rulerTrait
    };

    // Rebuild from the default registry so no old campaign state leaks into a scenario.
    sessionStorage.setItem('pending_new_game', JSON.stringify(newGameConfig));
    localStorage.removeItem('vancuria_save');
    localStorage.removeItem('palestine_1936_autosave');
    localStorage.removeItem('dynasty_state_autosave');
    location.reload();
}

function acceptMarriageProposal(proposalId, marriageType = "patrilineal") {
    const idx = game.marriageProposals.findIndex(p => p.id === proposalId);
    if (idx === -1) return;
    const p = game.marriageProposals[idx];
    const vanceChar = game.characters.find(c => c.id === p.vanceCharId);

    if (p.isBetrothal) {
        const partner = game.characters.find(character => character.id === p.candidateId);
        if (!vanceChar || !partner || vanceChar.age < 12 || partner.age < 12 ||
            vanceChar.married || partner.married || vanceChar.betrothed || partner.betrothed ||
            game.isCharacterDeceased(vanceChar) || game.isCharacterDeceased(partner)) {
            log("Betrothal could not proceed: one of the proposed characters is no longer eligible.");
            game.marriageProposals.splice(idx, 1);
            updateUI();
            return false;
        }
        marriageType = p.marriageType || marriageType;
        vanceChar.betrothed = true;
        vanceChar.betrothedTo = partner.id;
        partner.betrothed = true;
        partner.betrothedTo = vanceChar.id;
        game.betrothedCouples ||= [];
        game.betrothedCouples.push({
            firstCharacterId: vanceChar.id,
            secondCharacterId: partner.id,
            marriageType
        });
        game.marriageProposals.splice(idx, 1);
        log(`${vanceChar.name} and ${partner.name} are betrothed. Their marriage will be formalized when both reach age 16.`);
        updateUI();
        return true;
    }

    if (vanceChar) {
        const partner = p.candidateId
            ? game.characters.find(character => character.id === p.candidateId)
            : game.generateCharacter({
                name: p.candidateName,
                gender: vanceChar.gender === "Male" ? "Female" : "Male",
                houseId: p.houseId,
                type: "family",
                role: "Spouse & Consort",
                age: Math.max(18, Math.min(45, vanceChar.age + (Math.random() * 8 - 4))),
                traits: ["Diplomatic", "Calm"],
                status: "Active"
            });
        if (!partner || vanceChar.married || partner.married || vanceChar.age < 16 || partner.age < 16 ||
            game.isCharacterDeceased(vanceChar) || game.isCharacterDeceased(partner) ||
            (p.candidateId && !getEligibleMarriageCandidates(vanceChar.id).some(candidate => candidate.id === partner.id))) {
            log("Marriage could not proceed: one of the proposed characters is no longer eligible.");
            game.marriageProposals.splice(idx, 1);
            updateUI();
            return false;
        }

        marriageType = p.marriageType || marriageType;
        const proposerRank = Number(vanceChar.titleTier) || 0;
        const partnerRank = Number(partner.titleTier) || 0;
        const proposerPrestige = Number(vanceChar.personalPrestige) || 0;
        const partnerPrestige = Number(partner.personalPrestige) || 0;
        game.setSpouse(vanceChar, partner, marriageType);
        const rankDifference = Math.abs(proposerRank - partnerRank);
        if (rankDifference) {
            const lowerRank = proposerRank < partnerRank ? vanceChar : partner;
            const higherRank = lowerRank === vanceChar ? partner : vanceChar;
            lowerRank.personalPrestige = (Number(lowerRank.personalPrestige) || 0) + rankDifference * 100;
            higherRank.personalPrestige = Math.max(0, (Number(higherRank.personalPrestige) || 0) - Math.max(0, rankDifference - 1) * 100);
        }
        vanceChar.personalPrestige = (Number(vanceChar.personalPrestige) || 0) + partnerPrestige * 0.02;
        partner.personalPrestige = (Number(partner.personalPrestige) || 0) + proposerPrestige * 0.02;
        game.realm.prestige += 50;
        game.realm.treasury += Number(p.wealthGain) || 0;
        game.setRelation(vanceChar.id, partner.id, 80, "Marriage Alliance", true);
        const spouseHouse = game.houses.find(house => house.id === partner.houseId);
        const spouseHouseHead = spouseHouse && game.characters.find(character => character.id === spouseHouse.headId);
        if (spouseHouseHead && spouseHouseHead.id !== vanceChar.id && spouseHouseHead.id !== partner.id) {
            game.setRelation(vanceChar.id, spouseHouseHead.id, 70, "Dynastic Alliance", true);
        }
        const targetHouse = game.houses.find(h => h.id === p.houseId);
        if (targetHouse) targetHouse.loyaltyToCrown = Math.min(100, targetHouse.loyaltyToCrown + (Number(p.loyaltyGain) || 0));

        log(`MARRIAGE CELEBRATED: ${vanceChar.name} married ${partner.name} of ${p.houseName} under ${marriageType} marriage. A dynastic alliance was formed.`);
        game.generationalTimeline.unshift({
            year: game.date.getFullYear(),
            text: `${vanceChar.name} married ${partner.name} of ${p.houseName} in a ${marriageType} union.`
        });
    }

    game.marriageProposals.splice(idx, 1);
    updateUI();
    return true;
}

function rejectMarriageProposal(proposalId) {
    game.marriageProposals = game.marriageProposals.filter(p => p.id !== proposalId);
    log("Declined marriage proposal offer.");
    updateUI();
}

function adjustBudgetSector(sector, delta) {
    const exp = game.budget.expenditure;
    if (sector === 'colonyHealthcare' && exp[sector] === undefined) exp[sector] = 0;
    if (exp[sector] !== undefined) {
        const minimum = sector === 'colonyHealthcare' ? 0 : 0.1;
        exp[sector] = Math.max(minimum, +(exp[sector] + delta).toFixed(2));
        log(game.theme?.id === "palestine-1936"
            ? `FISCAL DECREE: Adjusted ${sector.toUpperCase()} allocation by P£${Math.abs(delta).toFixed(2)}M/month (New Allocation: P£${exp[sector].toFixed(2)}M/month).`
            : `FISCAL DECREE: Adjusted ${sector.toUpperCase()} expenditure by ${delta >= 0 ? '+' : ''}$${delta}B/mo (New Allocation: $${exp[sector]}B/mo).`);
        updateUI();
    }
}

function repaySovereignBonds(amount) {
    if (game.budget.sovereignDebt <= 0) {
        log("Sovereign debt is already zero.");
        return;
    }
    const repayAmt = Math.min(game.budget.sovereignDebt, amount);
    if (game.realm.treasury < repayAmt) {
        log(`Insufficient treasury reserves ($${game.realm.treasury.toFixed(2)}B) to repay $${repayAmt}B in sovereign bonds.`);
        return;
    }

    game.realm.treasury -= repayAmt;
    game.budget.sovereignDebt -= repayAmt;
    game.adjustLegitimacy(5);
    log(`SOVEREIGN BOND REPAYMENT: Paid off $${repayAmt.toFixed(1)}B in debt. Remaining Debt: $${game.budget.sovereignDebt.toFixed(1)}B.`);
    updateUI();
}

function investInCorporation(corpId) {
    const corp = game.corporations.find(c => c.id === corpId);
    if (!corp) return;

    if (corp.stateOwned) {
        log(`${corp.name} is already state-owned; private investment is unavailable.`);
        return;
    }

    if (game.realm.treasury < 0.5) {
        log(`Insufficient funds to invest in ${corp.name}. Requires $0.5B.`);
        return;
    }

    game.realm.treasury -= 0.5;
    corp.valuation = +(corp.valuation + 1.8).toFixed(1);
    corp.investmentCount = (corp.investmentCount || 0) + 1;
    corp.productivity = Math.min(150, (corp.productivity || 100) + 3);
    game.realm.gdp = +(game.realm.gdp * 1.006).toFixed(2);
    game.economyPolicies ||= {};
    game.economyPolicies.lastInvestment = corp.id;
    const ceo = game.characters.find(c => c.id === corp.ceoId);
    if (ceo) ceo.opinion = Math.min(100, ceo.opinion + 15);

    log(`STATE INVESTMENT: Injected $0.5B capital into ${corp.name}. Valuation rose to $${corp.valuation}B.`);
    if (typeof saveGame === 'function') saveGame();
    updateUI();
}

function nationalizeCorporation(corpId) {
    const corp = game.corporations.find(c => c.id === corpId);
    if (!corp) return;
    if (corp.stateOwned) {
        log(`${corp.name} is already nationalized.`);
        return;
    }

    triggerEventModal({
        title: `NATIONALIZE ${corp.name.toUpperCase()}?`,
        desc: `Are you sure you want to seize corporate assets of ${corp.name}? You will gain $${(corp.valuation * 0.4).toFixed(1)}B in immediate treasury revenue, BUT Oligarch loyalty will drop to 0% and military coup risk will spike!`,
        choices: [
            {
                text: `Confirm Seizure (+$${(corp.valuation * 0.4).toFixed(1)}B Treasury)`,
                act: () => {
                    const bounty = +(corp.valuation * 0.4).toFixed(1);
                    game.realm.treasury += bounty;
                    corp.valuation = +(corp.valuation * 0.5).toFixed(1);
                    corp.stateOwned = true;
                    corp.stateRevenueRate = 0.012;
                    game.economyPolicies ||= {};
                    game.economyPolicies.nationalizedCorporations ||= [];
                    if (!game.economyPolicies.nationalizedCorporations.includes(corp.id)) {
                        game.economyPolicies.nationalizedCorporations.push(corp.id);
                    }
                    game.realm.gdp = Math.max(20, +(game.realm.gdp * 0.985).toFixed(2));
                    game.realm.stability = Math.max(0, game.realm.stability - 4);
                    const oligarchFaction = game.factions.find(f => f.id === 1);
                    if (oligarchFaction) oligarchFaction.loyalty = 0;
                    game.military.coupRisk += 25;
                    log(`SOVEREIGN DECREE: Nationalized ${corp.name}! Seized $${bounty}B into treasury reserves.`);
                    updateUI();
                }
            },
            {
                text: "Cancel Nationalization Order",
                act: () => {}
            }
        ]
    });
}
