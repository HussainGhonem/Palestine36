// gameState.js – Complete State Registry & Generational Population Engine Model

const game = {};
if (typeof window !== 'undefined') window.game = game;
if (typeof global !== 'undefined') global.game = game;
if (typeof module !== 'undefined') module.exports = game;

// A fresh campaign always starts from the same simple historical baseline.
game.date = new Date(1936, 3, 25);
game.speed = 0;
game.timer = null;
game.currentTab = 'family';
game.selectedProvinceId = 3;
game.monthActions = [];
game.totalMonthsPassed = 0;
game.gameOver = false;
game.technology = { military: 0, economic: 0, cultural: 0 };
game.delayedEffects = []; // Queue for second-order consequence cascades

// Config
game.config = {
    surveillanceSetupCost: 0.5,
    surveillanceMonthlyCost: 0.150,
    concessionCooldownMonths: 6,
    bondInterestRate: 0.042 // 4.2% annual interest on sovereign bonds
};

// Macro Realm Metrics
game.realm = {
    rulerId: 1,
    heirId: 2,
    treasury: 5.0,
    gdp: 82.4,
    approval: 48,
    legitimacy: 72,
    prestige: 890,
    stability: 64,
    inflation: 3.4,
    unemployment: 6.8,
    stress: 15,
    taxRate: 1.0,
    activePlot: null
};

function bindMetric(target, key, min = 0, max = 100) {
    if (!target || !key) return;
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    if (descriptor && descriptor.set) return;
    let value = Number(target[key]) || 0;
    value = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
    Object.defineProperty(target, key, {
        configurable: true,
        enumerable: true,
        get() { return value; },
        set(next) {
            const numeric = Number(next);
            value = Number.isFinite(numeric) ? Math.min(max, Math.max(min, numeric)) : min;
        }
    });
}

// Currency Engine (Vancurian Krona - KR)
game.currency = {
    code: "KR",
    usdExchange: 0.25,
    trend: "+0.2%",
    confidence: "Stable Sovereign Backing"
};

// Sovereign Reputation vs Prestige & Corruption Engine
game.realm.reputation = 65; // What people think of you
game.realm.fear = 30;       // How much elites/citizens fear you

game.corruptionSystem = {
    corruption: 28,        // 0-100 overall state corruption
    taxEfficiency: 82,    // % tax collected
    eliteCapture: 35,     // Corporate/oligarch hold over ministries
    governmentWaste: 20   // Wasteful spending
};

// Dynamic Scandal Engine
game.scandalEngine = {
    activeScandals: [] // [{ id, title, type, subjectId, truth, publicBelief, evidence, mediaIntensity, politicalImpact }]
};

// Detailed Sovereign Budget & Debt Engine
game.budget = {
    revenue: {
        corporateTax: 4.2,
        energyExports: 1.8,
        customsTariffs: 0.9,
        total: 6.9
    },
    expenditure: {
        military: 2.1,
        healthcare: 1.5,
        colonyHealthcare: 0,
        woundedCare: 0,
        infrastructure: 1.2,
        education: 0.8,
        administration: 0.5,
        debtServicing: 0.21,
        total: 6.31
    },
    sovereignDebt: 5.0,
    issuedBonds: 5.0
};
game.getSovereignDebtCeiling = function() {
    return Math.max(10, (Number(game.realm?.gdp) || 0) * 0.9);
};

game.economy = {
    industrialCapacity: 75
};

game.demographics = {
    adultWorkingAgeShare: 0.60,
    laborParticipationRate: 0.70,
    totalPopulation: 0,
    workingAgePopulation: 0,
    civilianWorkforce: 0,
    employedWorkforce: 0,
    mobilizationGrowthPenalty: 0
};

game.prisons = {
    capacity: 10000,
    militaryPrisoners: 0,
    revolutionaryPrisoners: 0,
    civilianPrisoners: 0,
    monthlyCostPerPrisoner: 0.00001,
    totalReleased: 0,
    characterRecords: []
};

game.economyPolicies = {
    devalued: false,
    monopolyTaxBreaks: []
};

// Constitutional Articles Engine
game.constitution = {
    headOfState: "Monarchic Supreme Executive",
    parliamentPower: "Limited Monarchical Veto",
    judiciaryIndependence: "Medium Independent Bench",
    pressFreedom: "Regulated State Oversight",
    emergencyPowers: "Sovereign Executive Decree",
    emergencyActive: false
};

// 6 Competing Great Houses
game.houses = [
    { id: "house_vance", name: "House Vance", type: "Royal Dynasty", headId: 1, wealth: 8.7, prestige: 1420, loyaltyToCrown: 100, status: "Active" },
    { id: "house_berezov", name: "House Berezov", type: "Industrial Oligarchs", headId: 8, wealth: 14.8, prestige: 890, loyaltyToCrown: 55, status: "Active" },
    { id: "house_qamar", name: "House Qamar", type: "Military Aristocracy", headId: 5, wealth: 6.2, prestige: 750, loyaltyToCrown: 82, status: "Active" },
    { id: "house_rashid", name: "House Al-Rashid", type: "Merchant Dynasty", headId: 7, wealth: 11.5, prestige: 680, loyaltyToCrown: 70, status: "Active" },
    { id: "house_northreach", name: "House Northreach", type: "Provincial Nobility", headId: 4, wealth: 4.5, prestige: 520, loyaltyToCrown: 48, status: "Active" },
    { id: "house_valerian", name: "House Valerian", type: "Foreign Aristocratic House", headId: 6, wealth: 9.1, prestige: 610, loyaltyToCrown: 60, status: "Active" }
];

game.characterBloodlines = {
    "Founders of Vancuria": { diplomacy: 1, stewardship: 1, prestigeRate: 0.005 },
    "Defenders of the Crown": { martial: 2, combat: 1 },
    "Saintly Line": { learning: 1, pietyRate: 0.01 }
};

// 8 Precise Life Stages Rules Engine
game.lifeStages = {
    INFANT: { name: "Infant", minAge: 0, maxAge: 5 },
    CHILD: { name: "Child", minAge: 6, maxAge: 12 },
    ADOLESCENT: { name: "Adolescent", minAge: 13, maxAge: 17 },
    YOUNG_ADULT: { name: "Young Adult", minAge: 18, maxAge: 24 },
    ADULT: { name: "Adult", minAge: 25, maxAge: 39 },
    MATURE: { name: "Mature", minAge: 40, maxAge: 59 },
    ELDER: { name: "Elder", minAge: 60, maxAge: 74 },
    ELDERLY: { name: "Elderly", minAge: 75, maxAge: 120 }
};

game.getLifeStage = function(age) {
    if (age <= 5) return "Infant";
    if (age <= 12) return "Child";
    if (age <= 17) return "Adolescent";
    if (age <= 24) return "Young Adult";
    if (age <= 39) return "Adult";
    if (age <= 59) return "Mature";
    if (age <= 74) return "Elder";
    return "Elderly";
};

// Deceased Historical Character Storage
if (!game.history) game.history = { timeline: [], legacyPoints: 0, events: [], deceasedCharacters: [], chronicle: [] };
if (!game.history.deceasedCharacters) game.history.deceasedCharacters = [];
if (!game.history.chronicle) game.history.chronicle = [];

// Military System with 6 Branches
game.military = {
    readiness: 105,
    modernization: 35,
    equipment: 60,
    manpower: 420000,
    reserves: 180000,
    mobilized: 0,
    deaths: 0,
    wounded: 0,
    woundedCohorts: [],
    medicalCapacity: 55,
    recruitmentRate: 3000,
    activeOperations: [],
    adultCivilianMobilized: 0,
    womenMobilized: 0,
    warHistory: [],
    completedCampaigns: [],
    warExhaustion: 8,
    navalPower: 35,
    armyPower: 70,
    procurementBudget: 0,
    procurementHistory: [],
    procurementPrograms: [],
    coupRisk: 8,
    officerConspiracy: 38,
    branches: [
        { id: "army", name: "Royal Army", readiness: 74, commanderId: 5, budget: 0.8 },
        { id: "navy", name: "Sovereign Navy", readiness: 61, commanderId: 7, budget: 0.5 },
        { id: "airforce", name: "Air Force", readiness: 83, commanderId: 2, budget: 0.4 },
        { id: "missiles", name: "Strategic Missiles", readiness: 42, commanderId: 5, budget: 0.2 },
        { id: "cyber", name: "Cyber Warfare Command", readiness: 76, commanderId: 6, budget: 0.15 },
        { id: "space", name: "Orbital Space Force", readiness: 18, commanderId: 8, budget: 0.05 }
    ]
};

// Politics & Parliament Engine
game.politics = {
    parliamentSupport: 54,
    parliamentaryTrust: 65, // 0-100: Trust in Crown & Executive
    opposition: 31,
    corruption: 28,
    authoritarianism: 42,
    activeBill: null,
    nextElectionYear: game.date.getFullYear() + 4
};

// Succession Registry & Laws Engine (Tasks 8 & 9)
game.succession = {
    law: "Absolute Primogeniture", // "Absolute Primogeniture", "Male Preference", "Male Only", "Elective Monarchy", "Parliamentary Succession", "Dynastic Selection", "Military Succession"
    registry: [] // [{ rank, characterId, name, claimStrength, legitimacy, politicalSupport, militarySupport, popularSupport }]
};

game.succession.laws = [
    "Absolute Primogeniture",
    "Male Preference",
    "Male Only",
    "Ultimogeniture",
    "Gavelkind",
    "Elective Monarchy",
    "Parliamentary Succession",
    "Dynastic Selection",
    "Military Succession"
];

game.updateSuccessionRegistry = function() {
    if (!Array.isArray(game.characters)) return;

    const rulerId = game.dynasty?.headId || game.realm?.rulerId || 1;
    const ruler = game.characters.find(c => c.id === rulerId);
    const familyId = ruler?.houseId || game.houses?.[0]?.id;
    let candidates = game.characters.filter(c =>
        c.id !== rulerId &&
        c.houseId === familyId &&
        c.type === "family" &&
        !game.isCharacterDeceased(c)
    );
    const law = game.succession.law || "Absolute Primogeniture";
    if (law === "Male Only") candidates = candidates.filter(c => c.gender === "Male");
    if (!candidates.some(candidate => candidate.id === game.succession.designatedHeirId)) {
        game.succession.designatedHeirId = null;
    }

    const buildLineageOrder = () => {
        const order = [];
        const visited = new Set();
        const visit = parent => {
            const children = game.characters
                .filter(c => c.parentId === parent.id || c.motherId === parent.id)
                .sort((a, b) => (b.age || 0) - (a.age || 0));
            children.forEach(child => {
                if (visited.has(child.id)) return;
                visited.add(child.id);
                order.push(child);
                visit(child);
            });
        };
        if (ruler) visit(ruler);
        return order;
    };
    const primogenitureOrder = buildLineageOrder();
    const lineageIndex = new Map(primogenitureOrder.map((c, i) => [c.id, i]));

    candidates.sort((a, b) => {
        if (game.succession.designatedHeirId) {
            if (a.id === game.succession.designatedHeirId && b.id !== game.succession.designatedHeirId) return -1;
            if (b.id === game.succession.designatedHeirId && a.id !== game.succession.designatedHeirId) return 1;
        }
        if (law === "Male Preference") {
            if (a.gender === "Male" && b.gender !== "Male") return -1;
            if (a.gender !== "Male" && b.gender === "Male") return 1;
        } else if (law === "Military Succession") {
            return (b.militarySupport || 0) + (b.stats?.martial || 0) - (a.militarySupport || 0) - (a.stats?.martial || 0);
        } else if (law === "Parliamentary Succession") {
            return (b.publicSupport || 0) + (b.stats?.diplomacy || 0) - (a.publicSupport || 0) - (a.stats?.diplomacy || 0);
        } else if (law === "Elective Monarchy") {
            const score = c => (c.publicSupport || 0) + (c.aristocraticSupport || 0) + (c.militarySupport || 0) + (c.opinion || 0) + (c.claimStrength || 0);
            return score(b) - score(a);
        } else if (law === "Ultimogeniture") {
            return (a.age || 0) - (b.age || 0);
        } else if (law === "Absolute Primogeniture" || law === "Primogeniture") {
            const aIndex = lineageIndex.get(a.id);
            const bIndex = lineageIndex.get(b.id);
            if (aIndex !== undefined || bIndex !== undefined) return (aIndex ?? Infinity) - (bIndex ?? Infinity);
        } else if (law === "Gavelkind") {
            if ((b.claimStrength || 0) !== (a.claimStrength || 0)) return (b.claimStrength || 0) - (a.claimStrength || 0);
            return (b.age || 0) - (a.age || 0);
        }
        if ((b.claimStrength || 0) !== (a.claimStrength || 0)) {
            return (b.claimStrength || 0) - (a.claimStrength || 0);
        }
        return (b.age || 0) - (a.age || 0);
    });

    game.succession.registry = candidates.slice(0, 5).map((c, idx) => ({
        rank: idx + 1,
        characterId: c.id,
        name: c.name,
        role: c.role,
        gender: c.gender,
        age: c.age,
        claimStrength: c.claimStrength || 50,
        legitimacy: c.dynasticLoyalty || 70,
        militarySupport: c.militarySupport || 40,
        publicSupport: c.publicSupport || 40
    }));

    if (game.succession.registry.length > 0) {
        game.dynasty.heirId = game.succession.registry[0].characterId;
        game.realm.heirId = game.dynasty.heirId;
    } else {
        game.succession.designatedHeirId = null;
        game.dynasty.heirId = null;
        game.realm.heirId = null;
    }
};

// Political Parties with 5-Axis Ideology Vectors
game.parties = [
    {
        id: "rcp", name: "Royal Conservative Party", seats: 34, popularity: 38, leaderId: 5, stance: "Pro-Crown",
        ideology: { economic: 30, authoritarian: 40, traditional: 45, nationalist: 35, centralized: 30 }
    },
    {
        id: "ndp", name: "National Development Party", seats: 28, popularity: 30, leaderId: 8, stance: "Industrial",
        ideology: { economic: 45, authoritarian: 10, traditional: -10, nationalist: 15, centralized: 10 }
    },
    {
        id: "rc",  name: "Reform Coalition", seats: 20, popularity: 22, leaderId: 7, stance: "Moderate",
        ideology: { economic: -15, authoritarian: -35, traditional: -30, nationalist: -25, centralized: -20 }
    },
    {
        id: "wa",  name: "Workers' Alliance", seats: 12, popularity: 15, leaderId: 3, stance: "Left",
        ideology: { economic: -45, authoritarian: -10, traditional: -20, nationalist: -15, centralized: 15 }
    },
    {
        id: "rf",  name: "Republican Front", seats: 6, popularity: 8, leaderId: 4, stance: "Anti-Crown",
        ideology: { economic: -30, authoritarian: -50, traditional: -40, nationalist: -35, centralized: -40 }
    }
];

