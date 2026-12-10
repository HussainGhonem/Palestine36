const COMMUNITY_WORKS_CATALOG = [
    {
        id: 1, type: 'roads', name: 'Repair local roads and rail links',
        desc: 'Upgrade the selected district’s roads and rail access. Nearby districts receive a smaller connectivity benefit.',
        baseCost: 1.0, durationMonths: 10, annualMaintenanceRate: 0.12
    },
    {
        id: 2, type: 'citrus', name: 'Support citrus transport and markets',
        desc: 'Improve harvest handling, market access, and export reliability according to the district’s agricultural potential.',
        baseCost: 0.68, durationMonths: 7, annualMaintenanceRate: 0.11
    },
    {
        id: 3, type: 'clinics', name: 'Community clinics and medical relief',
        desc: 'Build local care capacity and fund continuing access to medical staff and supplies.',
        baseCost: 0.84, durationMonths: 9, annualMaintenanceRate: 0.17
    },
    {
        id: 4, type: 'schools', name: 'Schools and civic education',
        desc: 'Expand district literacy and human capital through a long-term school program.',
        baseCost: 0.76, durationMonths: 12, annualMaintenanceRate: 0.14
    }
];

const COMMUNITY_WORKS_CONNECTIONS = {
    1: [2, 6],
    2: [1, 4, 6],
    3: [6, 7, 8],
    4: [2, 6, 7],
    5: [7, 8],
    6: [1, 2, 3, 4],
    7: [3, 4, 5],
    8: [3, 5]
};

function communityWorksClamp(value, min = 0, max = 100) {
    return Math.max(min, Math.min(max, Number(value) || 0));
}

function communityWorksRound(value, places = 3) {
    const factor = 10 ** places;
    return Math.round((Number(value) || 0) * factor) / factor;
}