// Regime Stability
game.regime = {
    revolutionaryPressure: 14,
    stability: 64
};

game.bindStateMetrics = function() {
    bindMetric(game.realm, 'approval', 0, 100);
    bindMetric(game.realm, 'legitimacy', 0, 100);
    bindMetric(game.realm, 'stability', 0, 100);
    if (game.regime) bindMetric(game.regime, 'revolutionaryPressure', 0, 100);
    if (game.revolution) {
        bindMetric(game.revolution, 'organization', 0, 100);
        bindMetric(game.revolution, 'popularSupport', 0, 100);
        bindMetric(game.revolution, 'armedSupport', 0, 100);
        bindMetric(game.revolution, 'revolutionaryLegitimacy', 0, 100);
        bindMetric(game.revolution, 'governmentResponse', 0, 100);
        bindMetric(game.revolution, 'fervor', 0, 100);
    }
    if (typeof game.sanitizeState === 'function') game.sanitizeState();
    return game;
};

// ─── REVOLUTIONARY STATE MACHINE ──────────────────────────────────────────────
// Stages: dormant → agitation → organization → unrest → insurrection → revolution → civil_war → new_regime
game.revolution = {
    active: false,
    stage: "dormant",       // current stage string
    fervor: 0,              // mirrors revolutionaryPressure at activation
    organization: 0,        // 0-100: how coordinated the movement is
    popularSupport: 0,      // 0-100: civilian sympathy
    armedSupport: 0,        // 0-100: armed militia / defected soldiers
    revolutionaryLegitimacy: 0, // 0-100: perceived moral right to govern
    governmentResponse: 0,  // 0-100: repression / concession score

    leaders: [],            // array of character IDs
    organizations: [],      // [{id, name, ideology, support, organization, armedCells, discovered}]
    cells: [],              // [{id, province, strength, support, secrecy, armed}]
    eventHistory: [],       // ids of revolution events already fired
    activeChains: [],       // ids of currently running event chains
    cooldown: 0,            // months until next crisis event is allowed

    monthsActive: 0,
    capitalControlled: false,
    civilWar: false,
    armedManpower: 0,
    woundedRebels: 0,
    rebelDeaths: 0,
    rebelWounded: 0,
    governmentDeaths: 0,
    governmentWounded: 0,
    clashes: 0,
    governmentCaptives: 0,
    rebelCaptives: 0,
    deaths: 0,
    revolutionSucceeded: false,
    crushed: false
};

// Political and social constituencies
game.factions = [
    { id: 1, name: "Industrial Oligarchs", loyalty: 72, power: 85, demands: "Low corporate tax & energy subsidies", underSurveillance: false },
    { id: 2, name: "Military High Command", loyalty: 88, power: 90, demands: "Increased defense procurement & border security", underSurveillance: false },
    { id: 3, name: "Parliamentary Reformists", loyalty: 45, power: 60, demands: "Constitutional oversight & free press", underSurveillance: false },
    { id: 4, name: "Labor Unions & Workers", loyalty: 52, power: 55, demands: "Higher minimum wage & price caps", underSurveillance: false }
];

game.factionCooldowns = {};

// Political Parties
game.parties = [
    { id: "rcp", name: "Royal Conservative Party", seats: 34, popularity: 38, ideology: "Monarchist / Military", leaderId: 5, stance: "Pro-Crown" },
    { id: "ndp", name: "National Development Party", seats: 28, popularity: 30, ideology: "Technocratic Capitalism", leaderId: 8, stance: "Industrial" },
    { id: "rc",  name: "Reform Coalition", seats: 20, popularity: 22, ideology: "Civil Liberties & Transparency", leaderId: 7, stance: "Moderate" },
    { id: "wa",  name: "Workers' Alliance", seats: 12, popularity: 15, ideology: "Unions & Welfare", leaderId: 3, stance: "Left" },
    { id: "rf",  name: "Republican Front", seats: 6, popularity: 8, ideology: "Abolish Monarchy", leaderId: 4, stance: "Anti-Crown" }
];

// Demographic Sectors
game.demographics = [
    { id: "workers", name: "Industrial Workers", pop: 3.4, approval: 44, weight: 22, demand: "Public healthcare & wage subsidies" },
    { id: "farmers", name: "Agrarian Farmers", pop: 2.1, approval: 68, weight: 15, demand: "Agricultural diesel subsidies" },
    { id: "urban",   name: "Urban Professionals", pop: 4.8, approval: 52, weight: 25, demand: "Free press & tech investment" },
    { id: "youth",   name: "Students & Youth", pop: 1.9, approval: 39, weight: 10, demand: "University funding & democratic reform" },
    { id: "military",name: "Military Families", pop: 1.2, approval: 82, weight: 14, demand: "Defense procurement & border defense" },
    { id: "elite",   name: "Business Elite & Oligarchs", pop: 0.1, approval: 74, weight: 14, demand: "Low corporate tax & privatization" }
];

// 5 Powerful Mega-Corporations & Oligarchs
game.corporations = [
    { id: "veg", name: "Vance Energy Group", ceoId: 8, valuation: 18.4, influence: 85, militia: "Medium Private Guard", sector: "Oil & Natural Gas" },
    { id: "nsteel", name: "Northreach Heavy Steel", ceoId: 4, valuation: 12.1, influence: 70, militia: "Industrial Security", sector: "Metallurgy & Construction" },
    { id: "vtech", name: "Vancuria Tech Systems", ceoId: 7, valuation: 22.5, influence: 75, militia: "Cyber Defense", sector: "AI & Microchips" },
    { id: "rmaritime", name: "Royal Maritime Shipping", ceoId: 3, valuation: 9.8, influence: 60, militia: "Port Customs Guard", sector: "Logistics & Ports" },
    { id: "helios", name: "Helios Aerospace & Defense", ceoId: 5, valuation: 15.2, influence: 88, militia: "Elite Air Defense", sector: "Defense Procurement" }
];

// Strategic Commodity Markets
game.commodities = [
    { id: "oil", name: "Crude Oil", price: 78.5, unit: "bbl", trend: "+1.2%", playerOutput: "Medium" },
    { id: "gas", name: "Natural Gas", price: 4.20, unit: "MMBtu", trend: "+3.4%", playerOutput: "High" },
    { id: "steel", name: "Heavy Steel", price: 620.0, unit: "ton", trend: "-0.5%", playerOutput: "Very High" },
    { id: "grain", name: "Grain Yields", price: 240.0, unit: "ton", trend: "+0.8%", playerOutput: "High" },
    { id: "semis", name: "AI Chips & Tech", price: 1250.0, unit: "unit", trend: "+5.1%", playerOutput: "Medium" }
];

// Foreign Powers
game.diplomacy = {
    powers: [
        {
            id: "belvar",
            name: "Belvar Republic",
            leader: "President Amira Qadir",
            stance: "Regional Rival",
            population: 18.6,
            militaryStrength: 66,
            colonialResource: "Ports, timber, and grain",
            relations: 15,
            trade: 2.4,
            defensePact: false,
            militaryAccess: false,
            economicAgreement: false,
            embargo: false,
            boycotted: false,
            war: false,
            borderTension: 28,
            sanctions: 0
        },
        {
            id: "orlov",
            name: "Orlov Empire",
            leader: "Emperor Orlov IV",
            stance: "Conservative Ally",
            population: 42.3,
            militaryStrength: 82,
            colonialResource: "Timber, iron, and rail corridors",
            relations: 65,
            trade: 4.1,
            defensePact: true,
            militaryAccess: true,
            economicAgreement: true,
            embargo: false,
            boycotted: false,
            war: false,
            borderTension: 8,
            sanctions: 0
        },
        {
            id: "qamar",
            name: "Qamar Sultanate",
            leader: "Sultan Tariq",
            stance: "Energy Partner",
            population: 15.8,
            militaryStrength: 57,
            colonialResource: "Oil, natural gas, and ports",
            relations: 50,
            trade: 3.8,
            defensePact: false,
            militaryAccess: false,
            economicAgreement: true,
            embargo: false,
            boycotted: false,
            war: false,
            borderTension: 12,
            sanctions: 0
        },
        {
            id: "norland",
            name: "Norland Coalition",
            leader: "Chancellor Lindqvist",
            stance: "Reformist Observer",
            population: 31.2,
            militaryStrength: 74,
            colonialResource: "Deepwater ports and industrial capacity",
            relations: -20,
            trade: 1.2,
            defensePact: false,
            militaryAccess: false,
            economicAgreement: false,
            embargo: false,
            boycotted: false,
            war: false,
            borderTension: 34,
            sanctions: 0
        }
    ]
};

// Intelligence Directorate
game.intelligence = {
    capability: 61,
    domesticControl: 35,
    foreignNetwork: 27
};

// Dynasty & Cadet Branches
game.dynasty = {
    name: "House Vance",
    headId: 1,
    heirId: 2,
    prestige: 1420,
    wealth: 8.7, // Billions
    publicFavor: 61,
    influence: 74,
    successionSecurity: 83,
    reputation: "Strong but Arrogant",
    branches: [
        { id: "main", name: "Main Branch", headId: 1, seats: ["Capital Citadel"], loyalty: 100, ambition: "Maintain Throne" },
        { id: "vance_north", name: "Vance-Northreach", headId: 4, seats: ["North Energy Basin"], loyalty: 52, ambition: "Regional Autonomy" },
        { id: "vance_iron", name: "Vance-Iron Coast", headId: 5, seats: ["Iron Coast"], loyalty: 88, ambition: "Defense Command Supremacy" },
        { id: "vance_qamar", name: "Vance-Qamar", headId: 3, seats: ["Foreign Diplomatic Envoy"], loyalty: 74, ambition: "International Alliance" }
    ]
};

// Intelligence System (Clean initial state - no unexplained cases/rumors at start)
game.intelligenceSystem = {
    agency: "Directorate of National Security",
    domestic: 72,
    foreign: 48,
    cyber: 81,
    counterIntel: 64,
    activeWiretaps: new Set(),
    discoveredSecrets: new Set(),
    rumors: [],
    cases: []
};

// Relationships – key: "fromId_toId"
game.relationships = {};
game.getRelation = function(fromId, toId) {
    const key = `${fromId}_${toId}`;
    return game.relationships[key] || { value: 0, type: "Neutral", alliance: false };
};
game.setRelation = function(fromId, toId, value, type, alliance = false) {
    game.relationships[`${fromId}_${toId}`] = { value, type, alliance };
};

game.clampMetric = function(value, min = 0, max = 100) {
    const num = Number(value);
    if (!isFinite(num)) return min;
    return Math.min(max, Math.max(min, num));
};

game.getDeployableMilitaryManpower = function() {
    const military = game.military || {};
    const committed = (military.activeOperations || []).reduce(
        (total, operation) => total + Math.max(0, Number(operation.manpowerCost) || 0),
        0
    );
    return Math.max(
        0,
        (Number(military.manpower) || 0) -
        (Number(military.wounded) || 0) -
        committed
    );
};

game.normalizeCharacterGender = function(character) {
    if (!character) return "Unknown";
    const role = String(character.role || "").toLowerCase();
    const feminineTitle = /\b(wife|queen|duchess|mother|princess|lady|female)\b/.test(role);
    const masculineTitle = /\b(husband|king|duke|father|prince|lord|male)\b/.test(role);
    const spouse = Array.isArray(game.characters) && character.spouseId
        ? game.characters.find(candidate => candidate.id === character.spouseId)
        : null;
    const spouseRole = String(spouse?.role || "").toLowerCase();
    const spouseIsKing = /\b(king|duke|prince|lord|husband|male)\b/.test(spouseRole);
    const spouseIsQueen = /\b(queen|duchess|princess|lady|wife|female)\b/.test(spouseRole);
    if (feminineTitle || (spouseIsKing && !spouseIsQueen)) character.gender = "Female";
    else if (masculineTitle || (spouseIsQueen && !spouseIsKing)) character.gender = "Male";
    else if (character.gender !== "Male" && character.gender !== "Female") character.gender = "Unknown";
    return character.gender;
};

game.isCharacterDeceased = function(character) {
    if (!character) return true;
    const status = String(character.status || "").trim().toLowerCase();
    return status === "deceased" || status === "dead" || status === "died" || Boolean(character.deathDate);
};

game.sanitizeState = function() {
    if (!game.realm) game.realm = {};
    if (!game.politics) game.politics = {};
    if (!game.regime) game.regime = {};
    if (!game.revolution) game.revolution = {};
    if (!game.military) game.military = {};
    if (!Array.isArray(game.colonies)) game.colonies = [];
    if (!game.demographics) game.demographics = {};
    if (!game.prisons) game.prisons = {};
    game.prisons.capacity = Math.max(0, Number(game.prisons.capacity) || 10000);
    game.prisons.militaryPrisoners = Math.max(0, Number(game.prisons.militaryPrisoners) || 0);
    game.prisons.revolutionaryPrisoners = Math.max(0, Number(game.prisons.revolutionaryPrisoners) || 0);
    game.prisons.civilianPrisoners = Math.max(0, Number(game.prisons.civilianPrisoners) || 0);
    game.prisons.monthlyCostPerPrisoner = Math.max(0, Number(game.prisons.monthlyCostPerPrisoner) || 0.00001);
    game.prisons.totalReleased = Math.max(0, Number(game.prisons.totalReleased) || 0);
    game.prisons.characterRecords ||= [];
    game.demographics.adultWorkingAgeShare = Math.max(0, Math.min(1, Number(game.demographics.adultWorkingAgeShare) || 0.60));
    game.demographics.laborParticipationRate = Math.max(0, Math.min(1, Number(game.demographics.laborParticipationRate) || 0.70));
    game.economy ||= {};
    game.economy.industrialCapacity = game.clampMetric(game.economy.industrialCapacity, 0, 100);
    game.technology ||= { military: 0, economic: 0, cultural: 0 };
    ["military", "economic", "cultural"].forEach(field => {
        game.technology[field] = Math.max(0, Number(game.technology[field]) || 0);
    });
    game.succession ||= { law: "Absolute Primogeniture", registry: [] };
    game.succession.law ||= "Absolute Primogeniture";
    game.succession.laws ||= [
        "Absolute Primogeniture", "Male Preference", "Male Only", "Ultimogeniture",
        "Gavelkind", "Elective Monarchy", "Parliamentary Succession", "Dynastic Selection", "Military Succession"
    ];
    game.succession.registry ||= [];
    game.marriageProposals ||= [];
    game.betrothedCouples ||= [];
    if (Array.isArray(game.characters)) game.characters.forEach(character => {
        game.normalizeCharacterGender(character);
        game.initializeCharacterProfile?.(character);
    });
    game.military.modernization = game.clampMetric(game.military.modernization, 0, 100);
    game.military.equipment = game.clampMetric(game.military.equipment, 0, 100);
    game.military.airPower = game.clampMetric(game.military.airPower, 0, 100);
    game.military.navalPower = game.clampMetric(game.military.navalPower, 0, 100);
    game.military.armyPower = game.clampMetric(game.military.armyPower, 0, 100);
    game.military.procurementHistory ||= [];
    game.military.procurementPrograms ||= [];
    game.military.activeOperations ||= [];
    game.military.recurringCityStrikes ||= {};
    game.military.recurringCityStrikeWaiting ||= {};
    game.military.warHistory ||= [];
    game.military.completedCampaigns ||= [];
    game.military.manpower = Math.max(0, Number(game.military.manpower) || 0);
    game.military.adultCivilianMobilized = Math.max(0, Number(game.military.adultCivilianMobilized) || 0);
    game.military.womenMobilized = Math.max(0, Number(game.military.womenMobilized) || 0);
    game.military.reserves = Math.max(0, Number(game.military.reserves) || 0);
    game.military.mobilized = Math.max(0, Number(game.military.mobilized) || 0);
    game.military.deaths = Math.max(0, Number(game.military.deaths) || 0);
    game.military.wounded = Math.max(0, Number(game.military.wounded) || 0);
    game.military.woundedCohorts = Array.isArray(game.military.woundedCohorts)
        ? game.military.woundedCohorts
            .map(cohort => ({
                count: Math.max(0, Math.floor(Number(cohort?.count) || 0)),
                monthsWounded: Math.max(0, Math.floor(Number(cohort?.monthsWounded) || 0))
            }))
            .filter(cohort => cohort.count > 0)
        : [];
    const recordedWounded = game.military.woundedCohorts.reduce((total, cohort) => total + cohort.count, 0);
    const woundedTotal = Math.min(game.military.manpower, Math.max(game.military.wounded, recordedWounded));
    if (woundedTotal > recordedWounded) {
        game.military.woundedCohorts.push({ count: woundedTotal - recordedWounded, monthsWounded: 0 });
    } else if (recordedWounded > woundedTotal) {
        let excess = recordedWounded - woundedTotal;
        game.military.woundedCohorts.sort((a, b) => a.monthsWounded - b.monthsWounded);
        for (const cohort of game.military.woundedCohorts) {
            const removed = Math.min(excess, cohort.count);
            cohort.count -= removed;
            excess -= removed;
            if (!excess) break;
        }
        game.military.woundedCohorts = game.military.woundedCohorts.filter(cohort => cohort.count > 0);
    }
    game.military.wounded = woundedTotal;
    game.military.medicalCapacity = game.clampMetric(game.military.medicalCapacity, 0, 100);
    game.military.recruitmentRate = Math.max(0, Number(game.military.recruitmentRate) || 0);

    game.realm.approval = game.clampMetric(game.realm.approval, 0, 100);
    game.realm.legitimacy = game.clampMetric(game.realm.legitimacy, 0, 100);
    game.realm.stability = game.clampMetric(game.realm.stability, 0, 100);
    game.realm.treasury = Math.max(0, Number(game.realm.treasury) || 0);
    game.realm.prestige = Number(game.realm.prestige) || 0;

    game.updateNationalPopulationMetrics();

    game.politics.parliamentSupport = game.clampMetric(game.politics.parliamentSupport, 0, 100);
    game.politics.opposition = game.clampMetric(game.politics.opposition, 0, 100);
    game.politics.corruption = game.clampMetric(game.politics.corruption, 0, 100);
    game.politics.authoritarianism = game.clampMetric(game.politics.authoritarianism, 0, 100);

    game.regime.revolutionaryPressure = game.clampMetric(game.regime.revolutionaryPressure, 0, 100);

    game.revolution.organization = game.clampMetric(game.revolution.organization, 0, 100);
    game.revolution.popularSupport = game.clampMetric(game.revolution.popularSupport, 0, 100);
    game.revolution.armedSupport = game.clampMetric(game.revolution.armedSupport, 0, 100);
    game.revolution.revolutionaryLegitimacy = game.clampMetric(game.revolution.revolutionaryLegitimacy, 0, 100);
    game.revolution.governmentResponse = game.clampMetric(game.revolution.governmentResponse, 0, 100);
    game.revolution.fervor = game.clampMetric(game.revolution.fervor, 0, 100);

    return game;
};

game.updateNationalPopulationMetrics = function() {
    if (!game.demographics) game.demographics = {};
    const provincePopulation = (game.provinces || []).reduce((total, province) => total + Math.max(0, Number(province.population) || 0), 0);
    const colonialPopulation = (game.colonies || []).reduce((total, colony) => total + Math.max(0, Number(colony.population) || 0), 0);
    const militaryDeaths = Math.max(0, Number(game.military?.deaths) || 0);
    const rebelDeaths = Math.max(0, Number(game.revolution?.deaths) || 0);
    const totalPopulation = Math.max(0, provincePopulation + colonialPopulation - (militaryDeaths + rebelDeaths) / 1000000);
    const adultShare = Math.max(0, Math.min(1, Number(game.demographics.adultWorkingAgeShare) || 0.60));
    const participation = Math.max(0, Math.min(1, Number(game.demographics.laborParticipationRate) || 0.70));
    const workingAgePopulation = totalPopulation * adultShare;
    const laborForce = workingAgePopulation * participation;
    const woundedMilitary = Math.max(0, Number(game.military?.wounded) || 0);
    const militaryPersonnel = Math.max(0, Number(game.military?.manpower) || 0) / 1000000;
    const deceasedMilitaryPersonnel = militaryDeaths / 1000000;
    const revolutionaryForces = Math.max(0, Number(game.revolution?.armedManpower) || 0);
    const prisonWorkforce = Math.max(0, Number(game.prisons?.militaryPrisoners) || 0) +
        Math.max(0, Number(game.prisons?.revolutionaryPrisoners) || 0) +
        Math.max(0, Number(game.prisons?.civilianPrisoners) || 0);
    const civilianWorkforce = Math.max(0, laborForce - militaryPersonnel - deceasedMilitaryPersonnel - revolutionaryForces / 1000000 - prisonWorkforce / 1000000);
    const unemployment = Math.max(0, Math.min(100, Number(game.realm?.unemployment) || 0));
    const workforceRatio = laborForce > 0 ? civilianWorkforce / laborForce : 0;
    game.demographics.totalPopulation = totalPopulation;
    game.demographics.workingAgePopulation = workingAgePopulation;
    game.demographics.laborForce = laborForce;
    game.demographics.militaryPersonnel = militaryPersonnel;
    game.demographics.deceasedMilitaryPersonnel = deceasedMilitaryPersonnel;
    game.demographics.revolutionaryForces = revolutionaryForces / 1000000;
    game.demographics.imprisonedCivilianWorkforce = prisonWorkforce / 1000000;
    game.demographics.availableMilitaryPersonnel = Math.max(0, (Number(game.military?.manpower) || 0) - woundedMilitary) / 1000000;
    game.demographics.woundedPersonnel = woundedMilitary / 1000000;
    game.demographics.civilianWorkforce = civilianWorkforce;
    game.demographics.employedWorkforce = civilianWorkforce * (1 - unemployment / 100);
    game.demographics.mobilizationGrowthPenalty = Math.min(0.015, Math.max(0, 0.96 - workforceRatio) * 0.05);
    return game.demographics;
};

game.adjustMetric = function(target, key, delta, min = 0, max = 100) {
    if (!target || !key) return null;
    const current = Number(target[key]) || 0;
    const next = Number(delta) || 0;
    target[key] = game.clampMetric(current + next, min, max);
    return target[key];
};

game.adjustLegitimacy = function(delta) {
    if (!game.realm) game.realm = {};
    return game.adjustMetric(game.realm, 'legitimacy', delta, 0, 100);
};

game.scheduleDelayedEffect = function(delayMonths, title, triggerFn) {
    if (!Array.isArray(game.delayedEffects)) game.delayedEffects = [];
    game.delayedEffects.push({
        executeAtMonth: (game.totalMonthsPassed || 0) + delayMonths,
        title,
        act: triggerFn
    });
};

game.triggerCascade = function(actionType, targetName) {
    // 1 Month later
    game.scheduleDelayedEffect(1, `${actionType}: Media & Popular Backlash`, () => {
        game.politics.opposition = Math.min(100, game.politics.opposition + 5);
        game.realm.approval = Math.max(0, game.realm.approval - 4);
        log(`SECOND-ORDER CONSEQUENCE (1 Month): Popular opposition grows following ${actionType} against ${targetName || 'opposition'}.`);
        game.monthActions.push({
            headline: `OUTCRYS OVER ${actionType.toUpperCase()}`,
            lead: `Independent press and student groups condemned the state's actions regarding ${targetName || 'recent events'}.`
        });
    });

    // 3 Months later
    game.scheduleDelayedEffect(3, `${actionType}: Protest Movement Forms`, () => {
        game.regime.revolutionaryPressure = Math.min(100, game.regime.revolutionaryPressure + 8);
        game.realm.stability = Math.max(0, game.realm.stability - 6);
        log(`SECOND-ORDER CONSEQUENCE (3 Months): Organized protest movement formed in response to ${actionType}.`);
    });

    // 6 Months later
    game.scheduleDelayedEffect(6, `${actionType}: Parliamentary Inquiry`, () => {
        game.politics.parliamentaryTrust = Math.max(0, (game.politics.parliamentaryTrust || 50) - 10);
        log(`SECOND-ORDER CONSEQUENCE (6 Months): Parliament introduced an emergency oversight bill questioning sovereign authority.`);
    });

    // 12 Months later
    game.scheduleDelayedEffect(12, `${actionType}: Military High Command Review`, () => {
        game.military.officerConspiracy = Math.min(100, (game.military.officerConspiracy || 30) + 6);
        log(`SECOND-ORDER CONSEQUENCE (12 Months): Garrison commanders begin secretly debating state stability.`);
    });
};

game.bindStateMetrics();

game.improveRelation = function(fromId, toId, amount) {
    const rel = game.getRelation(fromId, toId);
    rel.value = Math.min(100, rel.value + amount);
    if (rel.type === "Neutral" && rel.value > 20) rel.type = "Friendship";
    if (rel.value > 60 && !rel.alliance) rel.type = "Loyalty";
    game.setRelation(fromId, toId, rel.value, rel.type, rel.alliance);
    return rel;
};

game.worsenRelation = function(fromId, toId, amount) {
    const rel = game.getRelation(fromId, toId);
    rel.value = Math.max(-100, rel.value - amount);
    if (rel.type === "Neutral" && rel.value < -20) rel.type = "Rivalry";
    if (rel.value < -60) rel.type = "Hatred";
    game.setRelation(fromId, toId, rel.value, rel.type, rel.alliance);
    return rel;
};

game.formAlliance = function(fromId, toId) {
    const rel = game.getRelation(fromId, toId);
    rel.alliance = true;
    rel.type = "Political Alliance";
    game.setRelation(fromId, toId, rel.value, rel.type, rel.alliance);
    return rel;
};

game.breakAlliance = function(fromId, toId) {
    const rel = game.getRelation(fromId, toId);
    rel.alliance = false;
    if (rel.value > 40) rel.type = "Friendship";
    else rel.type = "Neutral";
    game.setRelation(fromId, toId, rel.value, rel.type, rel.alliance);
    return rel;
};

game.getSpouse = function(characterOrId) {
    const c = typeof characterOrId === "object" ? characterOrId : game.characters.find(ch => ch.id === characterOrId);
    if (!c) return null;

    if (c.spouseId) {
        const spouse = game.characters.find(ch => ch.id === c.spouseId && ch.status !== "Deceased");
        if (spouse) return spouse;
    }

    const reverse = game.characters.find(ch => ch.id !== c.id && ch.spouseId === c.id && ch.status !== "Deceased");
    if (reverse) return reverse;
    return null;
};

game.setSpouse = function(character, spouse, marriageType = "patrilineal") {
    if (!character || !spouse || character.id === spouse.id) return;
    character.married = true;
    character.spouseId = spouse.id;
    character.marriageType = marriageType;
    spouse.married = true;
    spouse.spouseId = character.id;
    spouse.marriageType = marriageType;
    return { character, spouse };
};

// 8 Provinces
game.provinces = [
    { id: 1, name: "North Energy Basin", population: 2.8, dev: 62, wealth: 68, loyalty: 70, unrest: 14,
        industry: 75, resource: "Natural Gas & Hydro", governorId: 4, infra: 70, separatism: 25,
        hasGarrison: false, actionTakenThisMonth: false },
    { id: 2, name: "East Trade Corridor", population: 3.9, dev: 78, wealth: 85, loyalty: 58, unrest: 22,
        industry: 80, resource: "Commercial Ports", governorId: 7, infra: 85, separatism: 15,
        hasGarrison: false, actionTakenThisMonth: false },
    { id: 3, name: "Capital Citadel", population: 6.4, dev: 92, wealth: 95, loyalty: 82, unrest: 8,
        industry: 90, resource: "Financial Tech", governorId: 5, infra: 95, separatism: 5,
        hasGarrison: false, actionTakenThisMonth: false },
    { id: 4, name: "Iron Coast", population: 4.2, dev: 49, wealth: 72, loyalty: 54, unrest: 31,
        industry: 82, resource: "Heavy Steel", governorId: 8, infra: 55, separatism: 40,
        hasGarrison: false, actionTakenThisMonth: false },
    { id: 5, name: "South Arable Reach", population: 3.1, dev: 42, wealth: 45, loyalty: 48, unrest: 38,
        industry: 35, resource: "Grain & Livestock", governorId: 3, infra: 40, separatism: 30,
        hasGarrison: false, actionTakenThisMonth: false },
    { id: 6, name: "Highland Marches", population: 1.8, dev: 55, wealth: 50, loyalty: 65, unrest: 18,
        industry: 50, resource: "Strategic Fortress & Hydro", governorId: 6, infra: 60, separatism: 20,
        hasGarrison: false, actionTakenThisMonth: false },
    { id: 7, name: "Qamar Reach", population: 2.2, dev: 70, wealth: 75, loyalty: 74, unrest: 12,
        industry: 65, resource: "Refining & Trade Envoy", governorId: 2, infra: 75, separatism: 10,
        hasGarrison: false, actionTakenThisMonth: false },
    { id: 8, name: "Western Frontier", population: 1.4, dev: 38, wealth: 52, loyalty: 50, unrest: 25,
        industry: 40, resource: "Rare Earth Minerals", governorId: 1, infra: 45, separatism: 35,
        hasGarrison: false, actionTakenThisMonth: false }
];
game.colonies = [];
game.updateNationalPopulationMetrics();

// Procedural Character Counter
let nextCharId = 100;