function communityWorksPeriod(state = game) {
    const date = state.date instanceof Date ? state.date : new Date(state.date || Date.now());
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function communityWorksSuitability(province) {
    const statedCapacity = Number(province?.agriculturalCapacity);
    if (Number.isFinite(statedCapacity)) return communityWorksClamp(statedCapacity / 100, 0.25, 1);
    const resources = String(province?.resource || '').toLowerCase();
    if (/citrus|orange|lemon/.test(resources)) return 1;
    if (/agricultur|grain|olive|coastal/.test(resources)) return 0.78;
    if (/port|trade|market/.test(resources)) return 0.62;
    return 0.42;
}

function initializeCommunityWorks(state = game) {
    if (!state || state.theme?.id !== 'palestine-1936') return null;

    state.communityWorks ||= {
        lastBudgetPeriod: null,
        monthlyMaintenanceFundingRatio: 1,
        lastMaintenanceCharge: 0,
        lastMonthlyReceipts: 0
    };
    state.communityWorks.monthlyMaintenanceFundingRatio = communityWorksClamp(
        state.communityWorks.monthlyMaintenanceFundingRatio ?? 1, 0, 1
    );

    const provinces = Array.isArray(state.provinces) ? state.provinces : [];
    provinces.forEach(province => {
        const development = communityWorksClamp(province.dev, 0, 100);
        const infrastructure = communityWorksClamp(province.infra, 0, 100);
        province.healthAccess = Number.isFinite(Number(province.healthAccess))
            ? communityWorksClamp(province.healthAccess, 0, 100)
            : communityWorksRound(24 + development * 0.22 + infrastructure * 0.12, 1);
        province.literacy = Number.isFinite(Number(province.literacy))
            ? communityWorksClamp(province.literacy, 0, 100)
            : communityWorksRound(18 + development * 0.52, 1);
        province.transportCostIndex = Number.isFinite(Number(province.transportCostIndex))
            ? communityWorksClamp(province.transportCostIndex, 50, 150)
            : communityWorksRound(124 - infrastructure * 0.45, 1);
        province.agriculturalCapacity = Number.isFinite(Number(province.agriculturalCapacity))
            ? communityWorksClamp(province.agriculturalCapacity, 0, 100)
            : communityWorksRound(communityWorksSuitability(province) * 100, 1);
    });

    if (!Array.isArray(state.projects)) state.projects = [];
    COMMUNITY_WORKS_CATALOG.forEach(definition => {
        let project = state.projects.find(candidate => Number(candidate.id) === definition.id);
        if (!project) {
            project = { id: definition.id, progress: 0, active: false };
            state.projects.push(project);
        }
        project.name = definition.name;
        project.desc = definition.desc;
        project.type = definition.type;
        project.baseCost = definition.baseCost;
        project.durationMonths = definition.durationMonths;
        project.annualMaintenanceRate = definition.annualMaintenanceRate;
        if (!Array.isArray(project.instances)) project.instances = [];
        if (project.selectedProvinceId == null) project.selectedProvinceId = null;
        if (project.type === 'roads' && !['roads', 'rail'].includes(project.selectedMode)) project.selectedMode = 'roads';

        if (!project.communityWorksMigrated) {
            const legacyProgress = communityWorksClamp(project.progress, 0, 100);
            if (project.active || legacyProgress >= 100) {
                const recommendedProvince = communityWorksRecommendedProvince(project, provinces);
                if (recommendedProvince) {
                    const completed = legacyProgress >= 100;
                    project.instances.push({
                        id: `legacy-${project.id}-${recommendedProvince.id}`,
                        provinceId: recommendedProvince.id,
                        status: completed ? 'maintained' : 'under-construction',
                        progress: legacyProgress,
                        baseDurationMonths: definition.durationMonths,
                        estimatedDurationMonths: definition.durationMonths,
                        initialCost: Number(project.cost) || 0,
                        totalCost: Number(project.cost) || 0,
                        annualMaintenance: communityWorksRound((Number(project.cost) || definition.baseCost) * definition.annualMaintenanceRate, 3),
                        serviceQuality: 1,
                        effectsApplied: completed,
                        legacyMigration: true,
                        overrunOccurred: true,
                        pendingIssue: null,
                        lastProgressPeriod: null,
                        lastMaintenancePeriod: null
                    });
                }
            }
            project.communityWorksMigrated = true;
        }

        project.active = project.instances.some(instance => instance.status === 'under-construction' || instance.status === 'delayed');
        project.progress = project.instances.length
            ? Math.round(project.instances.reduce((total, instance) => total + (Number(instance.progress) || 0), 0) / project.instances.length)
            : 0;
    });
    return state.communityWorks;
}

function communityWorksRecommendedProvince(project, provinces = game.provinces || []) {
    const scores = {
        roads: province => 100 - (Number(province.infra) || 0),
        citrus: province => communityWorksSuitability(province) * 100,
        clinics: province => 100 - (Number(province.healthAccess) || 0),
        schools: province => 100 - (Number(province.literacy) || 0)
    };
    return provinces.slice().sort((a, b) => (scores[project.type]?.(b) || 0) - (scores[project.type]?.(a) || 0))[0] || null;
}

function communityWorksConstructionFactor(province) {
    const administration = Number(game.budget?.expenditure?.administration) || 0;
    const adminCapacity = communityWorksClamp(42 + administration * 45 + (Number(game.realm?.legitimacy) - 50) * 0.18, 25, 80);
    const stability = communityWorksClamp(game.realm?.stability, 0, 100);
    const infrastructure = communityWorksClamp(province?.infra, 0, 100);
    const corruption = communityWorksClamp(game.politics?.corruption, 0, 100);
    const unemployment = communityWorksClamp(game.realm?.unemployment, 0, 30);
    const treasury = Math.max(0, Number(game.realm?.treasury) || 0);
    const treasuryFactor = treasury < 0.25 ? 0.72 : treasury < 0.75 ? 0.88 : 1;
    const activeWorksites = (game.projects || []).reduce((total, project) => total + (project.instances || []).filter(instance =>
        instance.status === 'under-construction' || instance.status === 'delayed'
    ).length, 0);
    const laborAvailability = communityWorksClamp(1 / Math.sqrt(Math.max(1, activeWorksites)), 0.65, 1);
    const averageLiteracy = (game.provinces || []).length
        ? game.provinces.reduce((total, region) => total + (Number(region.literacy) || 0), 0) / game.provinces.length
        : 30;
    const skilledWorkforceFactor = 1 + communityWorksClamp(averageLiteracy - 30, 0, 50) * 0.001;
    return communityWorksClamp(
        (0.76 + adminCapacity * 0.002 + stability * 0.0012 + infrastructure * 0.0008 - corruption * 0.0007 + unemployment * 0.001) * treasuryFactor * skilledWorkforceFactor * laborAvailability,
        0.62,
        1.08
    );
}

function getCommunityWorksEstimate(project, province, mode = project?.selectedMode) {
    if (!project || !province) return null;
    const definition = COMMUNITY_WORKS_CATALOG.find(item => item.id === Number(project.id));
    if (!definition) return null;
    const provincePopulation = Math.max(0.01, Number(province.population) || 0.01);
    const totalPopulation = (game.provinces || []).reduce((sum, region) => sum + Math.max(0, Number(region.population) || 0), 0) || provincePopulation;
    const populationShare = provincePopulation / totalPopulation;
    const populationScale = communityWorksClamp(0.82 + populationShare * 1.35, 0.88, 1.12);
    const infrastructureScale = 1 + Math.max(0, 55 - (Number(province.infra) || 0)) * 0.0025;
    const developmentScale = 0.9 + communityWorksClamp(province.dev, 0, 100) * 0.002;
    const gdpScale = communityWorksClamp(Math.sqrt(Math.max(20, Number(game.realm?.gdp) || 82.4) / 82.4), 0.75, 1.35);
    const fiscalReference = Math.max(1, (Number(game.realm?.gdp) || 82.4) * 0.08);
    const liquidityPremium = 1 + communityWorksClamp(0.5 - (Number(game.realm?.treasury) || 0) / fiscalReference, 0, 0.4) * 0.08;
    const railMode = definition.type === 'roads' && mode === 'rail';
    const modeCostScale = railMode ? 1.28 : 1;
    const difficultyCost = game.theme?.id === 'palestine-1936' && typeof applyDifficultyCost === 'function'
        ? Math.max(0, applyDifficultyCost(1))
        : 1;
    const cost = communityWorksRound(definition.baseCost * populationScale * infrastructureScale * developmentScale * gdpScale * liquidityPremium * modeCostScale * difficultyCost, 3);
    const constructionFactor = communityWorksConstructionFactor(province);
    const baseDuration = definition.durationMonths + (railMode ? 3 : 0);
    const estimatedDuration = Math.max(1, Math.ceil(baseDuration / constructionFactor));
    const annualMaintenance = communityWorksRound(cost * definition.annualMaintenanceRate * (railMode ? 1.55 : 1), 3);
    const suitability = communityWorksSuitability(province);
    return { cost, annualMaintenance, monthlyMaintenance: communityWorksRound(annualMaintenance / 12, 4), durationMonths: estimatedDuration, baseDurationMonths: baseDuration, constructionFactor, suitability, mode: railMode ? 'rail' : 'roads' };
}

function communityWorksHasInstance(project, provinceId) {
    return (project?.instances || []).some(instance => String(instance.provinceId) === String(provinceId));
}

function getCommunityWorksAvailableProvinces(project) {
    initializeCommunityWorks();
    return (game.provinces || []).filter(province => {
        if (communityWorksHasInstance(project, province.id)) return false;
        if (project.type === 'roads') return Number(province.infra) < 96;
        if (project.type === 'citrus') return Number(province.industry) < 96 && Number(province.agriculturalCapacity) > 20;
        if (project.type === 'clinics') return Number(province.healthAccess) < 95;
        if (project.type === 'schools') return Number(province.literacy) < 95;
        return false;
    });
}

function communityWorksExpectedEffects(project, province, estimate) {
    if (!project || !province || !estimate) return [];
    const suitability = estimate.suitability;
    if (project.type === 'roads') {
        const connected = (COMMUNITY_WORKS_CONNECTIONS[province.id] || [])
            .map(id => (game.provinces || []).find(region => String(region.id) === String(id)))
            .filter(Boolean).length;
        if (estimate.mode === 'rail') return [
            `Rail infrastructure +${Math.min(10, 100 - (Number(province.infra) || 0)).toFixed(0)}; connected districts receive up to +4`,
            'Transport costs fall by about 15%; regional movement and trade links improve',
            `Rail works and operation require higher upkeep; ${connected} districts are connected`
        ];
        return [
            `Road infrastructure +${Math.min(12, 100 - (Number(province.infra) || 0)).toFixed(0)}`,
            `Connected districts: up to +2 infrastructure in ${connected} neighboring districts`,
            'Transport costs fall by about 8%; local logistics and market access improve'
        ];
    }
    if (project.type === 'citrus') return [
        `Agricultural and commercial output rises in this district (${Math.round(suitability * 100)}% regional fit)`,
        `Industry +${(4 * suitability).toFixed(1)}; local wealth +${(2.5 * suitability).toFixed(1)}`,
        `Up to ${formatCampaignMoney(0.0045 * suitability, 4)}/month in market receipts, subject to harvests, transport, and market prices`
    ];
    if (project.type === 'clinics') return [
        `Regional health access +${Math.min(16, 100 - (Number(province.healthAccess) || 0)).toFixed(0)}`,
        'Local mortality falls gradually as care capacity improves',
        'Local support +3; movement approval and legitimacy improve modestly'
    ];
    return [
        'District literacy improves gradually, about 1 point per year while fully maintained',
        'Development and long-term human-capital growth improve in this district',
        'Local support and civic participation rise; benefits accumulate over time'
    ];
}

function startCommunityWorksProject(projectId, provinceId) {
    initializeCommunityWorks();
    const project = game.projects?.find(item => Number(item.id) === Number(projectId));
    const province = game.provinces?.find(item => String(item.id) === String(provinceId));
    if (!project || !province) return;
    if (communityWorksHasInstance(project, province.id)) {
        log(`${project.name} already has an active or completed investment in ${province.name}.`);
        return;
    }
    const estimate = getCommunityWorksEstimate(project, province);
    if (!estimate) return;
    if (Number(game.realm?.treasury) < estimate.cost) {
        log(`Insufficient committee funds for ${project.name} in ${province.name}; ${formatCampaignMoney(estimate.cost)} is required.`);
        return;
    }

    const undoSnapshot = typeof beginCampaignAction === 'function'
        ? beginCampaignAction(`approved ${project.name} in ${province.name}`)
        : null;
    game.realm.treasury = communityWorksRound(Number(game.realm.treasury) - estimate.cost, 4);
    const instance = {
        id: `${project.id}:${province.id}`,
        provinceId: province.id,
        status: 'under-construction',
        progress: 0,
        baseDurationMonths: estimate.baseDurationMonths,
        estimatedDurationMonths: estimate.durationMonths,
        initialCost: estimate.cost,
        totalCost: estimate.cost,
        annualMaintenance: estimate.annualMaintenance,
        monthlyMaintenance: estimate.monthlyMaintenance,
        serviceQuality: 1,
        effectsApplied: false,
        overrunOccurred: false,
        pendingIssue: null,
        startedPeriod: communityWorksPeriod(),
        completedPeriod: null,
        lastProgressPeriod: null,
        lastMaintenancePeriod: null,
        lastReceiptsPeriod: null,
        delayMonths: 0
    };
    instance.variant = estimate.mode;
    project.instances.push(instance);
    project.selectedProvinceId = province.id;
    project.active = true;
    project.progress = 0;
    log(`Authorized ${project.name} in ${province.name} for ${formatCampaignMoney(estimate.cost)}. Estimated construction: ${estimate.durationMonths} months.`);
    game.monthActions ||= [];
    game.monthActions.push({
        headline: `COMMUNITY WORKS APPROVED: ${province.name.toUpperCase()}`,
        lead: `${project.name} begins with an initial investment of ${formatCampaignMoney(estimate.cost)}.`
    });
    updateUI();
    if (typeof saveGame === 'function') saveGame();
    if (typeof completeCampaignAction === 'function') completeCampaignAction(undoSnapshot);
}

function setCommunityWorksTarget(projectId, provinceId) {
    initializeCommunityWorks();
    const project = game.projects?.find(item => Number(item.id) === Number(projectId));
    if (!project) return;
    project.selectedProvinceId = Number(provinceId);
    renderProjects();
}

function setCommunityWorksMode(projectId, mode) {
    initializeCommunityWorks();
    const project = game.projects?.find(item => Number(item.id) === Number(projectId) && item.type === 'roads');
    if (!project || !['roads', 'rail'].includes(mode)) return;
    project.selectedMode = mode;
    renderProjects();
}

function applyCommunityWorksCompletion(project, instance, province) {
    if (!project || !instance || !province || instance.effectsApplied) return;
    const increase = (object, key, amount, max = 100) => {
        object[key] = communityWorksRound(communityWorksClamp((Number(object[key]) || 0) + amount, 0, max), 2);
    };
    const suitability = communityWorksSuitability(province);

    if (project.type === 'roads') {
        const railMode = instance.variant === 'rail';
        increase(province, 'infra', railMode ? 10 : 12);
        province.transportCostIndex = communityWorksClamp((Number(province.transportCostIndex) || 100) * (railMode ? 0.85 : 0.92), 50, 150);
        increase(province, 'dev', 2);
        increase(province, 'wealth', 1.5);
        increase(province, 'unrest', -2);
        increase(province, 'loyalty', 2);
        (COMMUNITY_WORKS_CONNECTIONS[province.id] || []).forEach(id => {
            const connected = (game.provinces || []).find(region => String(region.id) === String(id));
            if (connected) {
                increase(connected, 'infra', railMode ? 4 : 2);
                connected.transportCostIndex = communityWorksClamp((Number(connected.transportCostIndex) || 100) * (railMode ? 0.96 : 0.985), 50, 150);
            }
        });
        if (railMode) increase(province, 'industry', 1.5);
    } else if (project.type === 'citrus') {
        increase(province, 'agriculturalCapacity', 8 * suitability);
        increase(province, 'industry', 4 * suitability);
        increase(province, 'wealth', 2.5 * suitability);
        increase(province, 'dev', 1.5 * suitability);
        increase(province, 'loyalty', 3 * suitability);
        increase(province, 'unrest', -1.5 * suitability);
        const farmers = game.demographics?.find(group => group.id === 'farmers');
        if (farmers) farmers.approval = communityWorksClamp((Number(farmers.approval) || 0) + 2 * suitability);
        const producers = game.factions?.find(faction => faction.id === 4);
        if (producers) producers.loyalty = communityWorksClamp((Number(producers.loyalty) || 0) + 1.5 * suitability);
    } else if (project.type === 'clinics') {
        increase(province, 'healthAccess', 16);
        increase(province, 'loyalty', 3);
        increase(province, 'unrest', -2);
        game.realm.approval = communityWorksClamp((Number(game.realm.approval) || 0) + 1.25);
        game.realm.legitimacy = communityWorksClamp((Number(game.realm.legitimacy) || 0) + 0.75);
    } else if (project.type === 'schools') {
        increase(province, 'literacy', 3);
        increase(province, 'dev', 2.5);
        increase(province, 'loyalty', 2);
        const urban = game.demographics?.find(group => group.id === 'urban');
        if (urban) urban.approval = communityWorksClamp((Number(urban.approval) || 0) + 1.5);
        game.revolution.popularSupport = communityWorksClamp((Number(game.revolution?.popularSupport) || 0) + 0.75);
        game.realm.legitimacy = communityWorksClamp((Number(game.realm.legitimacy) || 0) + 0.5);
    }

    instance.effectsApplied = true;
    instance.status = 'maintained';
    instance.progress = 100;
    instance.completedPeriod = communityWorksPeriod();
    instance.serviceQuality = communityWorksClamp(instance.serviceQuality ?? 1, 0, 1);
    log(`${project.name} is complete in ${province.name}; its regional benefits are now active.`);
    game.monthActions ||= [];
    game.monthActions.push({
        headline: `COMMUNITY WORKS COMPLETED: ${province.name.toUpperCase()}`,
        lead: `${project.name} is operational. Its benefits apply to ${province.name} and relevant local groups.`
    });
}

function getCommunityWorksMonthlyBudget() {
    initializeCommunityWorks();
    const state = game.communityWorks;
    const period = communityWorksPeriod();
    if (state.lastBudgetPeriod === period) return { maintenance: 0, receipts: 0, alreadyProcessed: true };
    state.lastBudgetPeriod = period;

    let maintenance = 0;
    const citrusPrice = Number(game.commodities?.find(item => item.id === 'citrus')?.price) || 1.5;
    let receipts = 0;
    (game.projects || []).forEach(project => (project.instances || []).forEach(instance => {
        if (Number(instance.progress) < 100 || !instance.effectsApplied) return;
        const province = (game.provinces || []).find(region => String(region.id) === String(instance.provinceId));
        if (!province) return;
        const annualMaintenance = Math.max(0, Number(instance.annualMaintenance) || 0);
        maintenance += annualMaintenance / 12;
        instance.lastMaintenancePeriod = period;
        if (project.type === 'citrus') {
            const suitability = communityWorksSuitability(province);
            const infrastructureFactor = 0.45 + communityWorksClamp(province.infra, 0, 100) / 180;
            const transportFactor = communityWorksClamp(105 / Math.max(50, Number(province.transportCostIndex) || 100), 0.65, 1.2);
            const unrestFactor = 1 - communityWorksClamp(province.unrest, 0, 100) / 250;
            const marketFactor = communityWorksClamp(citrusPrice / 1.5, 0.65, 1.35);
            const quality = communityWorksClamp(instance.serviceQuality ?? 1, 0, 1);
            receipts += 0.0045 * suitability * infrastructureFactor * transportFactor * unrestFactor * marketFactor * quality;
            instance.lastReceiptsPeriod = period;
        }
    }));

    maintenance = communityWorksRound(maintenance, 5);
    receipts = communityWorksRound(Math.min(0.04, receipts), 5);
    state.lastMaintenanceCharge = maintenance;
    state.lastMonthlyReceipts = receipts;
    return { maintenance, receipts, alreadyProcessed: false };
}

function finalizeCommunityWorksMaintenanceFunding(maintenance, revenue, totalOutlays) {
    initializeCommunityWorks();
    if (!(maintenance > 0)) {
        game.communityWorks.monthlyMaintenanceFundingRatio = 1;
        return;
    }
    const nonWorksOutlays = Math.max(0, totalOutlays - maintenance);
    const treasuryBeforeCosts = Number(game.realm?.treasury) || 0;
    const borrowingCapacity = typeof game.getSovereignDebtCeiling === 'function'
        ? Math.max(0, game.getSovereignDebtCeiling() - (Number(game.budget?.sovereignDebt) || 0))
        : 0;
    const available = Math.max(0, treasuryBeforeCosts + revenue - nonWorksOutlays + borrowingCapacity);
    game.communityWorks.monthlyMaintenanceFundingRatio = communityWorksClamp(available / maintenance, 0, 1);
}

function processCommunityWorksMonthly() {
    initializeCommunityWorks();
    const period = communityWorksPeriod();
    const maintenanceFunding = communityWorksClamp(game.communityWorks.monthlyMaintenanceFundingRatio ?? 1, 0, 1);

    (game.projects || []).forEach(project => {
        (project.instances || []).forEach(instance => {
            const province = (game.provinces || []).find(region => String(region.id) === String(instance.provinceId));
            if (!province || instance.lastProgressPeriod === period) return;
            instance.lastProgressPeriod = period;

            if (Number(instance.progress) < 100) {
                if (instance.pendingIssue) {
                    instance.status = 'delayed';
                    return;
                }
                if ((Number(instance.delayPeriodsRemaining) || 0) > 0) {
                    instance.delayPeriodsRemaining -= 1;
                    instance.status = 'delayed';
                    return;
                }
                const corruption = communityWorksClamp(game.politics?.corruption, 0, 100);
                const unrest = communityWorksClamp(province.unrest, 0, 100);
                const risk = 0.015 + corruption * 0.0004 + unrest * 0.00025;
                if (!instance.overrunOccurred && Math.random() < risk && Number(instance.progress) < 90) {
                    instance.overrunOccurred = true;
                    const oppositionRisk = unrest / Math.max(1, unrest + corruption);
                    const issueType = Math.random() < oppositionRisk ? 'opposition' : 'cost-overrun';
                    const extraCost = issueType === 'opposition'
                        ? 0.025
                        : communityWorksRound(Number(instance.initialCost) * (0.08 + corruption / 1000), 3);
                    instance.pendingIssue = { type: issueType, extraCost, createdPeriod: period };
                    instance.status = 'delayed';
                    log(issueType === 'opposition'
                        ? `Local organizers oppose the current plan for ${project.name} in ${province.name}; consultation or a delay is required.`
                        : `A cost overrun has delayed ${project.name} in ${province.name}; organizers must raise ${formatCampaignMoney(extraCost)} or accept a delay.`);
                    game.monthActions ||= [];
                    game.monthActions.push({
                        headline: `WORKS DELAYED: ${issueType === 'opposition' ? 'LOCAL OPPOSITION' : 'COST OVERRUN'} IN ${province.name.toUpperCase()}`,
                        lead: issueType === 'opposition'
                            ? `${project.name} needs consultation with local committees before work can continue.`
                            : `${project.name} needs additional materials. Fund the overrun or accept a two-month delay.`
                    });
                    return;
                }

                const factor = communityWorksConstructionFactor(province);
                const baseDuration = Math.max(1, Number(instance.baseDurationMonths) || 1);
                instance.progress = Math.min(100, communityWorksRound((Number(instance.progress) || 0) + 100 / baseDuration * factor, 2));
                instance.elapsedMonths = (Number(instance.elapsedMonths) || 0) + 1;
                instance.status = 'under-construction';
                if (instance.progress >= 100) applyCommunityWorksCompletion(project, instance, province);
                return;
            }

            if (!instance.effectsApplied) applyCommunityWorksCompletion(project, instance, province);
            if (maintenanceFunding < 0.98) {
                instance.status = 'underfunded';
                instance.serviceQuality = communityWorksClamp((Number(instance.serviceQuality) || 0) - (0.015 + (1 - maintenanceFunding) * 0.025), 0, 1);
                if (project.type === 'roads') {
                    province.infra = communityWorksClamp((Number(province.infra) || 0) - 0.12, 0, 100);
                    province.transportCostIndex = communityWorksClamp((Number(province.transportCostIndex) || 100) + 0.15, 50, 150);
                }
                if (project.type === 'clinics') province.healthAccess = communityWorksClamp((Number(province.healthAccess) || 0) - 0.16, 0, 100);
                if (project.type === 'schools') province.literacy = communityWorksClamp((Number(province.literacy) || 0) - 0.08, 0, 100);
                if (Number(instance.lastProgressPeriod.slice(5)) % 3 === 0) {
                    province.loyalty = communityWorksClamp((Number(province.loyalty) || 0) - 0.25, 0, 100);
                    log(`Underfunded community works in ${province.name} are losing service quality and local confidence.`);
                }
            } else {
                instance.status = 'maintained';
                instance.serviceQuality = communityWorksClamp((Number(instance.serviceQuality) || 0) + 0.008, 0, 1);
                if (project.type === 'schools') province.literacy = communityWorksClamp((Number(province.literacy) || 0) + 0.08 * instance.serviceQuality, 0, 100);
            }
        });
        project.active = (project.instances || []).some(instance => instance.status === 'under-construction' || instance.status === 'delayed');
        project.progress = project.instances?.length
            ? Math.round(project.instances.reduce((sum, instance) => sum + (Number(instance.progress) || 0), 0) / project.instances.length)
            : 0;
    });
}

function resolveCommunityWorksIssue(projectId, instanceId, response) {
    initializeCommunityWorks();
    const project = game.projects?.find(item => Number(item.id) === Number(projectId));
    const instance = project?.instances?.find(item => String(item.id) === String(instanceId));
    if (!project || !instance?.pendingIssue) return;
    const province = game.provinces?.find(region => String(region.id) === String(instance.provinceId));
    if (response === 'fund' || response === 'consult') {
        const extraCost = Number(instance.pendingIssue.extraCost) || 0;
        if (Number(game.realm.treasury) < extraCost) {
            log(`The overrun cannot be funded; ${formatCampaignMoney(extraCost)} is required.`);
            return;
        }
        game.realm.treasury = communityWorksRound(Number(game.realm.treasury) - extraCost, 4);
        instance.totalCost = communityWorksRound((Number(instance.totalCost) || 0) + extraCost, 3);
        if (response === 'consult' && province) {
            province.loyalty = communityWorksClamp((Number(province.loyalty) || 0) + 1, 0, 100);
            province.unrest = communityWorksClamp((Number(province.unrest) || 0) - 1, 0, 100);
            log(`Local consultation in ${province.name} costs ${formatCampaignMoney(extraCost)} and wins support for ${project.name}.`);
        } else {
            log(`Additional funds cover the ${formatCampaignMoney(extraCost)} overrun in ${province?.name || 'the district'}; construction resumes.`);
        }
    } else if (response === 'delay') {
        instance.delayMonths = (Number(instance.delayMonths) || 0) + 2;
        instance.delayPeriodsRemaining = (Number(instance.delayPeriodsRemaining) || 0) + 2;
        log(`Organizers accept a two-month delay for ${project.name} in ${province?.name || 'the district'} to avoid the overrun.`);
    } else {
        return;
    }
    instance.pendingIssue = null;
    instance.status = 'under-construction';
    updateUI();
}

function renderCommunityWorks(grid) {
    initializeCommunityWorks();
    if (!grid) return;
    const projectCards = (game.projects || []).filter(project => COMMUNITY_WORKS_CATALOG.some(definition => definition.id === Number(project.id)));
    grid.innerHTML = projectCards.map(project => {
        const available = getCommunityWorksAvailableProvinces(project);
        const selected = available.find(province => String(province.id) === String(project.selectedProvinceId)) || available[0] || null;
        if (selected) project.selectedProvinceId = selected.id;
        const estimate = selected ? getCommunityWorksEstimate(project, selected, project.selectedMode) : null;
        const effects = selected && estimate ? communityWorksExpectedEffects(project, selected, estimate) : [];
        const options = available.map(province => `<option value="${province.id}" ${selected && String(selected.id) === String(province.id) ? 'selected' : ''}>${province.name} — Infra ${Math.round(Number(province.infra) || 0)}, Dev ${Math.round(Number(province.dev) || 0)}</option>`).join('');
        const modeSelector = project.type === 'roads' ? `<label class="community-works-target-label" for="community-works-mode-${project.id}">Transport plan</label>
            <select id="community-works-mode-${project.id}" class="community-works-target" onchange="setCommunityWorksMode(${project.id}, this.value)">
                <option value="roads" ${estimate?.mode !== 'rail' ? 'selected' : ''}>Road repairs</option>
                <option value="rail" ${estimate?.mode === 'rail' ? 'selected' : ''}>Rail link upgrade</option>
            </select>` : '';
        const instances = (project.instances || []).map(instance => {
            const province = (game.provinces || []).find(region => String(region.id) === String(instance.provinceId));
            const name = province?.name || 'Unknown district';
            const status = instance.pendingIssue ? 'Delayed: decision needed' : {
                'under-construction': 'Under construction',
                maintained: 'Completed · maintained',
                underfunded: 'Underfunded · deteriorating',
                delayed: 'Delayed'
            }[instance.status] || 'Available';
            const progress = communityWorksClamp(instance.progress, 0, 100);
            const projectedMonths = Math.max(0, Math.ceil((100 - progress) / 100 * (Number(instance.baseDurationMonths) || 1) / Math.max(0.62, communityWorksConstructionFactor(province))) + (Number(instance.delayPeriodsRemaining) || 0));
            const issue = instance.pendingIssue ? `
                <div class="community-works-issue"><strong>${instance.pendingIssue.type === 'opposition' ? 'Local opposition' : 'Cost overrun'}:</strong> ${instance.pendingIssue.type === 'opposition' ? 'Consult local committees or accept a delay.' : `${formatCampaignMoney(instance.pendingIssue.extraCost)} is needed. Choose how to respond.`}</div>
                <div class="community-works-responses">
                    <button class="action-btn" onclick="resolveCommunityWorksIssue(${project.id}, '${instance.id}', '${instance.pendingIssue.type === 'opposition' ? 'consult' : 'fund'}')" ${Number(game.realm.treasury) < Number(instance.pendingIssue.extraCost) ? 'disabled' : ''}>${instance.pendingIssue.type === 'opposition' ? `Fund consultation (${formatCampaignMoney(instance.pendingIssue.extraCost)})` : `Fund overrun (${formatCampaignMoney(instance.pendingIssue.extraCost)})`}</button>
                    <button class="action-btn" onclick="resolveCommunityWorksIssue(${project.id}, '${instance.id}', 'delay')">Accept 2-month delay</button>
                </div>` : '';
            const quality = communityWorksClamp(instance.serviceQuality ?? 1, 0, 1);
            const resultText = instance.effectsApplied
                ? `Regional effects applied once. Service quality: ${Math.round(quality * 100)}%. ${status === 'Completed · maintained' ? `Annual maintenance ${formatCampaignMoney(instance.annualMaintenance || 0)}.` : ''}`
                : `Initial investment ${formatCampaignMoney(instance.totalCost || instance.initialCost || 0)}; estimated maintenance after completion ${formatCampaignMoney(instance.annualMaintenance || 0)}/year.`;
            return `<div class="community-works-instance">
                <div class="community-works-instance-heading"><strong>${name}</strong><span>${status}</span></div>
                <div class="progress-bar"><div class="progress-fill" style="width:${progress}%"></div></div>
                <div class="community-works-instance-meta">Progress ${Math.round(progress)}%${progress < 100 ? ` · about ${projectedMonths} months remaining` : ''} · Total invested ${formatCampaignMoney(instance.totalCost || instance.initialCost || 0)}</div>
                <div class="community-works-instance-meta">${resultText}</div>${issue}
            </div>`;
        }).join('');

        const canStart = Boolean(selected && estimate && Number(game.realm.treasury) >= estimate.cost);
        const availableMarkup = available.length
            ? `${modeSelector}<label class="community-works-target-label" for="community-works-target-${project.id}">Target district</label>
                <select id="community-works-target-${project.id}" class="community-works-target" onchange="setCommunityWorksTarget(${project.id}, this.value)">${options}</select>`
            : `${modeSelector}<div class="community-works-unavailable">Every suitable district already has this project or has reached its development cap.</div>`;
        const currentStatus = instances
            ? `${(project.instances || []).length} district investment${(project.instances || []).length === 1 ? '' : 's'} recorded`
            : 'Available — no investment started';
        const estimateMarkup = estimate ? `<div class="community-works-cost-grid">
            <div><span>Initial investment</span><strong>${formatCampaignMoney(estimate.cost)}</strong></div>
            <div><span>Annual maintenance</span><strong>${formatCampaignMoney(estimate.annualMaintenance)}/year</strong></div>
            <div><span>Construction</span><strong>~${estimate.durationMonths} months</strong></div>
            <div><span>Monthly upkeep</span><strong>${formatCampaignMoney(estimate.monthlyMaintenance)}/month</strong></div>
        </div>
        <div class="community-works-effects"><strong>Expected effects in ${selected.name}</strong><ul>${effects.map(effect => `<li>${effect}</li>`).join('')}</ul></div>
        <button class="action-btn community-works-start" onclick="startCommunityWorksProject(${project.id}, ${selected.id})" ${canStart ? '' : 'disabled'}>Approve investment (${formatCampaignMoney(estimate.cost)})</button>` : '';

        return `<article class="dash-card community-works-card">
            <h4>${project.name}</h4><p class="community-works-description">${project.desc}</p>
            <div class="community-works-current-status">Status: ${currentStatus}</div>
            ${availableMarkup}${estimateMarkup}${instances ? `<div class="community-works-instances"><strong>Project record</strong>${instances}</div>` : ''}
        </article>`;
    }).join('');
}