game.characterTraitEffects = {
    Genius: { all: 5, fertility: 5 },
    Quick: { all: 3, combat: 1 },
    Slow: { all: -3, combat: -1, rationality: -10 },
    Strong: { martial: 2, health: 1, fertility: 10, combat: 2 },
    Weak: { martial: -1, health: -1, fertility: -5, combat: -1 },
    Inbred: { all: -2, health: -1, fertility: -20, combat: -2 },
    Imbecile: { all: -5, fertility: -10, combat: -3, rationality: -30 },
    Attractive: { diplomacy: 1 },
    Ugly: { diplomacy: -1 },
    Robust: { health: 2, combat: 1 },
    Frail: { health: -1, combat: -1 },
    Ambitious: { diplomacy: 1, stewardship: 1, ambition: 25 },
    Content: { health: 1, diplomacy: -1, ambition: -25 },
    Charismatic: { diplomacy: 2 },
    Diplomatic: { diplomacy: 2 },
    Brave: { martial: 2, combat: 3, honor: 10 },
    Craven: { martial: -2, combat: -3, honor: -10 },
    Hawk: { martial: 2, combat: 1 },
    Diligent: { stewardship: 2, learning: 1, rationality: 5 },
    Slothful: { stewardship: -2, learning: -1, ambition: -10 },
    Greedy: { stewardship: 2, diplomacy: -1, greed: 20 },
    Charitable: { diplomacy: 1, stewardship: -1, greed: -20, honor: 10 },
    Kind: { diplomacy: 2, honor: 10 },
    Cruel: { diplomacy: -2, martial: 1, honor: -10 },
    Honest: { diplomacy: 1, honor: 20 },
    Deceitful: { intrigue: 2, diplomacy: -1, honor: -20 },
    Zealot: { learning: 1, diplomacy: -1, pietyRate: 0.02, zeal: 20 },
    Cynical: { rationality: 10, pietyRate: -0.01, zeal: -15 },
    Calm: { diplomacy: 1, health: 1 },
    Visionary: { learning: 2, stewardship: 1 },
    Patient: { learning: 1, stewardship: 1 },
    Just: { diplomacy: 1, stewardship: 1 },
    Humble: { diplomacy: 1, pietyRate: 0.01, ambition: -10 },
    Proud: { diplomacy: -1, martial: 1, prestigeRate: 0.01, ambition: 10 },
    Wrathful: { martial: 1, health: -1, rationality: -10 },
    Gluttonous: { health: -1, greed: 10 },
    Temperate: { health: 1 },
    Lustful: { fertility: 15, greed: 10 },
    Chaste: { fertility: -15 },
    Depressed: { health: -1, fertility: -10, combat: -1 },
    Stressed: { health: -1, fertility: -5, combat: -1 },
    Scarred: { martial: 1, prestigeRate: 0.01 },
    Wounded: { health: -1, combat: -2 },
    Curious: { learning: 1 },
    Playful: { diplomacy: 1, rationality: -2 },
    Rowdy: { martial: 1, combat: 1 },
    Conscientious: { stewardship: 1 },
    Fussy: { intrigue: 1, rationality: 2 },
    Brooding: { intrigue: 1, health: -0.25 },
    Indolent: { stewardship: -1 },
    Willful: { ambition: 5 },
    Idolizer: { learning: 1, pietyRate: 0.01 },
    Timid: { martial: -1, combat: -1 },
    Bold: { martial: 1, combat: 1 },
    Quiet: { intrigue: 1 },
    Empathetic: { diplomacy: 1, honor: 5 },
    Observant: { intrigue: 1, learning: 1 },
    Restless: { ambition: 5 },
    Idealistic: { diplomacy: 1, honor: 5 },
    Reckless: { martial: 1, combat: 1, rationality: -5 },
    Philosophical: { learning: 1 },
    Stubborn: { ambition: 5 },
    Envious: { intrigue: 1, honor: -5 },
    Arbitrary: { diplomacy: -1, stewardship: -1, honor: -5 },
    Gregarious: { diplomacy: 2 },
    Shy: { diplomacy: -1, intrigue: 1 },
    Trusting: { diplomacy: 1, intrigue: -1, honor: 5 },
    Paranoid: { intrigue: 1, rationality: -5 },
    Impaler: { martial: 1, combat: 1, honor: -5 },
    Hunter: { martial: 1, combat: 1 },
    Strategist: { martial: 2, combat: 1 },
    "Renowned Physician": { learning: 1, health: 0.5, prestigeRate: 0.01 },
    Pilgrim: { pietyRate: 0.01 },
    Calculating: { intrigue: 1, rationality: 5 },
    Corrupt: { stewardship: 1, greed: 15, honor: -10 },
    Wealthy: { stewardship: 1, wealthRate: 0.01 },
    Pragmatic: { stewardship: 1, rationality: 5 },
    Fanatical: { learning: 1, pietyRate: 0.02, zeal: 20 },
    Charming: { diplomacy: 1 }
};

game.characterTraitMetadata = {
    Genius: { category: "Congenital", description: "Exceptional inherited aptitude across every skill." },
    Quick: { category: "Congenital", description: "Naturally quick-minded and capable." },
    Slow: { category: "Congenital", description: "Learns and reasons more slowly than most." },
    Strong: { category: "Congenital", description: "Robust physique and greater battlefield ability." },
    Weak: { category: "Congenital", description: "A frailer constitution and reduced physical ability." },
    Inbred: { category: "Congenital", description: "A harmful hereditary condition affecting health and fertility." },
    Imbecile: { category: "Congenital", description: "Severe inherited limitations to learning and judgment." },
    Attractive: { category: "Congenital", description: "Naturally appealing presence." },
    Ugly: { category: "Congenital", description: "An appearance that can hinder social standing." },
    Robust: { category: "Congenital", description: "Unusually resilient health." },
    Frail: { category: "Congenital", description: "A delicate constitution." },
    Ambitious: { category: "Personality", description: "Seeks advancement and lasting influence." },
    Content: { category: "Personality", description: "Satisfied with their position and less driven to advance." },
    Brave: { category: "Personality", description: "Faces danger with resolve." },
    Craven: { category: "Personality", description: "Avoids personal danger." },
    Diligent: { category: "Personality", description: "Works carefully and persistently." },
    Slothful: { category: "Personality", description: "Often avoids sustained effort." },
    Kind: { category: "Personality", description: "Shows compassion toward others." },
    Cruel: { category: "Personality", description: "Treats others harshly." },
    Honest: { category: "Personality", description: "Values candor and straightforward dealings." },
    Deceitful: { category: "Personality", description: "Uses secrecy and deception to get ahead." },
    Greedy: { category: "Personality", description: "Prioritizes wealth and personal gain." },
    Charitable: { category: "Personality", description: "Generous toward people in need." },
    Temperate: { category: "Personality", description: "Practices restraint and moderation." },
    Gluttonous: { category: "Personality", description: "Prone to excess and indulgence." },
    Lustful: { category: "Personality", description: "Pursues romance and raises fertility." },
    Chaste: { category: "Personality", description: "Restrained in romantic and sexual matters." },
    Humble: { category: "Personality", description: "Avoids excessive pride and self-promotion." },
    Proud: { category: "Personality", description: "Values status, recognition, and prestige." },
    Zealot: { category: "Personality", description: "Deeply devout and strongly motivated by faith." },
    Cynical: { category: "Personality", description: "Skeptical of religious and ideological claims." },
    Stressed: { category: "Health", description: "Stress is impairing health and performance." },
    Depressed: { category: "Health", description: "A serious period of low mood affecting health." },
    Wounded: { category: "Health", description: "An injury currently limits health and combat ability." },
    Scarred: { category: "Health", description: "A lasting visible reminder of past injury." },
    Curious: { category: "Childhood", description: "Explores new ideas and asks questions." },
    Playful: { category: "Childhood", description: "Learns through social play and experimentation." },
    Rowdy: { category: "Childhood", description: "Energetic and physically bold." },
    Conscientious: { category: "Childhood", description: "Careful, responsible, and attentive to duty." },
    Fussy: { category: "Childhood", description: "Cautious and particular about their surroundings." },
    Brooding: { category: "Childhood", description: "Withdrawn and prone to private reflection." },
    Indolent: { category: "Childhood", description: "Prefers comfort over exertion." },
    Willful: { category: "Childhood", description: "Independent and determined to choose their own path." },
    Idolizer: { category: "Childhood", description: "Looks to admired figures for guidance." },
    Timid: { category: "Childhood", description: "Cautious and easily intimidated." },
    Scholar: { category: "Education", description: "Completed a learning-focused education." },
    Diplomat: { category: "Education", description: "Completed a diplomacy-focused education." },
    Commander: { category: "Education", description: "Completed a martial education." },
    Administrator: { category: "Education", description: "Completed a stewardship-focused education." },
    Schemer: { category: "Education", description: "Completed an intrigue-focused education." },
    Strategist: { category: "Lifestyle", description: "A practiced planner and military strategist." },
    Hunter: { category: "Lifestyle", description: "A skilled hunter with practical field experience." },
    Impaler: { category: "Lifestyle", description: "Known for a fearsome and ruthless reputation." },
    "Renowned Physician": { category: "Lifestyle", description: "Recognized for medical knowledge and service." },
    Pilgrim: { category: "Faith", description: "Completed a significant religious pilgrimage." }
};

["Genius", "Quick", "Slow", "Strong", "Weak", "Inbred", "Imbecile", "Attractive", "Ugly", "Robust", "Frail"].forEach(trait => {
    game.characterTraitMetadata[trait] ||= { category: "Congenital", description: "An inherited physical or mental characteristic." };
});
Object.keys(game.characterTraitEffects).forEach(trait => {
    game.characterTraitMetadata[trait] ||= {
        category: "Personality",
        description: "A personal quality that shapes this character's abilities and behavior."
    };
});

game.characterTraitOpposites = [
    ["Ambitious", "Content"],
    ["Diligent", "Slothful"],
    ["Brave", "Craven"],
    ["Kind", "Cruel"],
    ["Honest", "Deceitful"],
    ["Temperate", "Gluttonous"],
    ["Lustful", "Chaste"],
    ["Humble", "Proud"],
    ["Strong", "Weak"],
    ["Genius", "Imbecile"],
    ["Genius", "Quick"],
    ["Genius", "Slow"],
    ["Quick", "Slow"],
    ["Quick", "Imbecile"],
    ["Slow", "Imbecile"],
    ["Attractive", "Ugly"],
    ["Robust", "Frail"],
    ["Charitable", "Greedy"],
    ["Zealot", "Cynical"],
    ["Patient", "Wrathful"],
    ["Just", "Arbitrary"],
    ["Trusting", "Paranoid"],
    ["Gregarious", "Shy"]
];

game.characterChildhoodProgression = {
    Curious: "Patient",
    Playful: "Gregarious",
    Rowdy: "Brave",
    Conscientious: "Diligent",
    Fussy: "Paranoid",
    Brooding: "Cynical",
    Indolent: "Slothful",
    Willful: "Ambitious",
    Idolizer: "Zealot",
    Timid: "Craven"
};

game.addCharacterTrait = function(character, trait) {
    if (!character || !trait) return false;
    character.traits ||= [];
    if (character.traits.includes(trait)) return false;
    const conflicts = new Set(game.characterTraitOpposites.flatMap(([left, right]) =>
        left === trait ? [right] : right === trait ? [left] : []
    ));
    character.traits = character.traits.filter(existing => !conflicts.has(existing));
    character.traits.push(trait);
    game.getCharacterStats?.(character);
    return true;
};

game.getCharacterTraitModifiers = function(character) {
    return (character?.traits || []).reduce((modifiers, trait) => {
        const effect = game.characterTraitEffects[trait];
        if (!effect) return modifiers;
        ["prestigeRate", "pietyRate", "wealthRate", "rationality", "zeal", "greed", "honor", "ambition"].forEach(key => {
            modifiers[key] = (modifiers[key] || 0) + (effect[key] || 0);
        });
        return modifiers;
    }, {});
};

game.educationPaths = {
    diplomacy: { label: "Diplomacy", bonus: [1, 3, 6, 9], trait: "Diplomat" },
    martial: { label: "Martial", bonus: [1, 3, 6, 9], trait: "Commander" },
    stewardship: { label: "Stewardship", bonus: [1, 3, 6, 9], trait: "Administrator" },
    intrigue: { label: "Intrigue", bonus: [1, 3, 6, 9], trait: "Schemer" },
    learning: { label: "Learning", bonus: [1, 3, 6, 9], trait: "Scholar" }
};

game.makeCharacterDna = function(character, parents = []) {
    const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const dnaLength = 11;
    const parentDna = parents.map(parent => String(parent?.dna || "")).filter(Boolean);
    if (!parentDna.length) {
        return Array.from({ length: dnaLength }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
    }
    return Array.from({ length: dnaLength }, (_, index) => {
        const inherited = parentDna[Math.floor(Math.random() * parentDna.length)];
        return Math.random() < 0.04
            ? alphabet[Math.floor(Math.random() * alphabet.length)]
            : (inherited[index] || alphabet[Math.floor(Math.random() * alphabet.length)]);
    }).join("");
};

game.initializeCharacterProfile = function(character, parents = []) {
    if (!character) return character;
    const parentList = parents.filter(Boolean);
    const stats = ["diplomacy", "martial", "stewardship", "intrigue", "learning"];
    const hash = `${character.id || 0}:${character.name || ""}`;
    let seed = 0;
    for (let i = 0; i < hash.length; i++) seed = (seed * 31 + hash.charCodeAt(i)) >>> 0;

    character.traits = Array.isArray(character.traits) ? [...new Set(character.traits)] : [];
    const compatibleTraits = [];
    character.traits.forEach(trait => {
        const conflicts = game.characterTraitOpposites.some(([left, right]) =>
            (left === trait && compatibleTraits.includes(right)) ||
            (right === trait && compatibleTraits.includes(left))
        );
        if (!conflicts) compatibleTraits.push(trait);
    });
    character.traits = compatibleTraits;
    if (!character.baseStats) {
        character.baseStats = {};
        stats.forEach((stat, index) => {
            const inherited = parentList
                .map(parent => Number(parent.baseStats?.[stat]))
                .filter(Number.isFinite);
            const base = inherited.length
                ? Math.round(inherited.reduce((sum, value) => sum + value, 0) / inherited.length + (Math.random() * 4 - 2))
                : 5 + ((seed >>> (index * 4)) % 6);
            character.baseStats[stat] = Math.max(1, Math.min(20, base));
        });
    } else {
        stats.forEach((stat, index) => {
            const inherited = parentList
                .map(parent => Number(parent.baseStats?.[stat]))
                .filter(Number.isFinite);
            if (!Number.isFinite(Number(character.baseStats[stat]))) {
                character.baseStats[stat] = inherited.length
                    ? Math.round(inherited.reduce((sum, value) => sum + value, 0) / inherited.length)
                    : 5 + ((seed >>> (index * 4)) % 6);
            }
            character.baseStats[stat] = Math.max(1, Math.min(20, Math.round(Number(character.baseStats[stat]))));
        });
    }

    const congenital = Object.entries(game.characterTraitMetadata)
        .filter(([, metadata]) => metadata.category === "Congenital")
        .map(([trait]) => trait);
    congenital.forEach(trait => {
        if (character.traits.includes(trait)) return;
        const inheritors = parentList.filter(parent => parent.traits?.includes(trait)).length;
        if (inheritors && Math.random() < (inheritors === parentList.length ? 0.3 : 0.15)) {
            game.addCharacterTrait(character, trait);
        }
    });

    character.dna = /^[A-Z0-9]{11}$/.test(character.dna || "")
        ? character.dna
        : game.makeCharacterDna(character, parentList);
    const inheritedHealth = parentList.map(parent => Number(parent.baseHealthRating)).filter(Number.isFinite);
    const inheritedFertility = parentList.map(parent => Number(parent.baseFertility)).filter(Number.isFinite);
    character.baseHealthRating = Math.max(0.5, Math.min(10,
        Number(character.baseHealthRating) || Number(character.healthRating) ||
        (inheritedHealth.length ? inheritedHealth.reduce((sum, value) => sum + value, 0) / inheritedHealth.length + (Math.random() - 0.5) : 5 + ((seed >>> 20) % 40) / 10)
    ));
    character.baseFertility = Math.max(0, Math.min(100,
        Number.isFinite(Number(character.baseFertility)) ? Number(character.baseFertility) :
            Number.isFinite(Number(character.fertility)) ? Number(character.fertility) :
                inheritedFertility.length ? inheritedFertility.reduce((sum, value) => sum + value, 0) / inheritedFertility.length + (Math.random() * 20 - 10) : 55 + ((seed >>> 12) % 31)
    ));
    character.personalWealth = Math.max(0, Number.isFinite(Number(character.personalWealth))
        ? Number(character.personalWealth)
        : (Number(character.wealth) || ((seed >>> 8) % 30) / 10));
    character.personalPrestige = Math.max(0, Number.isFinite(Number(character.personalPrestige))
        ? Number(character.personalPrestige)
        : Math.round(character.age === 0 ? (game.dynasty?.prestige || 0) * 0.01 : Number(character.claimStrength) || 0));
    character.piety = Math.max(0, Number(character.piety) || 0);
    character.title ||= /Emperor/i.test(character.role || "") ? "Emperor"
        : /King|President/i.test(character.role || "") ? "Sovereign"
            : /Duke|Grand Duke/i.test(character.role || "") ? "Duke"
                : /Prince|Princess|Heir/i.test(character.role || "") ? "Dynastic Heir"
                    : /Count/i.test(character.role || "") ? "Count" : "Courtier";
    character.titleTier = Math.max(0, Math.min(5, Number(character.titleTier) || (
        character.title === "Emperor" ? 5 : character.title === "Sovereign" ? 4 :
            character.title === "Duke" ? 3 : character.title === "Dynastic Heir" ? 2 :
                character.title === "Count" ? 1 : 0
    )));
    character.landedTitles = Array.isArray(character.landedTitles)
        ? character.landedTitles
        : (character.titleTier > 0 ? [character.title] : []);
    character.culture ||= parentList[0]?.culture || (game.theme?.id === "palestine-1936"
        ? "Palestinian Arab"
        : (character.houseId === "house_vance" ? "Vancurian" : "Regional"));
    character.religion ||= parentList[0]?.religion || (game.theme?.id === "palestine-1936" ? "Not specified" : "Crown Faith");
    character.government ||= game.realm?.government || "Constitutional Monarchy";
    character.bloodlines = Array.isArray(character.bloodlines)
        ? [...new Set(character.bloodlines)]
        : [...new Set([
            ...(parentList.flatMap(parent => parent.bloodlines || [])),
            ...(character.houseId === "house_vance"
                ? [game.theme?.id === "palestine-1936" ? "Palestinian Political Leadership" : "Founders of Vancuria"]
                : [])
        ])];
    character.marriageType ||= "patrilineal";
    character.healthConditions = Array.isArray(character.healthConditions) ? character.healthConditions : [];
    character.parents = Array.isArray(character.parents) ? character.parents : parentList.map(parent => parent.id);
    character.fertility = character.baseFertility;
    character.healthRating = character.baseHealthRating;

    if (character.age >= 16 && !character.educationTrait && !character.educationOffered) {
        const focus = stats.reduce((best, stat) =>
            Number(character.baseStats[stat]) > Number(character.baseStats[best]) ? stat : best,
        stats[0]);
        const aptitude = Number(character.aptitude) || 60;
        const tier = aptitude >= 80 ? 4 : aptitude >= 60 ? 3 : aptitude >= 40 ? 2 : 1;
        game.applyCharacterEducation(character, focus, tier, false);
    }
    game.getCharacterStats(character);
    return character;
};

game.getCharacterStats = function(character) {
    if (!character) return {};
    const stats = { ...(character.baseStats || {}) };
    let fertilityDelta = 0;
    let healthDelta = 0;
    character.traits?.forEach(trait => {
        const effect = game.characterTraitEffects[trait];
        if (!effect) return;
        stats.diplomacy = (stats.diplomacy || 0) + (effect.all || 0) + (effect.diplomacy || 0);
        stats.martial = (stats.martial || 0) + (effect.all || 0) + (effect.martial || 0);
        stats.stewardship = (stats.stewardship || 0) + (effect.all || 0) + (effect.stewardship || 0);
        stats.intrigue = (stats.intrigue || 0) + (effect.all || 0) + (effect.intrigue || 0);
        stats.learning = (stats.learning || 0) + (effect.all || 0) + (effect.learning || 0);
        healthDelta += effect.health || 0;
        fertilityDelta += effect.fertility || 0;
    });
    character.bloodlines?.forEach(bloodline => {
        const effect = game.characterBloodlines[bloodline];
        if (!effect) return;
        stats.diplomacy = (stats.diplomacy || 0) + (effect.diplomacy || 0);
        stats.martial = (stats.martial || 0) + (effect.martial || 0);
        stats.stewardship = (stats.stewardship || 0) + (effect.stewardship || 0);
        stats.learning = (stats.learning || 0) + (effect.learning || 0);
    });
    const education = character.educationTrait;
    if (education && game.educationPaths[education.focus]) {
        stats[education.focus] = (stats[education.focus] || 0) + (education.bonus || 0);
    }
    character.fertility = Math.max(0, Math.min(100, (Number(character.baseFertility) || 0) + fertilityDelta));
    character.healthRating = Math.max(0.5, Math.min(10, (Number(character.baseHealthRating) || 5) + healthDelta));
    const combatTraitBonus = character.traits?.reduce((total, trait) =>
        total + (game.characterTraitEffects[trait]?.combat || 0),
    0) || 0;
    const artifactsCombat = (character.artifacts || []).reduce((total, artifact) => total + (Number(artifact.combat) || 0), 0);
    stats.personalCombat = Math.max(0, 5 + combatTraitBonus + artifactsCombat + (Number(character.combatModifier) || 0) - Math.max(0, (character.age || 0) - 50) * 0.1);
    Object.keys(stats).forEach(key => {
        stats[key] = Math.max(0, Math.min(key === "personalCombat" ? 40 : 40, Number(stats[key]) || 0));
    });
    character.traitModifiers = game.getCharacterTraitModifiers(character);
    character.stats = stats;
    return stats;
};

game.applyCharacterEducation = function(character, focus, tier = 1, logChoice = true) {
    const path = game.educationPaths[focus];
    if (!character || !path) return false;
    const safeTier = Math.max(1, Math.min(4, Math.floor(Number(tier) || 1)));
    character.educationTrait = { focus, tier: safeTier, bonus: path.bonus[safeTier - 1], name: `${path.label} ${["", "I", "II", "III", "IV"][safeTier]}` };
    character.education = `${path.label} Education`;
    game.addCharacterTrait(character, path.trait);
    game.getCharacterStats(character);
    if (logChoice && typeof log === "function") log(`${character.name} completed ${path.label.toLowerCase()} education at tier ${safeTier} (+${path.bonus[safeTier - 1]} ${path.label}).`);
    return true;
};

game.getRealmCouncilSkills = function() {
    const ruler = game.characters?.find(character => character.id === (game.dynasty?.headId || game.realm?.rulerId) && !game.isCharacterDeceased(character));
    const spouse = ruler ? game.getSpouse(ruler) : null;
    const ministers = (game.characters || []).filter(character =>
        character.type === "cabinet" && !game.isCharacterDeceased(character) && character.status !== "Imprisoned"
    );
    const councilSkills = {};
    ["diplomacy", "martial", "stewardship", "intrigue", "learning"].forEach(stat => {
        const bestMinister = ministers.reduce((best, candidate) =>
            !best || game.getCharacterStats(candidate)[stat] > game.getCharacterStats(best)[stat] ? candidate : best,
        null);
        councilSkills[stat] = Math.round(
            (game.getCharacterStats(ruler)[stat] || 0) +
            (game.getCharacterStats(spouse)[stat] || 0) / 2 +
            (game.getCharacterStats(bestMinister)[stat] || 0)
        );
    });
    return councilSkills;
};

game.makeCharacterName = function(opts = {}) {
    const culture = opts.culture || (opts.community === "Palestinian" ? "Palestinian Arab" : opts.community === "Jewish" ? "Jewish" : "British");
    const names = {
        "Palestinian Arab": { Male: ["Ahmad", "Khalil", "Yusuf", "Mahmoud", "Hassan", "Sami", "Nabil", "Faris", "Tariq", "Omar"], Female: ["Layla", "Mariam", "Salma", "Huda", "Nadia", "Amina", "Samira", "Rana", "Dima", "Najwa"], surnames: ["al-Khalidi", "al-Husayni", "Nashashibi", "Abd al-Hadi", "Tuqan", "Dajani", "Nusseibeh", "Barghouti"] },
        Jewish: { Male: ["David", "Moshe", "Yitzhak", "Chaim", "Shlomo", "Avraham", "Yosef", "Eliyahu", "Meir", "Reuven"], Female: ["Sarah", "Rivka", "Rachel", "Leah", "Miriam", "Hannah", "Esther", "Yael", "Tamar", "Shoshana"], surnames: ["Ben-Ami", "Cohen", "Levi", "Shapira", "Weizmann", "Ben-Gurion", "Rosenberg", "Katz"] },
        British: { Male: ["Arthur", "Edward", "George", "Henry", "Thomas", "William", "Frederick", "Albert", "Charles", "James"], Female: ["Eleanor", "Margaret", "Elizabeth", "Dorothy", "Mary", "Anne", "Catherine", "Edith", "Florence", "Joan"], surnames: ["Wauchope", "Harrington", "Bennett", "Crawford", "Sinclair", "Thompson", "Pemberton", "Fletcher"] }
    };
    const pool = names[culture] || names.British;

    const genderIsMale = opts.gender === "Male" || (!opts.gender && Math.random() < 0.5);
    const gender = genderIsMale ? "Male" : "Female";
    const firstName = (opts.firstName || pool[gender][Math.floor(Math.random() * pool[gender].length)]).trim();
    const lastName = (opts.lastName || pool.surnames[Math.floor(Math.random() * pool.surnames.length)]).trim();
    const candidate = [firstName, lastName].filter(Boolean).join(' ');
    return (opts.name || candidate || `${genderIsMale ? "Alden" : "Aurelia"} Vance`).trim();
};

// Procedural Character Generator Engine
game.generateCharacter = function(opts = {}) {
    while (game.characters?.some(character => character.id === nextCharId)) nextCharId++;
    const id = nextCharId++;
    const isMale = opts.gender ? opts.gender === "Male" : Math.random() < 0.5;
    const genderStr = isMale ? "Male" : "Female";
    
    const nameOptions = { culture: opts.culture, community: opts.community, gender: genderStr };
    const generatedName = game.makeCharacterName(nameOptions);
    const chosenLastName = opts.lastName || generatedName.split(' ').slice(1).join(' ');

    const name = (opts.name || generatedName).trim();
    const age = opts.age !== undefined ? opts.age : Math.floor(Math.random() * 40) + 18;
    const houseId = opts.houseId || (chosenLastName === "Vance" ? "house_vance" : (chosenLastName === "Berezov" ? "house_berezov" : "house_northreach"));
    const parents = (opts.parents || [opts.parentId, opts.motherId]).map(parent =>
        typeof parent === "object" ? parent : game.characters.find(character => character.id === parent)
    ).filter(Boolean);

    // Trait Pool
    const traitPool = ["Charismatic", "Paranoid", "Calculating", "Reckless", "Ambitious", "Diplomatic", "Hawk", "Zealot", "Deceitful", "Greedy", "Brave", "Calm", "Corrupt", "Wealthy", "Stoic", "Visionary", "Fanatical", "Pragmatic"];
    const backgroundPool = ["Court-born noble", "Provincial soldier", "Rural landowner", "Merchant dynasty scion", "Religious reformist", "University scholar", "Industrial manager", "Military cadet", "Frontier war veteran", "Urban activist"];
    const educationPool = ["Royal Academy", "Imperial University", "Military Staff College", "Private Tutors", "Trade Institute", "Provincial Seminary", "Foreign Embassy School", "Self-taught strategist"];
    const motivePool = ["Restore family honor", "Win public acclaim", "Expand the estate", "Secure dynastic succession", "Break institutional corruption", "Build a lasting legacy", "Protect the realm from collapse", "Dominate the political arena"];
    const fearPool = ["Losing status", "Military betrayal", "Public humiliation", "A rival claim", "Financial ruin", "Revolutionary mobs", "The court's intrigue", "A failed heir"];
    const demeanorPool = ["Measured and formal", "Warm but ambitious", "Sharply pragmatic", "Easily provoked", "Quietly calculating", "Publicly charismatic", "Ruthlessly efficient", "Morally rigid"];

    const selectedTraits = opts.traits || (age < 5
        ? []
        : [traitPool[Math.floor(Math.random() * traitPool.length)], traitPool[Math.floor(Math.random() * traitPool.length)]]);
    const background = opts.background || backgroundPool[Math.floor(Math.random() * backgroundPool.length)];
    const education = opts.education || educationPool[Math.floor(Math.random() * educationPool.length)];
    const motive = opts.goal || motivePool[Math.floor(Math.random() * motivePool.length)];
    const fear = opts.fear || fearPool[Math.floor(Math.random() * fearPool.length)];
    const demeanor = opts.demeanor || demeanorPool[Math.floor(Math.random() * demeanorPool.length)];

    const ambitionGoals = ["Become Minister", "Become Prime Minister", "Control Military Command", "Expand House Estate", "Enact Democratic Reform", "Become Ruler"];
    const secretAmbitions = ["Overthrow Crown", "Monopolize State Trade", "Control Intelligence Directorate", "Form Cadet Branch", "Become Dictator", "Seize Palace Assets"];
    const powerBases = ["Military", "Oligarchs", "Parliament", "Bureaucracy", "Provincial Militia", "Popular Masses", "Intelligence Network"];

    const newChar = {
        id,
        name,
        gender: genderStr,
        houseId,
        type: opts.type || "cabinet",
        role: opts.role || "Rising Citizen",
        age,
        health: opts.health || Math.floor(Math.random() * 30) + 70,
        opinion: opts.opinion !== undefined ? opts.opinion : 60,
        ambition: opts.ambition || Math.floor(Math.random() * 50) + 40,
        ambitionGoal: opts.ambitionGoal || ambitionGoals[Math.floor(Math.random() * ambitionGoals.length)],
        secretAmbition: opts.secretAmbition || secretAmbitions[Math.floor(Math.random() * secretAmbitions.length)],
        personalLoyalty: opts.personalLoyalty ?? Math.floor(Math.random() * 50) + 35,
        dynasticLoyalty: opts.dynasticLoyalty ?? Math.floor(Math.random() * 50) + 40,
        fear: opts.fearVal ?? Math.floor(Math.random() * 40) + 10,
        followers: opts.followers || Math.floor(Math.random() * 5000) + 1000,
        powerBase: opts.powerBase || powerBases[Math.floor(Math.random() * powerBases.length)],
        ideology: {
            economic: opts.economicIdeology ?? (Math.floor(Math.random() * 100) - 50), // -50 Left to +50 Right
            authoritarian: opts.authoritarianIdeology ?? (Math.floor(Math.random() * 100) - 50), // -50 Lib to +50 Auth
            traditional: opts.traditionalIdeology ?? (Math.floor(Math.random() * 100) - 50), // -50 Prog to +50 Trad
            nationalist: opts.nationalistIdeology ?? (Math.floor(Math.random() * 100) - 50), // -50 Intl to +50 Nat
            centralized: opts.centralizedIdeology ?? (Math.floor(Math.random() * 100) - 50) // -50 Fed to +50 Cent
        },
        claimStrength: opts.claimStrength || 0,
        militarySupport: opts.militarySupport || Math.floor(Math.random() * 40) + 20,
        aristocraticSupport: opts.aristocraticSupport || Math.floor(Math.random() * 40) + 20,
        publicSupport: opts.publicSupport || Math.floor(Math.random() * 40) + 20,
        traits: selectedTraits,
        background,
        education,
        goal: motive,
        fear,
        demeanor,
        isPlayer: false,
        status: "Active",
        married: opts.married || false,
        spouseId: opts.spouseId || null,
        parentId: opts.parentId || null,
        motherId: opts.motherId || null,
        fatherId: opts.fatherId || null,
        parents: parents.map(parent => parent.id),
        children: opts.children || [],
        hiddenAmbition: Math.floor(Math.random() * 60) + 40,
        secret: opts.secret || "Maintains discreet private investments.",
        memory: [{ year: game.date.getFullYear(), delta: 0, reason: "Entered Public Life" }]
    };

    game.initializeCharacterProfile(newChar, parents);
    game.characters.push(newChar);
    return newChar;
};

// Initial Core Characters
game.characters = [
    { id: 1, name: "Victor Vance", gender: "Male", houseId: "house_vance", type: "family", role: "Grand Duke (You)", age: 60, health: 80, opinion: 100,
        ambition: 90, ambitionGoal: "Maintain Dynastic Rule", secretAmbition: "Consolidate Absolute Monarchy", personalLoyalty: 100, dynasticLoyalty: 100, fear: 10, followers: 85000, powerBase: "Crown & Guard",
        ideology: { economic: 20, authoritarian: 30, traditional: 40, nationalist: 25, centralized: 35 },
        claimStrength: 100, militarySupport: 90, aristocraticSupport: 80, publicSupport: 65,
        traits: ["Charismatic", "Paranoid"], isPlayer: true, status: "Active", married: true, spouseId: 3,
        children: [
            { name: "Prince Victor II", age: 8, education: "Royal Academy" },
            { name: "Princess Elena II", age: 5, education: "Private Tutor" }
        ],
        hiddenAmbition: 95, secret: "Maintains off-grid emergency fund in Zurich.",
        memory: [{ year: game.date.getFullYear(), delta: 100, reason: "Throne Initialized" }] },

    { id: 2, name: "Alexander Vance", gender: "Male", houseId: "house_vance", type: "family", role: "Crown Prince (Heir)", age: 30, health: 95, opinion: 75,
        ambition: 82, ambitionGoal: "Accelerate Succession", secretAmbition: "Become Ruler", personalLoyalty: 65, dynasticLoyalty: 85, fear: 20, followers: 32000, powerBase: "Garrison & Youth",
        ideology: { economic: -10, authoritarian: -15, traditional: -20, nationalist: 10, centralized: -10 },
        claimStrength: 100, militarySupport: 71, aristocraticSupport: 68, publicSupport: 74,
        traits: ["Reckless", "Charming"], isPlayer: false, status: "Active", married: true, parentId: 1, motherId: 3,
        children: [
            { name: "Prince Christian", age: 4, education: "Nursery" }
        ],
        hiddenAmbition: 91, secret: "Secretly meeting disaffected garrison officers.",
        memory: [{ year: game.date.getFullYear() - 3, delta: 20, reason: "Co-funded foundation" }] },

    { id: 3, name: "Duchess Elena", gender: "Female", houseId: "house_vance", type: "family", role: "Spouse & Consort", age: 57, health: 85, opinion: 70,
        ambition: 60, ambitionGoal: "Secure Children's Influence", secretAmbition: "Control Court Appointments", personalLoyalty: 75, dynasticLoyalty: 90, fear: 15, followers: 12000, powerBase: "Court Nobility",
        ideology: { economic: 30, authoritarian: 10, traditional: 45, nationalist: 15, centralized: 20 },
        claimStrength: 30, militarySupport: 35, aristocraticSupport: 75, publicSupport: 60,
        traits: ["Calculating", "Greedy"], isPlayer: false, status: "Active", married: true, spouseId: 1,
        hiddenAmbition: 65, secret: "Monopolizes capital art market auctions.",
        memory: [{ year: game.date.getFullYear() - 4, delta: 15, reason: "Diplomatic Marriage" }] },

    { id: 4, name: "Julian Vance", gender: "Male", houseId: "house_vance", type: "family", role: "Younger Brother", age: 53, health: 78, opinion: 40,
        ambition: 88, ambitionGoal: "Expand House Estate", secretAmbition: "Become Ruler", personalLoyalty: 35, dynasticLoyalty: 50, fear: 25, followers: 18400, powerBase: "Provincial Nobility",
        ideology: { economic: 40, authoritarian: 35, traditional: 50, nationalist: 40, centralized: -30 },
        claimStrength: 65, militarySupport: 52, aristocraticSupport: 45, publicSupport: 35,
        traits: ["Envious", "Zealot"], isPlayer: false, status: "Active", married: true,
        hiddenAmbition: 94, secret: "Funneling southern provincial duties into private logistics accounts.",
        memory: [{ year: game.date.getFullYear() - 3, delta: -20, reason: "Disputed provincial duties" }] },

    { id: 5, name: "Gen. Roger Vance", gender: "Male", houseId: "house_qamar", type: "cabinet", role: "Minister of Defense", age: 69, health: 65, opinion: 82,
        ambition: 40, ambitionGoal: "Control Military Command", secretAmbition: "Establish Military Oversight", personalLoyalty: 80, dynasticLoyalty: 75, fear: 10, followers: 45000, powerBase: "Military",
        ideology: { economic: 10, authoritarian: 45, traditional: 30, nationalist: 50, centralized: 40 },
        claimStrength: 20, militarySupport: 88, aristocraticSupport: 60, publicSupport: 50,
        traits: ["Hawk", "Brave"], isPlayer: false, status: "Active",
        hiddenAmbition: 50, secret: "Pledged military support to Crown Prince Alexander if Duke falls ill.",
        memory: [{ year: game.date.getFullYear() - 1, delta: 25, reason: "Defense procurement expanded" }] },

    { id: 6, name: "Director Kravitz", gender: "Male", houseId: "house_valerian", type: "cabinet", role: "Intel Chief", age: 52, health: 85, opinion: 60,
        ambition: 70, ambitionGoal: "Expand Surveillance State", secretAmbition: "Control Intelligence Directorate", personalLoyalty: 50, dynasticLoyalty: 40, fear: 12, followers: 8500, powerBase: "Intelligence Network",
        ideology: { economic: 0, authoritarian: 50, traditional: 0, nationalist: 20, centralized: 50 },
        claimStrength: 0, militarySupport: 40, aristocraticSupport: 45, publicSupport: 25,
        traits: ["Deceitful", "Cynical"], isPlayer: false, status: "Active",
        hiddenAmbition: 85, secret: "Sells electronic wiretap logs to foreign intelligence agencies.",
        memory: [{ year: game.date.getFullYear() - 2, delta: 10, reason: "Surveillance expansion authorized" }] },

    { id: 7, name: "Lady Cassandra", gender: "Female", houseId: "house_rashid", type: "cabinet", role: "Foreign Minister", age: 47, health: 90, opinion: 75,
        ambition: 55, ambitionGoal: "Strengthen International Alliances", secretAmbition: "Become Prime Minister", personalLoyalty: 70, dynasticLoyalty: 60, fear: 15, followers: 16000, powerBase: "Parliament",
        ideology: { economic: -20, authoritarian: -25, traditional: -30, nationalist: -40, centralized: -10 },
        claimStrength: 0, militarySupport: 30, aristocraticSupport: 82, publicSupport: 68,
        traits: ["Diplomat", "Calm"], isPlayer: false, status: "Active",
        hiddenAmbition: 60, secret: "Maintains secret diplomatic backchannel with Norland Coalition.",
        memory: [{ year: game.date.getFullYear() - 1, delta: 15, reason: "Appointed Foreign Minister" }] },

    { id: 8, name: "Oligarch Berezov", gender: "Male", houseId: "house_berezov", type: "cabinet", role: "Interior Minister", age: 66, health: 60, opinion: 55,
        ambition: 85, ambitionGoal: "Monopolize State Trade", secretAmbition: "Control Government Budget", personalLoyalty: 45, dynasticLoyalty: 50, fear: 18, followers: 28000, powerBase: "Oligarchs",
        ideology: { economic: 50, authoritarian: 20, traditional: 10, nationalist: 30, centralized: -20 },
        claimStrength: 0, militarySupport: 30, aristocraticSupport: 90, publicSupport: 28,
        traits: ["Corrupt", "Wealthy"], isPlayer: false, status: "Active", married: true,
        hiddenAmbition: 88, secret: "Owns 40% of Iron Coast heavy manufacturing unlisted shares.",
        memory: [{ year: game.date.getFullYear() - 1, delta: 20, reason: "Celebrated diplomatic marriage" }] }
];

game.characters.forEach(character => {
    const parents = [character.parentId, character.motherId].map(id => game.characters.find(candidate => candidate.id === id)).filter(Boolean);
    game.initializeCharacterProfile(character, parents);
});

// Marriage Proposals Board Registry
game.marriageProposals = [];
game.betrothedCouples = [];

// Campaign chronicle
game.generationalTimeline = [
    { year: game.date.getFullYear(), text: "The general strike began on 19 April; Palestinian Arab leaders formed the Arab Higher Committee later that month." },
    { year: game.date.getFullYear(), text: "Local committees organized meetings, strike support, and community relief under British Mandate rule." },
    { year: game.date.getFullYear(), text: "The campaign opens amid demands for political representation and an end to Mandate policies." }
];

// Dynasty Reputation Database across generations
game.dynastyReputation = {
    foundingYear: 1987,
    totalRulers: 1,
    totalReigns: 1,
    warsWon: 0,
    failedSuccessions: 0,
    epithet: "Architects of the Vancurian Industrial Age"
};

// Mega-Projects
game.projects = [
    { id: 1, name: "Metropolitan Maglev Transit", cost: 1.5, progress: 0, active: false, desc: "+12% Public Approval, +$0.1B Monthly Income upon completion.",
        reward: () => { game.realm.approval = Math.min(100, game.realm.approval + 12); } },
    { id: 2, name: "Deepwater Sovereign Naval Yard", cost: 2.2, progress: 0, active: false,
        desc: "+25% Military Force Readiness, +100 Realm Prestige.",
        reward: () => { game.military.readiness += 25; game.realm.prestige += 100; } },
    { id: 3, name: "Integrated National AI Data Core", cost: 3.0, progress: 0, active: false,
        desc: "-10 Sovereign Stress, unlocks advanced intelligence decrees.",
        reward: () => { game.realm.stress = Math.max(0, game.realm.stress - 10); } },
    { id: 4, name: "Vancurian Grand Canal", cost: 4.5, progress: 0, active: false,
        desc: "+25% Trade GDP growth, +15 Realm Prestige.",
        reward: () => { game.realm.gdp += 12.0; game.realm.prestige += 150; } }
];

// Legacy non-campaign project data (not shown in the 1936 campaign)
game.blackProjects = [
    { id: "oracle", name: "PROJECT ORACLE", cost: 5.0, progress: 0, active: false, desc: "Classified Predictive AI Surveillance Network. Neutralizes coup conspiracies before they form.", reward: () => { game.military.officerConspiracy = 0; } },
    { id: "aegis", name: "PROJECT AEGIS", cost: 6.5, progress: 0, active: false, desc: "Autonomous Strategic Missile Defense System. Grants immune status to foreign military coercion.", reward: () => { game.military.readiness += 50; } },
    { id: "helios", name: "PROJECT HELIOS", cost: 8.0, progress: 0, active: false, desc: "Experimental Fusion Power Array. Generates +$2.5B monthly clean energy state revenue.", reward: () => { game.realm.gdp += 20.0; } },
    { id: "nocturne", name: "PROJECT NOCTURNE", cost: 4.0, progress: 0, active: false, desc: "Deep Cover Foreign Intelligence Syndicate. Unlocks full intelligence dossier visibility.", reward: () => { game.intelligence.foreignNetwork = 95; } }
];

// AI Director Registry
game.aiDirector = {
    tensions: {
        deficit: "Low",
        militaryUnrest: "Low",
        separatism: "Low",
        scandal: "Medium"
    },
    eventQueue: []
};

game.legacy = [];
game.usedEvents = new Set();
game.activeEvent = null;

// Seed log
const startYr = game.date.getFullYear();
const initialHistory = [
    `[Jul ${startYr - 1}] Celebrated diplomatic marriage for Oligarch Berezov.`,
    `[Apr ${startYr - 3}] Celebrated diplomatic marriage for Alexander Vance.`,
    `[Apr ${startYr - 3}] Celebrated diplomatic marriage for Julian Vance.`,
    `[Nov ${startYr - 5}] Air defense neutralized foreign drone.`,
    `[Apr ${startYr - 5}] Dispatched security forces to secure transit terminals.`,
    `[Jan ${startYr}] Throne initialized. Generational Population Engine Active.`
];

/**
 * Validate current game state integrity.
 * @returns {Array<string>} Array of error messages, if any.
 */
game.validateGameState = function() {
    const errors = [];
    if (!this.realm || isNaN(this.realm.gdp)) errors.push("Invalid realm GDP");
    if (!this.realm || isNaN(this.realm.treasury)) errors.push("Invalid treasury");
    if (!this.date || !(this.date instanceof Date) || isNaN(this.date.getTime())) errors.push("Invalid date object");
    const rulerId = this.realm?.rulerId || this.dynasty?.headId || this.characters?.find(c => c.isPlayer)?.id;
    if (!this.characters || !Array.isArray(this.characters)) {
        errors.push("Invalid characters array");
    } else {
        if (!rulerId) {
            errors.push("Missing rulerId");
        } else {
            const rulerExists = this.characters.some(c => c.id === rulerId && (c.status === "Alive" || c.status === "Active"));
            if (!rulerExists) errors.push(`Ruler ${rulerId} does not exist or is not alive/active`);
        }
        this.characters.forEach((c, index) => {
            if (!c || typeof c !== "object") {
                errors.push(`Character at index ${index} is invalid`);
            } else if (!c.id) {
                errors.push(`Character at index ${index} missing ID`);
            }
        });
    }
    return errors;
};

game.applyPalestine1936Scenario = function() {
    game.theme = {
        id: "palestine-1936",
        title: "Palestine, 1936",
        subtitle: "Palestinian Arab political leadership under the British Mandate",
        leaderTitle: "Arab Higher Committee Chairman",
        playerCommunity: "arab-higher-committee",
        communityRelations: 35,
        playerConduct: { score: 0, label: "Peaceful professional", actions: [] },
        roleplayEventState: { nextAtMonth: 2, sequence: 0 },
        historicalNote: "The general strike began on 19 April 1936; the Arab Higher Committee was formed later that month. You lead a political movement, not a sovereign state; British Mandate authorities retain governmental and military power."
    };
    game.date = new Date(1936, 3, 25);
    game.totalMonthsPassed = 0;
    game.gameOver = false;
    game.realm = {
        ...game.realm,
        rulerId: 1,
        heirId: 2,
        name: "Palestine (British Mandate)",
        capital: "Jerusalem",
        government: "British Mandate; Arab Higher Committee Leadership",
        treasury: 5.0,
        gdp: 82.4,
        approval: 48,
        legitimacy: 54,
        prestige: 890,
        stability: 48,
        inflation: 2.5,
        unemployment: 12,
        stress: 25,
        taxRate: 1.0,
        difficulty: "Normal",
        scenario: "1936 General Strike",
        reputation: 55,
        fear: 5,
        activePlot: null
    };
    game.currency = {
        code: "P£",
        usdExchange: 4.86,
        trend: "Pegged to sterling",
        confidence: "Palestine pound, at parity with sterling"
    };
    game.budget = {
        revenue: { corporateTax: 0.4, energyExports: 0, customsTariffs: 0.35, total: 0.75 },
        expenditure: {
            military: 0, healthcare: 0.12, colonyHealthcare: 0, woundedCare: 0, volunteerMaintenance: 0,
            infrastructure: 0.16, education: 0.08, administration: 0.24,
            debtServicing: 0.02, total: 0.62
        },
        sovereignDebt: 0.2,
        issuedBonds: 0
    };
    game.constitution = {
        headOfState: "British High Commissioner",
        parliamentPower: "No elected Palestinian legislature",
        judiciaryIndependence: "Mandate legal system",
        pressFreedom: "Mandate-era press restrictions",
        emergencyPowers: "British Mandate emergency regulations",
        emergencyActive: false
    };
    game.dynasty = {
        ...game.dynasty,
        name: "Arab Higher Committee",
        headId: 1,
        heirId: 2,
        prestige: 890,
        wealth: 5.0,
        publicFavor: 55,
        influence: 54,
        successionSecurity: 48,
        reputation: "Palestinian political leadership",
        branches: [
            { id: "main", name: "Arab Higher Committee", headId: 1, seats: ["Jerusalem"], loyalty: 75, ambition: "Political representation and self-determination" }
        ]
    };
    game.houses = [
        { id: "house_vance", name: "Al-Husayni Political Network", type: "Political leadership", headId: 1, wealth: 5, prestige: 890, loyaltyToCrown: 75, status: "Active" },
        { id: "house_berezov", name: "National Defence Party", type: "Political organization", headId: 4, wealth: 2, prestige: 580, loyaltyToCrown: 45, status: "Active" },
        { id: "house_qamar", name: "Istiqlal Party", type: "Political organization", headId: 3, wealth: 1.5, prestige: 620, loyaltyToCrown: 60, status: "Active" },
        { id: "house_rashid", name: "Arab Higher Committee", type: "Political committee", headId: 2, wealth: 2.2, prestige: 720, loyaltyToCrown: 75, status: "Active" },
        { id: "house_northreach", name: "Palestinian civic and labour committees", type: "Civic organization", headId: 5, wealth: 1.2, prestige: 420, loyaltyToCrown: 65, status: "Active" },
        { id: "house_valerian", name: "British Mandate Administration", type: "Mandate authority", headId: 6, wealth: 8, prestige: 900, loyaltyToCrown: 0, status: "Active" }
    ];
    game.characterBloodlines = {
        "Palestinian Political Leadership": { diplomacy: 1, stewardship: 1, prestigeRate: 0.005 }
    };
    game.provinces = [
        { id: 1, name: "Galilee", population: 0.23, dev: 35, wealth: 38, loyalty: 54, unrest: 24, industry: 28, resource: "Citrus, olives, and grain", governorId: 3, infra: 35, separatism: 0, hasGarrison: false, actionTakenThisMonth: false },
        { id: 2, name: "Acre District", population: 0.13, dev: 30, wealth: 32, loyalty: 53, unrest: 23, industry: 22, resource: "Coastal trade and agriculture", governorId: 2, infra: 30, separatism: 0, hasGarrison: false, actionTakenThisMonth: false },
        { id: 3, name: "Jerusalem District", population: 0.18, dev: 42, wealth: 45, loyalty: 55, unrest: 27, industry: 24, resource: "Administration, education, and commerce", governorId: 1, infra: 38, separatism: 0, hasGarrison: false, actionTakenThisMonth: false },
        { id: 4, name: "Haifa District", population: 0.14, dev: 45, wealth: 48, loyalty: 50, unrest: 25, industry: 42, resource: "Port, railways, and trade", governorId: 6, infra: 42, separatism: 0, hasGarrison: false, actionTakenThisMonth: false },
        { id: 5, name: "Gaza District", population: 0.15, dev: 28, wealth: 30, loyalty: 56, unrest: 22, industry: 18, resource: "Grain and coastal agriculture", governorId: 5, infra: 26, separatism: 0, hasGarrison: false, actionTakenThisMonth: false },
        { id: 6, name: "Nablus District", population: 0.18, dev: 32, wealth: 36, loyalty: 56, unrest: 24, industry: 25, resource: "Olive oil, soap, and trade", governorId: 3, infra: 30, separatism: 0, hasGarrison: false, actionTakenThisMonth: false },
        { id: 7, name: "Jaffa District", population: 0.16, dev: 44, wealth: 47, loyalty: 51, unrest: 25, industry: 38, resource: "Citrus exports and port trade", governorId: 4, infra: 40, separatism: 0, hasGarrison: false, actionTakenThisMonth: false },
        { id: 8, name: "Hebron District", population: 0.13, dev: 27, wealth: 28, loyalty: 58, unrest: 20, industry: 17, resource: "Agriculture and local crafts", governorId: 5, infra: 24, separatism: 0, hasGarrison: false, actionTakenThisMonth: false }
    ];
    game.colonies = [];
    game.military = {
        ...game.military,
        readiness: 18, modernization: 5, equipment: 12, manpower: 0, reserves: 0,
        mobilized: 0, deaths: 0, wounded: 0, woundedCohorts: [], medicalCapacity: 8,
        recruitmentRate: 0, activeOperations: [], adultCivilianMobilized: 0,
        womenMobilized: 0, warHistory: [], completedCampaigns: [], warExhaustion: 0,
        navalPower: 0, armyPower: 4, procurementBudget: 0, procurementHistory: [],
        procurementPrograms: [], coupRisk: 0, officerConspiracy: 0,
        branches: [
            { id: "army", name: "Political committees", readiness: 15, commanderId: 2, budget: 0 },
            { id: "navy", name: "Port and transport contacts", readiness: 8, commanderId: 5, budget: 0 },
            { id: "airforce", name: "Couriers and communications", readiness: 18, commanderId: 3, budget: 0 },
            { id: "missiles", name: "Village councils", readiness: 22, commanderId: 4, budget: 0 },
            { id: "cyber", name: "Political organizing", readiness: 26, commanderId: 1, budget: 0 },
            { id: "space", name: "Relief and medical support", readiness: 12, commanderId: 5, budget: 0 }
        ]
    };
    game.politics = { ...game.politics, parliamentSupport: 0, parliamentaryTrust: 48, opposition: 45, corruption: 25, authoritarianism: 35, activeBill: null, nextElectionYear: 9999 };
    game.succession.law = "Dynastic Selection";
    game.regime = { ...game.regime, revolutionaryPressure: 35, stability: 48 };
    game.revolution = {
        ...game.revolution,
        active: true, stage: "agitation", fervor: 35, organization: 35,
        popularSupport: 52, armedSupport: 0, revolutionaryLegitimacy: 58,
        governmentResponse: 45, leaders: [1, 2, 3], organizations: [],
        cells: [], eventHistory: [], activeChains: [], cooldown: 0, monthsActive: 0,
        capitalControlled: false, civilWar: false, armedManpower: 0,
        woundedRebels: 0, rebelWounded: 0, rebelDeaths: 0, clashes: 0, governmentCaptives: 0, rebelCaptives: 0,
        deaths: 0, revolutionSucceeded: false, crushed: false,
        revolutionDeclared: false, mandateSecurityManpower: 25000, mandateSecurityWounded: 0,
        mandateSecurityStrength: 65, mandateDeaths: 0, mandateWounded: 0,
        activeOperations: [], operationsHistory: [], civilianProtection: 0
    };
    game.factions = [
        { id: 1, name: "Arab Higher Committee", loyalty: 75, power: 76, demands: "Political representation and an end to Mandate rule", underSurveillance: false },
        { id: 2, name: "National Defence Party", loyalty: 54, power: 48, demands: "A negotiated political settlement", underSurveillance: false },
        { id: 3, name: "Istiqlal Party", loyalty: 62, power: 42, demands: "Arab independence and national rights", underSurveillance: false },
        { id: 4, name: "Workers, farmers, and local committees", loyalty: 58, power: 55, demands: "Political rights, livelihood, and protection of communities", underSurveillance: false },
        { id: 5, name: "Jewish Agency Executive", loyalty: 68, power: 62, demands: "Community security, political representation, and civic institutions", underSurveillance: false },
        { id: 6, name: "Jewish labor organizations", loyalty: 61, power: 48, demands: "Worker protections, employment, and public services", underSurveillance: false },
        { id: 7, name: "Jewish neighborhood councils", loyalty: 58, power: 42, demands: "Local safety, education, and reliable relief", underSurveillance: false }
    ];
    game.parties = [
        { id: "ahc", name: "Arab Higher Committee", seats: 0, popularity: 42, leaderId: 1, stance: "National representation", ideology: { economic: 0, authoritarian: 0, traditional: 0, nationalist: 40, centralized: 20 } },
        { id: "ndp", name: "National Defence Party", seats: 0, popularity: 18, leaderId: 4, stance: "Negotiated settlement", ideology: { economic: 5, authoritarian: -10, traditional: 10, nationalist: 20, centralized: 0 } },
        { id: "ist", name: "Istiqlal Party", seats: 0, popularity: 16, leaderId: 3, stance: "Independence", ideology: { economic: -10, authoritarian: 0, traditional: 0, nationalist: 35, centralized: 15 } },
        { id: "civic", name: "Civic and Labour Committees", seats: 0, popularity: 24, leaderId: 5, stance: "Community and workers' rights", ideology: { economic: -25, authoritarian: -15, traditional: 0, nationalist: 15, centralized: -10 } }
    ];
    game.demographics = [
        { id: "farmers", name: "Rural Palestinian Arab communities", pop: 0.77, approval: 58, weight: 59, demand: "Land, livelihoods, and political rights" },
        { id: "urban", name: "Palestinian Arab townspeople", pop: 0.34, approval: 51, weight: 26, demand: "Representation, work, and public services" },
        { id: "christian", name: "Palestinian Arab Christian communities", pop: 0.09, approval: 54, weight: 7, demand: "Civic equality and community security" },
        { id: "jewish", name: "Jewish communities in Mandate Palestine", pop: 0.1, approval: 45, weight: 8, demand: "Community security and political representation" }
    ];
    game.corporations = [];
    game.communityWorks = { lastBudgetPeriod: null, monthlyMaintenanceFundingRatio: 1, lastMaintenanceCharge: 0, lastMonthlyReceipts: 0 };
    game.projects = [
        { id: 1, type: "roads", progress: 0, active: false, instances: [], selectedProvinceId: 6 },
        { id: 2, type: "citrus", progress: 0, active: false, instances: [], selectedProvinceId: 7 },
        { id: 3, type: "clinics", progress: 0, active: false, instances: [], selectedProvinceId: 5 },
        { id: 4, type: "schools", progress: 0, active: false, instances: [], selectedProvinceId: 8 }
    ];
    game.blackProjects = [];
    game.commodities = [
        { id: "grain", name: "Grain and cereals", price: 1.2, unit: "ton", trend: "Seasonal", playerOutput: "High" },
        { id: "citrus", name: "Citrus exports", price: 1.5, unit: "crate", trend: "Seasonal", playerOutput: "High" },
        { id: "olive", name: "Olive oil and soap", price: 1.1, unit: "lot", trend: "Steady", playerOutput: "Medium" },
        { id: "textiles", name: "Textiles and crafts", price: 0.8, unit: "lot", trend: "Steady", playerOutput: "Medium" }
    ];
    game.diplomacy.powers = [
        { id: "britain", name: "United Kingdom", leader: "King Edward VIII", stance: "Mandatory power", population: 46.5, militaryStrength: 95, colonialResource: "Mandate administration and security forces", relations: -20, trade: 0.3, defensePact: false, militaryAccess: false, economicAgreement: false, embargo: false, boycotted: false, war: false, borderTension: 45, sanctions: 0 },
        { id: "transjordan", name: "Transjordan", leader: "Emir Abdullah I", stance: "Neighbouring emirate", population: 0.3, militaryStrength: 22, colonialResource: "Regional diplomacy", relations: 25, trade: 0.1, defensePact: false, militaryAccess: false, economicAgreement: false, embargo: false, boycotted: false, war: false, borderTension: 15, sanctions: 0 },
        { id: "egypt", name: "Kingdom of Egypt", leader: "King Farouk I", stance: "Regional neighbour", population: 15.2, militaryStrength: 38, colonialResource: "Regional diplomacy and trade", relations: 20, trade: 0.2, defensePact: false, militaryAccess: false, economicAgreement: false, embargo: false, boycotted: false, war: false, borderTension: 10, sanctions: 0 },
        { id: "iraq", name: "Kingdom of Iraq", leader: "King Ghazi I", stance: "Regional observer", population: 3.5, militaryStrength: 30, colonialResource: "Arab regional diplomacy", relations: 25, trade: 0.1, defensePact: false, militaryAccess: false, economicAgreement: false, embargo: false, boycotted: false, war: false, borderTension: 10, sanctions: 0 }
    ];
    game.intelligenceSystem = {
        agency: "Political and community networks",
        domestic: 20, foreign: 12, cyber: 0, counterIntel: 8,
        activeWiretaps: new Set(), discoveredSecrets: new Set(), rumors: [], cases: []
    };
    game.characters = [
        { id: 1, name: "Amin al-Husayni", gender: "Male", houseId: "house_vance", type: "family", role: "Grand Mufti of Jerusalem; Arab Higher Committee Chairman", age: 40, health: 78, opinion: 100, ambition: 90, ambitionGoal: "Secure Palestinian political rights", secretAmbition: "No private ambition recorded", personalLoyalty: 100, dynasticLoyalty: 100, fear: 0, followers: 85000, powerBase: "Arab Higher Committee", ideology: { economic: 0, authoritarian: 0, traditional: 10, nationalist: 40, centralized: 20 }, claimStrength: 100, militarySupport: 8, aristocraticSupport: 65, publicSupport: 60, traits: ["Diplomatic", "Ambitious"], isPlayer: true, status: "Active", married: false, spouseId: null, children: [], hiddenAmbition: 50, secret: "No private dossier", memory: [{ year: 1936, delta: 0, reason: "Arab Higher Committee leadership" }], baseStats: { diplomacy: 15, martial: 8, stewardship: 11, intrigue: 10, learning: 13 } },
        { id: 2, name: "Jamal al-Husayni", gender: "Male", houseId: "house_vance", type: "family", role: "Arab Higher Committee Secretary", age: 42, health: 82, opinion: 78, ambition: 75, ambitionGoal: "Advance Palestinian representation", secretAmbition: "No private ambition recorded", personalLoyalty: 78, dynasticLoyalty: 80, fear: 0, followers: 28000, powerBase: "Political organization", ideology: { economic: 0, authoritarian: 0, traditional: 10, nationalist: 35, centralized: 18 }, claimStrength: 65, militarySupport: 8, aristocraticSupport: 55, publicSupport: 50, traits: ["Diligent", "Diplomatic"], isPlayer: false, status: "Active", married: false, children: [], hiddenAmbition: 45, secret: "No private dossier", memory: [{ year: 1936, delta: 0, reason: "Arab Higher Committee leadership" }], baseStats: { diplomacy: 13, martial: 8, stewardship: 11, intrigue: 9, learning: 12 } },
        { id: 3, name: "Awni Abd al-Hadi", gender: "Male", houseId: "house_qamar", type: "cabinet", role: "Istiqlal Party leader", age: 46, health: 80, opinion: 62, ambition: 75, ambitionGoal: "Secure national independence", secretAmbition: "No private ambition recorded", personalLoyalty: 62, dynasticLoyalty: 60, fear: 0, followers: 18000, powerBase: "Istiqlal Party", ideology: { economic: -5, authoritarian: -5, traditional: 0, nationalist: 40, centralized: 18 }, claimStrength: 35, militarySupport: 8, aristocraticSupport: 40, publicSupport: 55, traits: ["Honest", "Ambitious"], isPlayer: false, status: "Active", married: false, children: [], hiddenAmbition: 45, secret: "No private dossier", memory: [{ year: 1936, delta: 0, reason: "Political organizer" }], baseStats: { diplomacy: 12, martial: 8, stewardship: 10, intrigue: 9, learning: 13 } },
        { id: 4, name: "Raghib al-Nashashibi", gender: "Male", houseId: "house_berezov", type: "cabinet", role: "National Defence Party leader", age: 55, health: 76, opinion: 50, ambition: 62, ambitionGoal: "Represent Jerusalem's interests", secretAmbition: "No private ambition recorded", personalLoyalty: 45, dynasticLoyalty: 42, fear: 0, followers: 22000, powerBase: "National Defence Party", ideology: { economic: 5, authoritarian: -5, traditional: 10, nationalist: 20, centralized: 0 }, claimStrength: 30, militarySupport: 4, aristocraticSupport: 65, publicSupport: 42, traits: ["Diplomatic", "Calm"], isPlayer: false, status: "Active", married: false, children: [], hiddenAmbition: 40, secret: "No private dossier", memory: [{ year: 1936, delta: 0, reason: "Political leadership" }], baseStats: { diplomacy: 12, martial: 7, stewardship: 12, intrigue: 9, learning: 10 } },
        { id: 5, name: "Musa Alami", gender: "Male", houseId: "house_northreach", type: "cabinet", role: "Palestinian public official", age: 39, health: 82, opinion: 60, ambition: 65, ambitionGoal: "Build Palestinian civic capacity", secretAmbition: "No private ambition recorded", personalLoyalty: 60, dynasticLoyalty: 60, fear: 0, followers: 12000, powerBase: "Civic and public-service networks", ideology: { economic: 0, authoritarian: -5, traditional: 0, nationalist: 25, centralized: 5 }, claimStrength: 15, militarySupport: 4, aristocraticSupport: 38, publicSupport: 42, traits: ["Diligent", "Calm"], isPlayer: false, status: "Active", married: false, children: [], hiddenAmbition: 40, secret: "No private dossier", memory: [{ year: 1936, delta: 0, reason: "Public service" }], baseStats: { diplomacy: 10, martial: 7, stewardship: 14, intrigue: 8, learning: 12 } },
        { id: 6, name: "Arthur Wauchope", gender: "Male", houseId: "house_valerian", type: "cabinet", role: "British High Commissioner", age: 61, health: 75, opinion: 20, ambition: 45, ambitionGoal: "Maintain Mandate administration", secretAmbition: "No private ambition recorded", personalLoyalty: 0, dynasticLoyalty: 0, fear: 0, followers: 45000, powerBase: "British Mandate Administration", ideology: { economic: 5, authoritarian: 15, traditional: 5, nationalist: 0, centralized: 20 }, claimStrength: 0, militarySupport: 70, aristocraticSupport: 35, publicSupport: 18, traits: ["Diligent", "Calm"], isPlayer: false, status: "Active", married: false, children: [], hiddenAmbition: 40, secret: "No private dossier", memory: [{ year: 1936, delta: 0, reason: "British High Commissioner" }], baseStats: { diplomacy: 12, martial: 8, stewardship: 12, intrigue: 8, learning: 12 } },
        { id: 7, name: "David Ben-Gurion", gender: "Male", houseId: "house_northreach", type: "cabinet", role: "Jewish Agency Executive", age: 49, health: 78, opinion: 30, ambition: 70, ambitionGoal: "Represent Jewish community interests", secretAmbition: "No private ambition recorded", personalLoyalty: 0, dynasticLoyalty: 0, fear: 0, followers: 40000, powerBase: "Jewish Agency", ideology: { economic: 5, authoritarian: 5, traditional: 0, nationalist: 30, centralized: 15 }, claimStrength: 0, militarySupport: 5, aristocraticSupport: 40, publicSupport: 35, traits: ["Diligent", "Ambitious"], isPlayer: false, status: "Active", married: false, children: [], hiddenAmbition: 40, secret: "No private dossier", memory: [{ year: 1936, delta: 0, reason: "Jewish Agency Executive" }], baseStats: { diplomacy: 11, martial: 9, stewardship: 12, intrigue: 10, learning: 11 } }
    ];
    const palestinianWomen = [
        ["Mariam Khalidi", "Educator and Jerusalem civic organizer", "Expand Palestinian girls' education"],
        ["Tarab Abdul Hadi", "Women's movement organizer", "Build a national women's committee"],
        ["Matiel Mughannam", "Community organizer and writer", "Secure relief and political voice for women"],
        ["Khadija Nakhleh", "Rural relief organizer", "Protect village livelihoods"],
        ["Salma Tuqan", "Nablus civic organizer", "Coordinate town and village committees"]
    ];
    palestinianWomen.forEach(([name, role, ambitionGoal], index) => game.characters.push({
        id: 8 + index, name, gender: "Female", culture: "Palestinian Arab", religion: index === 2 ? "Christian" : "Muslim",
        houseId: "house_northreach", type: "political", role, age: 28 + index * 5, health: 76 + index * 3,
        opinion: 55 + index * 3, ambition: 68 + index * 4, ambitionGoal, personalLoyalty: 65,
        dynasticLoyalty: 0, fear: 8, followers: 7000 + index * 2400, powerBase: "Women's civic committees",
        ideology: { economic: -4, authoritarian: -8, traditional: -4, nationalist: 28, centralized: 8 },
        claimStrength: 0, militarySupport: 0, aristocraticSupport: 18, publicSupport: 48 + index * 3,
        traits: [index % 2 ? "Diplomatic" : "Diligent", "Ambitious"], isPlayer: false, status: "Active", married: false,
        children: [], hiddenAmbition: 55, secret: "Maintains a discreet network of local organizers.",
        memory: [{ year: 1936, delta: 0, reason: "Community organizing" }], baseStats: { diplomacy: 11, martial: 4, stewardship: 11, intrigue: 9, learning: 12 }
    }));
    const jewishLeaders = [
        ["Chaim Weizmann", "Zionist leader and diplomat", "Secure international support for Jewish national aspirations", 62],
        ["Golda Meyerson", "Histadrut labor organizer", "Expand Jewish labor and social institutions", 38],
        ["Henrietta Szold", "Hadassah founder and social worker", "Build health and welfare services", 76],
        ["Moshe Sharett", "Jewish Agency political department", "Strengthen diplomatic representation", 41],
        ["Dov Hoz", "Labor Zionist organizer", "Coordinate community defense and labor networks", 38]
    ];
    jewishLeaders.forEach(([name, role, ambitionGoal, age], index) => game.characters.push({
        id: 13 + index, name, gender: index === 1 || index === 2 ? "Female" : "Male", culture: "Jewish Palestinian", religion: "Jewish",
        houseId: "house_northreach", type: "political", role, age, health: 72 + index * 4, opinion: 46 + index * 4,
        ambition: 65 + index * 5, ambitionGoal, personalLoyalty: 0, dynasticLoyalty: 0, fear: 12,
        followers: 12000 + index * 4500, powerBase: index === 2 ? "Hadassah and welfare networks" : "Jewish Agency and labor networks",
        ideology: { economic: -3, authoritarian: 2, traditional: 0, nationalist: 25, centralized: 12 }, claimStrength: 0,
        militarySupport: index === 4 ? 18 : 5, aristocraticSupport: 35, publicSupport: 42 + index * 3,
        traits: [index % 2 ? "Diplomatic" : "Diligent", "Ambitious"], isPlayer: false, status: "Active", married: false,
        children: [], hiddenAmbition: 52, secret: "Keeps private correspondence with community leaders.",
        memory: [{ year: 1936, delta: 0, reason: "Public and community leadership" }], baseStats: { diplomacy: 12, martial: 6, stewardship: 12, intrigue: 9, learning: 13 }
    }));
    const britishOfficials = [
        ["Eleanor Rathbone", "British MP and advocate for refugees", "Press Parliament for humanitarian protections"],
        ["John Chancellor", "Former High Commissioner", "Restore confidence in Mandate administration"],
        ["Charles Tegart", "Security adviser", "Expand police intelligence and infrastructure"]
    ];
    britishOfficials.forEach(([name, role, ambitionGoal], index) => game.characters.push({
        id: 18 + index, name, gender: index === 0 ? "Female" : "Male", culture: "British", religion: index === 0 ? "Christian" : "Anglican",
        houseId: "house_valerian", type: "political", role, age: 48 + index * 7, health: 75,
        opinion: 35 + index * 5, ambition: 52 + index * 7, ambitionGoal, personalLoyalty: 0, dynasticLoyalty: 0,
        fear: 18, followers: 9000 + index * 6000, powerBase: "British Mandate Administration",
        ideology: { economic: 8, authoritarian: 12, traditional: 8, nationalist: 3, centralized: 15 }, claimStrength: 0,
        militarySupport: 24 + index * 12, aristocraticSupport: 38, publicSupport: 24,
        traits: [index === 2 ? "Calculating" : "Diplomatic", "Ambitious"], isPlayer: false, status: "Active", married: false,
        children: [], hiddenAmbition: 45, secret: "Maintains private channels to London and local administrators.",
        memory: [{ year: 1936, delta: 0, reason: "Mandate public service" }], baseStats: { diplomacy: 12, martial: 8, stewardship: 11, intrigue: 11, learning: 12 }
    }));
    game.characters.forEach(character => {
        if (character.id <= 5) {
            character.culture = "Palestinian Arab";
            character.religion = "Muslim";
            character.government = "Palestinian Arab political leadership";
        } else if (character.id >= 8 && character.id <= 12) {
            character.culture = "Palestinian Arab";
            character.government = "Palestinian civic and women's committees";
        } else if (character.id === 6 || character.id >= 18) {
            character.culture = "British";
            character.religion ||= "Christian";
            character.government = "British Mandate Administration";
        } else {
            character.culture = "Jewish Palestinian";
            character.religion = "Jewish";
            character.government = "Jewish Agency";
        }
        game.initializeCharacterProfile(character);
    });
    game.relationships = {};
    game.marriageProposals = [];
    game.betrothedCouples = [];
    game.succession.designatedHeirId = null;
    game.usedEvents = new Set();
    game.activeEvent = null;
    game.monthActions = [];
    game.history.timeline = [];
    game.history.events = [];
    game.history.deceasedCharacters = [];
    game.history.chronicle = [
        "19 April 1936 — The Palestinian Arab general strike begins.",
        "25 April 1936 — The Arab Higher Committee is formed to coordinate Palestinian Arab political leadership under British Mandate rule."
    ];
    game.generationalTimeline = [
        { year: 1936, text: "19 April — The Palestinian Arab general strike begins." },
        { year: 1936, text: "25 April — The Arab Higher Committee is formed in Jerusalem." }
    ];
    game.log = [...game.history.chronicle];
    if (typeof game.updateSuccessionRegistry === "function") game.updateSuccessionRegistry();
    if (typeof game.updateNationalPopulationMetrics === "function") game.updateNationalPopulationMetrics();
    return game;
};

game.applyPalestine1936Scenario();

console.log("gameState.js loaded successfully. Palestine 1936 scenario initialized.");
