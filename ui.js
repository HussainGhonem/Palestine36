// ui.js – Dynamic View Renderers for 9 Navigation Systems & Generational Visual Tree

let currentMediaOutlet = 'state';

function setSafeText(id, text) {
    const el = document.getElementById(id);
    if (el) el.innerText = text;
}

function formatCampaignMoney(amount, digits = 2) {
    const value = Number(amount) || 0;
    return game.theme?.id === "palestine-1936"
        ? `P£${value.toFixed(digits)}M`
        : `$${value.toFixed(digits)}B`;
}

function switchMediaOutlet(outlet) {
    currentMediaOutlet = outlet;
    document.querySelectorAll('.media-tab-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.getElementById(`tab-press-${outlet}`);
    if (activeBtn) activeBtn.classList.add('active');
    publishNewspaper();
}

function updateUI() {
    if (typeof game.sanitizeState === 'function') game.sanitizeState();
    if (typeof syncColonizedPopulationsFromNation === 'function') syncColonizedPopulationsFromNation();
    if (typeof game.updateNationalPopulationMetrics === 'function') game.updateNationalPopulationMetrics();
    if (game.theme?.id) document.body.dataset.theme = game.theme.id;
    else delete document.body.dataset.theme;
    const bypassMonthButton = document.getElementById('btn-bypass-month');
    if (bypassMonthButton) bypassMonthButton.disabled = Boolean(game.activeEvent || game.gameOver);
    if (game.theme?.id === "palestine-1936") {
        game.theme.playerCommunity ||= "arab-higher-committee";
        const communityRelations = Number(game.theme.communityRelations);
        game.theme.communityRelations = Number.isFinite(communityRelations)
            ? Math.max(0, Math.min(100, communityRelations))
            : 35;
        game.theme.playerConduct ||= { score: 0, label: "Peaceful professional", actions: [] };
        game.theme.roleplayEventState ||= { nextAtMonth: 2, sequence: 0 };
    }
    setSafeText('game-title', game.theme?.id === "palestine-1936" ? 'PALESTINE 1936' : 'DYNASTY & STATE');
    setSafeText('game-subtitle', game.theme?.id === "palestine-1936"
        ? (game.theme.playerCommunity === "jewish-agency"
            ? 'JEWISH COMMUNITY LEADERSHIP • UNDER THE BRITISH MANDATE'
            : game.theme.alternateHistoryOutcome
            ? 'ALTERNATE HISTORY • INTERIM ADMINISTRATION'
            : game.theme.alternateHistoryDivergence
                ? (game.revolution?.revolutionDeclared ? 'ALTERNATE HISTORY • ARMED UPRISING' : 'ALTERNATE HISTORY • ARMED VOLUNTEERS')
                : 'THE GENERAL STRIKE • UNDER THE BRITISH MANDATE')
        : 'A GENERATIONAL STATE SIMULATOR');
    if (game.theme?.id === "palestine-1936") {
        setSafeText('historical-setting-note', game.theme.alternateHistoryOutcome
            ? game.theme.historicalNote
            : game.theme.alternateHistoryDivergence || game.theme.historicalNote);
    }

    // Sanitize any non-finite numeric state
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

    const ruler = (typeof getRulerCharacter === 'function' ? getRulerCharacter() : game.characters.find(x => x.isPlayer && (x.status === "Active" || x.status === "Alive"))) || game.characters.find(c => c.status === "Active" || c.status === "Alive");
    if (ruler) {
        const leaderTitle = game.theme?.leaderTitle;
        setSafeText('ruler-title-name', leaderTitle
            ? `${leaderTitle} — ${ruler.name}`
            : `${ruler.role && ruler.role.includes("Grand Duke") ? "" : "Grand Duke "}${ruler.name}`);
    }
    const jewishCampaign = game.theme?.playerCommunity === "jewish-agency";
    setSafeText('game-title', jewishCampaign ? 'JEWISH AGENCY • 1936' : 'PALESTINE 1936');
    setSafeText('game-subtitle', jewishCampaign
        ? 'JEWISH COMMUNITY LEADERSHIP • UNDER THE BRITISH MANDATE'
        : 'THE GENERAL STRIKE • UNDER THE BRITISH MANDATE');
    setSafeText('dynasty-icon', game.theme?.id === "palestine-1936" ? (jewishCampaign ? 'J' : 'A') : 'V');
    setSafeText('dynasty-name', game.theme?.id === "palestine-1936"
        ? `${game.dynasty?.name || (jewishCampaign ? 'Jewish Agency' : 'Arab Higher Committee')} • ${game.realm?.name || 'Palestine (British Mandate)'}`
        : `${game.dynasty?.name || 'Community Leadership'} of ${game.realm?.name || 'Palestine'} • ${game.realm?.government || 'British Mandate'} • ${game.realm?.difficulty || 'Normal'}`);
    const leadSupport = jewishCampaign
        ? Number(game.theme.jewishCampaign?.support) || 48
        : Number(game.revolution?.popularSupport) || 52;
    setSafeText('campaign-lead-party', `${jewishCampaign ? 'Jewish Agency' : 'Arab Higher Committee'}: ${Math.round(leadSupport)}%`);
    setSafeText('campaign-other-parties', jewishCampaign
        ? `Community councils and labor groups: ${Math.round(100 - leadSupport)}%`
        : `Other political organizations: ${Math.round(100 - leadSupport)}%`);
    setSafeText('campaign-actions-title', jewishCampaign ? 'Jewish Community Council & Political Conduct' : 'Political Movement & Campaign Conduct');
    setSafeText('dynasty-view-title', jewishCampaign ? 'JEWISH AGENCY — COMMUNITY COUNCIL' : 'ARAB HIGHER COMMITTEE — LEADERSHIP NETWORK');
    setSafeText('succession-dashboard-title', jewishCampaign ? 'Agency Leadership & Community Organization' : 'Leadership Continuity & Political Skills');
    setSafeText('dyn-prestige-label', jewishCampaign ? 'Agency Standing' : 'Movement Standing');
    setSafeText('dyn-wealth-label', jewishCampaign ? 'Agency Funds' : 'Committee Funds');
    setSafeText('dyn-favor-label', jewishCampaign ? 'Community Support' : 'Public Support');
    setSafeText('dyn-influence-label', jewishCampaign ? 'Mandate Engagement' : 'Political Influence');
    setSafeText('dyn-security-label', jewishCampaign ? 'Community Protection' : 'Leadership Continuity');
    const marriagePanel = document.getElementById('marriage-panel');
    if (marriagePanel) marriagePanel.style.display = jewishCampaign ? 'none' : '';
    if (game.theme?.id === "palestine-1936") {
        document.title = jewishCampaign ? "Palestine, 1936 — Jewish Agency" : "Palestine, 1936 — The General Strike";
    }

    setSafeText('stat-treasury', formatCampaignMoney(game.realm?.treasury ?? 10, 2));
    setSafeText('stat-treasury-label', jewishCampaign ? 'AGENCY FUNDS' : 'COMMITTEE FUNDS');
    setSafeText('stat-gdp', formatCampaignMoney(game.realm?.gdp ?? 80, 1));
    setSafeText('stat-debt', formatCampaignMoney(game.budget?.sovereignDebt ?? 5, 1));
    setSafeText('stat-debt-label', game.theme?.alternateHistoryOutcome ? 'PUBLIC LIABILITIES' : 'MANDATE DEBT');
    setSafeText('stat-currency', game.theme?.id === "palestine-1936"
        ? "P£ at sterling parity"
        : `1 KR = $${(game.currency?.usdExchange ?? 0.25).toFixed(2)}`);
    setSafeText('stat-legitimacy', `${jewishCampaign ? game.dynasty?.influence ?? 54 : game.realm?.legitimacy ?? 0}%`);
    setSafeText('stat-legitimacy-label', jewishCampaign ? 'AGENCY INFLUENCE' : 'MOVEMENT LEGITIMACY');
    setSafeText('stat-stability', `${(game.realm?.stability ?? 0).toFixed(0)}%`);
    setSafeText('stat-approval', `${jewishCampaign ? game.theme.jewishCampaign?.support ?? 48 : game.realm?.approval ?? 0}%`);
    setSafeText('stat-approval-label', jewishCampaign ? 'COMMUNITY APPROVAL' : 'APPROVAL');
    setSafeText('stat-coup', `${game.theme?.id === "palestine-1936"
        ? (game.revolution?.governmentResponse ?? 45).toFixed(0)
        : (game.military?.coupRisk ?? 8).toFixed(0)}%`);
    setSafeText('stat-coup-label', game.theme?.alternateHistoryOutcome ? 'TRANSITION PRESSURE' : 'MANDATE PRESSURE');
    setSafeText('stat-prestige', `${game.realm?.prestige ?? 0}`);
    setSafeText('stat-stress', `${game.realm?.stress ?? 0}/100`);

    setSafeText('dash-parliament', `${game.theme?.id === "palestine-1936" ? game.dynasty?.influence ?? 54 : game.politics?.parliamentSupport ?? 54}%`);
    setSafeText('dash-parliament-label', jewishCampaign ? 'AGENCY INFLUENCE' : 'POLITICAL INFLUENCE');
    setSafeText('dash-trust-label', jewishCampaign ? 'Intercommunal trust' : 'Trust');
    setSafeText('dash-opposition-label', jewishCampaign ? 'Other groups' : 'Other blocs');
    setSafeText('dash-parl-trust', `${jewishCampaign ? game.theme.communityRelations : game.politics?.parliamentaryTrust ?? 48}%`);
    setSafeText('dash-opp', `${game.politics?.opposition ?? 31}%`);
    setSafeText('dash-rep', jewishCampaign
        ? `${game.theme.jewishCampaign?.support ?? 48}%`
        : game.theme?.id === "palestine-1936" ? `${game.realm?.reputation ?? 55}%` : `${game.realm?.reputation ?? 65}`);
    setSafeText('dash-fear', jewishCampaign
        ? `${game.theme.communityRelations}%`
        : `${game.theme?.id === "palestine-1936" ? game.revolution?.popularSupport ?? 52 : game.realm?.fear ?? 30}%`);
    setSafeText('dash-corruption', jewishCampaign
        ? `${game.theme.jewishCampaign?.relief ?? 0}%`
        : `${game.theme?.id === "palestine-1936" ? game.realm?.unemployment ?? 12 : game.corruptionSystem?.corruption ?? 28}%`);
    setSafeText('dash-public-label', jewishCampaign ? 'JEWISH COMMUNITY SUPPORT' : 'PUBLIC CONFIDENCE');
    setSafeText('dash-support-label', jewishCampaign ? 'Intercommunal trust' : 'Movement support');
    setSafeText('dash-corruption-label', jewishCampaign ? 'Civic relief' : 'Economic strain');
    setSafeText('dash-legitimacy-label', jewishCampaign ? 'COMMUNITY PROTECTION' : 'MOVEMENT LEGITIMACY');
    setSafeText('dash-econ', `${(game.realm?.inflation ?? 3.4).toFixed(1)}% / ${(game.realm?.unemployment ?? 6.8).toFixed(1)}%`);
    setSafeText('dash-regime', `${game.constitution?.headOfState ?? 'Monarchic'}`);
    setSafeText('dash-legitimacy', `${jewishCampaign ? game.theme.jewishCampaign?.security ?? 35 : game.realm?.legitimacy ?? 72}%`);
    setSafeText('dash-security', `${jewishCampaign ? game.theme.playerConduct?.score ?? 0 : game.dynasty?.successionSecurity ?? 83}%`);
    setSafeText('dash-rev', `${jewishCampaign ? game.theme.jewishCampaign?.diplomacy ?? 35 : (game.regime?.revolutionaryPressure ?? 14).toFixed(0)}%`);
    setSafeText('dash-rev-label', jewishCampaign ? 'MANDATE ENGAGEMENT' : game.theme?.alternateHistoryOutcome ? 'TRANSITION PRESSURE' : 'MANDATE PRESSURE');
    setSafeText('dash-continuity-label', jewishCampaign ? 'Political conduct' : 'Leadership continuity');
    setSafeText('dash-community-label', jewishCampaign ? 'Civic relief' : 'Community organization');
    setSafeText('dash-judiciary', game.theme?.id === "palestine-1936"
        ? `${jewishCampaign ? game.theme.jewishCampaign?.relief ?? 0 : game.revolution?.organization ?? 35}%`
        : `${game.constitution?.judiciaryIndependence ?? 'Medium'}`);

    renderCourt();
    renderBudgetLedger();
    renderMilitaryProcurement();
    renderMilitaryManpower();
    renderNationalWorkforce();
    renderCorporations();
    renderConstitutionEditor();
    renderMilitaryBranches();
    renderDiplomacyPowers();
    renderProjects();
    renderBlackProjects();
    renderPartiesAndParliament();
    renderDemographicsAndPolls();
    renderFactions();
    renderCommodities();
    renderDynastyView();
    renderCompetingHouses();
    renderMarriageProposals();
    renderDynastyTreeVisualizer();
    renderGenerationalTimeline();
    renderSuccessionDashboard();
    renderIntelligenceDashboard();
    renderLegacyHistory();
    renderRevolutionDashboard();
    publishNewspaper();
    const gameOverScreen = document.getElementById('dynasty-game-over');
    if (gameOverScreen) gameOverScreen.style.display = game.gameOver ? 'flex' : 'none';
}

function renderCourt() {
    const list = document.getElementById('court-list');
    if (!list) return;
    list.innerHTML = "";
    const jewishCampaign = game.theme?.playerCommunity === "jewish-agency";
    const filtered = game.characters.filter(c =>
        c.type === game.currentTab &&
        !game.isCharacterDeceased(c) &&
        (!jewishCampaign || game.currentTab !== "family" || c.houseId === "house_jewish_agency")
    );

    filtered.forEach(c => {
        let color = c.opinion >= 60 ? 'var(--success)' : (c.opinion <= 35 ? 'var(--danger)' : 'var(--accent-gold)');
        let statusBadge = c.status === "Imprisoned" ? "<span style='color:var(--danger);font-size:0.7rem'>[PRISON]</span>" : "";
        const lifeStage = game.getLifeStage(c.age);

        list.innerHTML += `
            <div class="char-card" onclick="openCharModal(${c.id})">
                <div class="char-header">
                    <span class="char-name">${c.name} (${c.age}) ${statusBadge}</span>
                    <span class="char-opinion" style="color:${color}">${c.isPlayer ? 'YOU' : c.opinion + ' Op.'}</span>
                </div>
                <div class="char-role">${c.role} • <small style="color:var(--accent-gold);">${lifeStage}</small> • ${c.gender || 'Unknown'} ${c.married ? '• 💍' : ''}</div>
                <div class="char-metrics">
                    <span>Dip ${c.stats?.diplomacy || 0}</span>
                    <span>Mar ${c.stats?.martial || 0}</span>
                    <span>Stew ${c.stats?.stewardship || 0}</span>
                    <span>Claim ${c.claimStrength}%</span>
                </div>
                <div style="display:flex; gap:4px; margin-top:5px; flex-wrap:wrap;">
                    ${(c.traits || []).map(t => `<span class="trait-tag">${t}</span>`).join('')}
                </div>
            </div>
        `;
    });
}

function renderBudgetLedger() {
    const container = document.getElementById('budget-ledger-container');
    if (!container) return;
    const rev = game.budget.revenue;
    const exp = game.budget.expenditure;
    const net = rev.total - exp.total;
    if (game.theme?.id === "palestine-1936") {
        const interimAdministration = game.theme.alternateHistoryOutcome;
        const allocations = [
            ["healthcare", "Community health", exp.healthcare],
            ["infrastructure", "Roads, ports, and public works", exp.infrastructure],
            ["education", "Schools and civic education", exp.education],
            ["administration", "Committee and local administration", exp.administration]
        ];
        const infrastructureGrowthBonus = Math.min(0.004, Math.max(0, Number(exp.infrastructure) || 0) * 0.0025);
        const monthlySupportGain = Math.min(
            0.6,
            Math.max(0, (Number(exp.healthcare) || 0) - 0.1) * 0.5 +
            Math.max(0, (Number(exp.education) || 0) - 0.1) * 0.5
        );
        const publicWorksReturn = Math.min(0.05, Math.max(0, Number(exp.infrastructure) || 0) * 0.05);
        const communityWorksReturn = Number(rev.communityWorksReturn) || 0;
        const communityWorksMaintenance = Number(exp.communityWorksMaintenance) || 0;
        container.innerHTML = `
            <div class="historical-briefing">
                <strong>${interimAdministration ? "Interim administration accounts" : "Committee accounts"} — modeled values in P£ millions</strong>
                <span>${interimAdministration ? "These are modeled public-resource flows for the alternate-history interim administration." : "These represent political-organization and public-resource flows, not a sovereign Palestinian state budget."}</span>
            </div>
            <div class="budget-summary">
                <div>Monthly receipts <strong>${formatCampaignMoney(rev.total)}</strong></div>
                <div>Monthly outlays <strong>${formatCampaignMoney(exp.total)}</strong></div>
                <div>Monthly balance <strong>${formatCampaignMoney(net)}</strong></div>
                <div>Outstanding liabilities <strong>${formatCampaignMoney(game.budget.sovereignDebt)}</strong></div>
                <div>Community works receipts <strong>${formatCampaignMoney(communityWorksReturn)}/month</strong></div>
                <div>Community works maintenance <strong>${formatCampaignMoney(communityWorksMaintenance)}/month</strong></div>
            </div>
            <div class="historical-briefing">
                <strong>What these allocations do</strong>
                <span>Community health affects modeled births and deaths. Existing community health and education allocations gradually raise local support; current estimated gain is +${monthlySupportGain.toFixed(2)} points/month. Public infrastructure funding affects regional infrastructure condition and modeled GDP growth. Completed community works add district-specific benefits and incur the maintenance shown above; citrus market receipts fluctuate with prices and local transport access. Build speed responds to administration, treasury, corruption, stability, district links, workforce, and concurrent works; overruns or local opposition can be addressed with extra funds, consultation, or a delay. Armed volunteers require P£5,000 per person each month; current total upkeep is ${formatCampaignMoney(exp.volunteerMaintenance || 0)}.</span>
            </div>
            <h4 style="color:var(--accent-gold);margin:10px 0 6px;">Monthly public-resource allocations</h4>
            ${allocations.map(([key, label, amount]) => `
                <div class="budget-allocation">
                    <span>${label}</span>
                    <strong>${formatCampaignMoney(amount)}</strong>
                    <span>
                        <button class="action-btn" onclick="adjustBudgetSector('${key}', 0.1)">+</button>
                        <button class="action-btn" onclick="adjustBudgetSector('${key}', -0.1)">−</button>
                    </span>
                </div>
            `).join('')}
            <div class="historical-briefing"><span>${interimAdministration ? "These modeled allocations support the interim administration's civic services and local relief." : "Population is administered by the British Mandate; these controls represent the committee's influence over voluntary funds and local relief, not taxation authority."}</span></div>
        `;
        return;
    }
    const investment = typeof getPublicInvestmentEffects === 'function'
        ? getPublicInvestmentEffects()
        : { healthcareRatio: 1, colonyHealthcareRatio: 1, militaryRatio: 1, infrastructureRatio: 1, infrastructureGrowthPenalty: 0 };
    const investmentStatus = ratio => ratio < 1 ? 'Underfunded' : ratio > 1 ? 'Above baseline' : 'At baseline';
    const investmentColor = ratio => ratio < 1 ? 'var(--danger)' : 'var(--success)';
    const debtCeiling = typeof game.getSovereignDebtCeiling === 'function'
        ? game.getSovereignDebtCeiling()
        : Math.max(10, (Number(game.realm?.gdp) || 0) * 0.9);
    const debt = Math.max(0, Number(game.budget.sovereignDebt) || 0);
    const debtRatio = debtCeiling > 0 ? Math.min(100, (debt / debtCeiling) * 100) : 0;

    container.innerHTML = `
        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; font-size:0.82rem; margin-bottom:12px; background:#0b1120; padding:10px; border-radius:6px; border:1px solid #1e293b;">
            <div><span style="color:var(--text-muted)">REVENUES</span>: <strong style="color:var(--success)">+$${rev.total.toFixed(2)}B/mo</strong></div>
            <div><span style="color:var(--text-muted)">EXPENDITURES</span>: <strong style="color:var(--danger)">-$${exp.total.toFixed(2)}B/mo</strong></div>
            <div><span style="color:var(--text-muted)">NET MONTHLY</span>: <strong style="color:${net >= 0 ? 'var(--success)' : 'var(--danger)'}">${net >= 0 ? '+' : ''}$${net.toFixed(2)}B/mo</strong></div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; font-size:0.75rem; margin-bottom:12px;">
            <div style="background:#070a12; padding:8px; border-radius:4px;">
                <h5 style="color:var(--success); margin-bottom:4px;">Itemized Monthly Revenues</h5>
                <div>• Corporate Tax Yield: <strong>$${rev.corporateTax.toFixed(2)}B</strong></div>
                <div>• Energy State Exports: <strong>$${rev.energyExports.toFixed(2)}B</strong></div>
                <div>• Customs & Ports Tariffs: <strong>$${rev.customsTariffs.toFixed(2)}B</strong></div>
            </div>
            <div style="background:#070a12; padding:8px; border-radius:4px;">
                <h5 style="color:var(--danger); margin-bottom:4px;">Itemized Monthly Expenditures</h5>
                <div>• Military Budget: <strong>$${exp.military.toFixed(2)}B</strong> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('military', 0.1)">+</button> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('military', -0.1)">-</button></div>
                <div>• State Healthcare & Welfare: <strong>$${exp.healthcare.toFixed(2)}B</strong> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('healthcare', 0.1)">+</button> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('healthcare', -0.1)">-</button></div>
                <div>• Colony Healthcare: <strong>$${(Number(exp.colonyHealthcare) || 0).toFixed(2)}B</strong> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('colonyHealthcare', 0.1)">+</button> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('colonyHealthcare', -0.1)">-</button> <small>(${(game.colonies || []).length} colonies)</small></div>
                <div>• Care for Wounded Forces: <strong>$${(exp.woundedCare || 0).toFixed(5)}B</strong> <small>(${Math.floor(game.military?.wounded || 0).toLocaleString()} patients • $20k each/month)</small></div>
                <div>• Prison Operations: <strong>$${(exp.prisonOperations || 0).toFixed(5)}B</strong> <small>(${((game.prisons?.militaryPrisoners || 0) + (game.prisons?.revolutionaryPrisoners || 0) + (game.prisons?.civilianPrisoners || 0)).toLocaleString()} inmates)</small></div>
                <div>• Infrastructure Works: <strong>$${exp.infrastructure.toFixed(2)}B</strong> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('infrastructure', 0.1)">+</button> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('infrastructure', -0.1)">-</button></div>
                <div>• Education & R&D: <strong>$${exp.education.toFixed(2)}B</strong> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('education', 0.1)">+</button> <button class="action-btn" style="padding:1px 4px; font-size:0.65rem;" onclick="adjustBudgetSector('education', -0.1)">-</button></div>
            <div>• Debt Servicing (Interest): <strong>$${exp.debtServicing.toFixed(2)}B</strong> <small>(${((game.budget.effectiveInterestRate || game.config.bondInterestRate) * 100).toFixed(1)}% annual)</small></div>
            </div>
        </div>
        <div style="font-size:0.74rem;background:#0b1120;padding:8px;border-radius:4px;border:1px solid #1e293b;">
            <strong style="color:var(--accent-gold);">Sovereign debt:</strong>
            $${debt.toFixed(2)}B / $${debtCeiling.toFixed(2)}B borrowing limit (${debtRatio.toFixed(0)}%)
            ${game.realm.bankrupt ? ` • <strong style="color:var(--danger);">Insolvent: $${Number(game.realm.unpaidBills || 0).toFixed(2)}B unpaid</strong>` : ''}
            ${game.realm.bankrupt ? `<div style="margin-top:7px;color:var(--text-muted);">Bankruptcy restructures half of sovereign debt, settles unpaid bills, and cuts military, infrastructure, and education allocations by 15%. Stability, approval, and inflation also worsen.</div><button class="action-btn" style="margin-top:6px;border-color:var(--danger);color:var(--danger);" onclick="declareSovereignBankruptcy()">Declare Bankruptcy & Restructure Debt</button>` : ''}
        </div>
        <div style="font-size:0.74rem;background:#0b1120;padding:8px;border-radius:4px;border:1px solid #1e293b;margin-top:6px;">
            <strong style="color:var(--accent-gold);">Population-scaled public investment (monthly):</strong>
            <span style="color:${investmentColor(investment.healthcareRatio)};"> State healthcare ${investmentStatus(investment.healthcareRatio)} ($${exp.healthcare.toFixed(2)}B / $${(investment.requiredHealthcare || 0).toFixed(2)}B for ${(game.provinces || []).reduce((total, province) => total + (Number(province.population) || 0), 0).toFixed(1)}M state residents)</span> •
            <span style="color:${investmentColor(investment.colonyHealthcareRatio)};"> Colony healthcare ${investmentStatus(investment.colonyHealthcareRatio)} ($${(Number(exp.colonyHealthcare) || 0).toFixed(2)}B / $${(investment.requiredColonyHealthcare || 0).toFixed(2)}B for ${(game.colonies || []).reduce((total, colony) => total + (Number(colony.population) || 0), 0).toFixed(1)}M colony residents)</span> •
            <span style="color:${investmentColor(investment.militaryRatio)};"> Military ${investmentStatus(investment.militaryRatio)} ($${exp.military.toFixed(2)}B / $${(investment.requiredMilitary || 0).toFixed(2)}B for ${Math.floor(game.military?.manpower || 0).toLocaleString()} personnel)</span> •
            <span style="color:${investmentColor(investment.infrastructureRatio)};"> Infrastructure ${investmentStatus(investment.infrastructureRatio)} ($${exp.infrastructure.toFixed(2)}B / $${(investment.requiredInfrastructure || 0).toFixed(2)}B for ${Number(game.demographics?.totalPopulation || 0).toFixed(1)}M people)</span>
            ${investment.infrastructureGrowthPenalty ? ` • GDP growth penalty: ${(investment.infrastructureGrowthPenalty * 100).toFixed(2)} percentage points/month` : ''}
        </div>
        ${(game.budget.lastAutomaticBorrowing || 0) > 0 ? `<div style="font-size:0.74rem;color:var(--warning);margin-top:6px;">Automatic borrowing this month: $${game.budget.lastAutomaticBorrowing.toFixed(2)}B to cover an unfunded deficit.</div>` : ''}
        ${(game.budget.lastUnpaidDeficit || 0) > 0 ? `<div style="font-size:0.74rem;color:var(--danger);margin-top:6px;">$${game.budget.lastUnpaidDeficit.toFixed(2)}B could not be borrowed this month because the debt limit was reached.</div>` : ''}
    `;
}

function renderCorporations() {
    const grid = document.getElementById('corporations-grid');
    if (!grid) return;
    grid.innerHTML = "";
    game.corporations.forEach(c => {
        const ceo = game.characters.find(ch => ch.id === c.ceoId && !game.isCharacterDeceased(ch));
        grid.innerHTML += `
            <div class="dash-card">
                <h4 style="color:var(--accent-gold); margin-bottom:2px;">${c.name.toUpperCase()}</h4>
                <p style="font-size:0.72rem; color:var(--text-muted);">Sector: ${c.sector} • CEO: <strong>${ceo ? ceo.name : 'Unknown'}</strong></p>
                <div style="font-size:0.78rem; margin:4px 0;">Valuation: <strong style="color:white">$${c.valuation}B</strong></div>
                <div style="font-size:0.72rem; color:var(--accent-blue); margin-bottom:8px;">Lobbying Influence: <strong>${c.influence}%</strong></div>
                <div style="display:flex; gap:6px;">
                    <button class="action-btn" style="flex:1; font-size:0.7rem; text-align:center;" onclick="investInCorporation('${c.id}')">📈 Invest $0.5B</button>
                    <button class="action-btn primary" style="flex:1; font-size:0.7rem; text-align:center; border-color:var(--danger);" onclick="nationalizeCorporation('${c.id}')">⚡ Nationalize</button>
                </div>
            </div>
        `;
    });
}

function renderConstitutionEditor() {
    const container = document.getElementById('constitution-editor-container');
    if (!container) return;
    const consti = game.constitution;
    if (game.theme?.id === "palestine-1936") {
        const interimAdministration = game.theme.alternateHistoryOutcome;
        container.innerHTML = `
            <div class="historical-briefing">
                <strong>${interimAdministration ? "Interim Palestinian administration" : "British Mandate administration"}</strong>
                <span>${interimAdministration ? "Alternate-history outcome: interim Palestinian leaders are building civic institutions while the territory's international status remains unresolved." : "Palestine has no elected national Palestinian legislature or sovereign Palestinian government in this scenario. The High Commissioner and British Mandate authorities retain executive and security powers; the Arab Higher Committee organizes political representation and public action."}</span>
            </div>
            <div class="dash-card">
                <h4 style="color:white;">Current political framework</h4>
                <p style="font-size:0.75rem;color:var(--accent-gold);margin:5px 0;">${consti.headOfState}</p>
                <p style="font-size:0.75rem;color:var(--text-muted);">${consti.parliamentPower}</p>
            </div>
        `;
        return;
    }
    container.innerHTML = `
        <div class="dash-card">
            <h4 style="color:white;">Head of State Power</h4>
            <p style="font-size:0.75rem; color:var(--accent-gold); margin:4px 0;">Current: ${consti.headOfState}</p>
            <small>Choose between executive control, compromise, or parliamentary legitimacy.</small>
            <button class="action-btn" onclick="amendConstitution('headOfState', 'Monarchic Supreme Executive')">Crown Executive (+stability, +control)</button>
            <button class="action-btn" onclick="amendConstitution('headOfState', 'Constitutional Crown')">Constitutional Crown (+approval, +parliament)</button>
            <button class="action-btn" onclick="amendConstitution('headOfState', 'Ceremonial Monarch')">Ceremonial Monarch (+legitimacy, -control)</button>
        </div>
        <div class="dash-card">
            <h4 style="color:white;">Judicial Independence</h4>
            <p style="font-size:0.75rem; color:var(--accent-gold); margin:4px 0;">Current: ${consti.judiciaryIndependence}</p>
            <small>Courts can serve the Crown, balance power, or become fully independent.</small>
            <button class="action-btn" onclick="amendConstitution('judiciaryIndependence', 'Royal Courts')">Royal Courts (+stability, +control)</button>
            <button class="action-btn" onclick="amendConstitution('judiciaryIndependence', 'Medium Independent Bench')">Balanced Courts (+legitimacy)</button>
            <button class="action-btn" onclick="amendConstitution('judiciaryIndependence', 'Independent Supreme Bench')">Empower Judiciary (+legitimacy, -control)</button>
        </div>
        <div class="dash-card">
            <h4 style="color:white;">Emergency Powers Status</h4>
            <p style="font-size:0.75rem; color:${consti.emergencyActive ? 'var(--danger)' : 'var(--success)'}; margin:4px 0;">State: ${consti.emergencyActive ? 'ACTIVE DECREE' : 'Standard Law'}</p>
            <small>${consti.emergencyActive ? 'Immediate stability, but rising opposition and authoritarianism.' : 'Normal law: no emergency stability bonus or political backlash.'}</small>
            <button class="action-btn primary" onclick="toggleEmergencyPowers()">${consti.emergencyActive ? 'Revoke Emergency' : 'Declare Emergency'}</button>
        </div>
    `;
}

function renderNationalWorkforce() {
    const panel = document.getElementById('national-workforce-panel');
    if (!panel || !game.demographics) return;
    const d = game.demographics;
    const m = game.military || {};
    const mobilizationPenalty = (Number(d.mobilizationGrowthPenalty) || 0) * 100;
    const prisons = game.prisons || {};
    const prisonerCount = (prisons.militaryPrisoners || 0) + (prisons.revolutionaryPrisoners || 0) + (prisons.civilianPrisoners || 0);
    const investment = typeof getPublicInvestmentEffects === 'function'
        ? getPublicInvestmentEffects()
        : { healthcareRatio: 1 };
    const healthcareWarning = investment.healthcareRatio < 1;
    const historical = game.theme?.id === "palestine-1936";
    const detentionCost = historical
        ? (Number(prisons.currentMonthlyCost || 0) > 0 ? formatCampaignMoney(Number(prisons.currentMonthlyCost), 3) : "P£0")
        : `$${Number(prisons.currentMonthlyCost || 0).toFixed(5)}B`;
    panel.innerHTML = `
        <h3 style="color:var(--accent-gold);margin-bottom:8px;">${historical ? "Mandate Palestine Population & Civilian Workforce" : "National Population & Civilian Workforce"}</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;font-size:0.78rem;">
            <div>Total population: <strong>${Number(d.totalPopulation || 0).toFixed(1)}M</strong></div>
            <div>Working-age adults (18+): <strong>${Number(d.workingAgePopulation || 0).toFixed(1)}M</strong></div>
            <div>Adult labor force: <strong>${Number(d.laborForce || 0).toFixed(1)}M</strong></div>
            <div>Civilian workers available: <strong>${Number(d.civilianWorkforce || 0).toFixed(2)}M</strong></div>
            <div>Estimated employed: <strong>${Number(d.employedWorkforce || 0).toFixed(2)}M</strong></div>
            <div>${historical ? "Palestinian Arab armed volunteers" : "Serving in armed forces"}: <strong>${historical ? Math.floor(game.revolution?.armedManpower || 0).toLocaleString() : Math.floor(m.manpower || 0).toLocaleString()}</strong></div>
            ${historical ? "" : `<div>Revolutionary fighters: <strong>${Math.floor(game.revolution?.armedManpower || 0).toLocaleString()}</strong></div>`}
            <div>Births this month: <strong>${Math.floor(d.birthsThisMonth || 0).toLocaleString()}</strong></div>
            <div>Civilian deaths this month: <strong>${Math.floor(d.civilianDeathsThisMonth || 0).toLocaleString()}</strong></div>
            <div>Workforce GDP drag: <strong>${mobilizationPenalty.toFixed(2)} percentage points</strong></div>
        </div>
        ${healthcareWarning ? `<div style="font-size:0.74rem;color:var(--danger);margin-top:7px;">Healthcare is underfunded: births are falling and civilian deaths are rising. Current birth multiplier: ${(Number(d.birthRateMultiplier || 0) * 100).toFixed(0)}%; death multiplier: ${(Number(d.civilianDeathRateMultiplier || 1) * 100).toFixed(0)}%.</div>` : `<div style="font-size:0.72rem;color:var(--success);margin-top:7px;">Healthcare funding is sustaining baseline population health.</div>`}
        <div style="font-size:0.72rem;color:var(--text-muted);margin-top:7px;">${historical
            ? "Population figures are modeled estimates for Mandate Palestine. Political organizing and later armed activity draw on adults; minors are never eligible."
            : "Population is summed from realm provinces and colonies. Mobilization draws only on adults aged 18 or older; minors are never eligible. Active and wounded service members are excluded from civilian work; injured troops are unavailable until they recover."}</div>
        <div class="dash-card" style="padding:9px;margin-top:10px;">
            <h4 style="color:white;margin-bottom:5px;">${historical ? "Detention and Releases" : "Prison System"}</h4>
            <div style="font-size:0.76rem;">Inmates: <strong>${Math.floor(prisonerCount).toLocaleString()}</strong> / ${Math.floor(prisons.capacity || 10000).toLocaleString()} capacity • Military: ${Math.floor(prisons.militaryPrisoners || 0).toLocaleString()} • Revolutionary: ${Math.floor(prisons.revolutionaryPrisoners || 0).toLocaleString()} • Civilian: ${Math.floor(prisons.civilianPrisoners || 0).toLocaleString()}</div>
            <div style="font-size:0.76rem;margin-top:4px;">Monthly operating cost: <strong style="color:var(--warning);">${detentionCost}</strong> ${prisonerCount > (prisons.capacity || 10000) ? '• <span style="color:var(--danger);">Over capacity; stability is falling</span>' : ''}</div>
            <button class="action-btn" style="margin-top:7px;" onclick="releaseNonMilitaryPrisoners()">${historical ? "Seek release of half of non-military detainees" : "Grant amnesty to half of revolutionary and civilian prisoners"}</button>
        </div>
    `;
}

function renderMilitaryBranches() {
    const grid = document.getElementById('military-branches-grid');
    if (!grid) return;
    grid.innerHTML = "";
    game.military.branches.forEach(b => {
        const cmd = game.characters.find(c => c.id === b.commanderId && !game.isCharacterDeceased(c));
        grid.innerHTML += `
            <div class="dash-card">
                <h4 style="color:white; margin-bottom:2px;">${b.name.toUpperCase()}</h4>
                <p style="font-size:0.72rem; color:var(--accent-blue); margin-bottom:4px;">Commander: <strong>${cmd ? cmd.name : 'Unassigned'}</strong></p>
                <div style="font-size:0.75rem;">${game.theme?.id === "palestine-1936" ? "Network capacity" : "Force Readiness"}: <strong style="color:var(--success);">${b.readiness}%</strong></div>
                <div class="progress-bar"><div class="progress-fill" style="width:${b.readiness}%"></div></div>
            </div>
        `;
    });
}

function renderMilitaryManpower() {
    const panel = document.getElementById('military-manpower-panel');
    if (!panel || !game.military) return;
    const m = game.military;
    if (game.theme?.id === "palestine-1936") {
        const operations = (m.activeOperations || []).map(operation => `
            <div class="dash-card" style="padding:9px;">
                <strong>${operation.name || operation.type || "Political operation"}</strong>
                <div style="font-size:0.74rem;color:var(--text-muted);margin-top:4px;">
                    ${operation.targetName ? `Area: ${operation.targetName} • ` : ""}
                    ${operation.status || "In progress"}
                    ${Number.isFinite(Number(operation.progress)) ? ` • ${Math.round(operation.progress)}% complete` : ""}
                </div>
            </div>
        `).join('');
        panel.innerHTML = `
            <h3 style="color:var(--accent-gold);margin-bottom:8px;">Political Campaign & Field Situation</h3>
            <div class="budget-summary">
                <div>Campaign stage <strong>${String(game.revolution?.stage || "organizing").replace(/_/g, " ")}</strong></div>
                <div>Community organization <strong>${Math.round(game.revolution?.organization || 0)}%</strong></div>
                <div>Public support <strong>${Math.round(game.revolution?.popularSupport || 0)}%</strong></div>
                <div>Armed volunteers <strong>${Math.floor(game.revolution?.armedManpower || 0).toLocaleString()}</strong></div>
                <div>Deaths recorded <strong>${Math.floor((game.revolution?.deaths || 0) + (m.deaths || 0)).toLocaleString()}</strong></div>
                <div>Wounded recorded <strong>${Math.floor((game.revolution?.woundedRebels || 0) + (m.wounded || 0)).toLocaleString()}</strong></div>
            </div>
            <div class="historical-briefing" style="margin-top:9px;">
                <span>At the campaign's opening, the general strike is a mass political action; there is no declared Palestinian sovereign army or active battlefield. Later armed operations are an alternate-history possibility.</span>
            </div>
            ${operations || '<div style="font-size:0.75rem;color:var(--text-muted);">No active operations or field reports.</div>'}
        `;
        return;
    }
    const demographics = game.demographics || {};
    const activeWars = (game.diplomacy?.powers || []).filter(power => power.war);
    const investment = typeof getPublicInvestmentEffects === 'function'
        ? getPublicInvestmentEffects()
        : { militaryRatio: 1, soldierCasualtyMultiplier: 1 };
    const frontStatus = score => score >= 25 ? ['Winning', 'var(--success)']
        : score >= 5 ? ['Advancing', 'var(--success)']
            : score <= -25 ? ['Losing Ground', 'var(--danger)']
                : score <= -5 ? ['Under Pressure', 'var(--warning)']
                    : ['Stalemate', 'var(--accent-blue)'];
    const fronts = activeWars.map(power => {
        const campaign = power.warCampaign || {};
        const score = Math.max(-100, Math.min(100, Number(campaign.frontScore) || 0));
        const [status, color] = frontStatus(score);
        const ourStrength = Math.round(typeof getPlayerWarStrength === 'function'
            ? getPlayerWarStrength()
            : (Number(m.armyPower || 0) * 0.38 + Number(m.equipment || 0) * 0.22 + Math.min(100, Number(m.readiness || 0)) * 0.22 + Math.min(100, Number(m.manpower || 0) / 4200) * 0.18 - Number(m.warExhaustion || 0) * 0.12));
        const enemyStrength = Math.round((Number(power.militaryStrength) || 65) * ((campaign.enemyReadiness ?? 100) / 100));
        const reports = (campaign.reports || []).slice(0, 3).map(report => {
            const date = report.date ? new Date(report.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : 'Recent';
            return `<div style="font-size:0.72rem;border-top:1px solid var(--panel-border);padding-top:5px;margin-top:5px;">
                <strong style="color:${report.result === 'Failure' || report.result === 'Ground lost' ? 'var(--danger)' : 'var(--text-main)'}">${report.type}: ${report.result}</strong>
                <div style="color:var(--text-muted);">${date} • ${report.detail}</div>
                <div style="color:var(--text-muted);">Our losses: ${(report.ownDeaths || 0).toLocaleString()} killed, ${(report.ownWounded || 0).toLocaleString()} wounded • Estimated enemy losses: ${(report.enemyLosses || 0).toLocaleString()}</div>
                ${report.civilianLosses ? `<div style="color:var(--danger);">Estimated civilian casualties: ${report.civilianLosses.toLocaleString()}</div>` : ''}
            </div>`;
        }).join('') || '<div style="font-size:0.72rem;color:var(--text-muted);">No field reports yet. Advance a month to receive the first report.</div>';
        const progress = Math.round((score + 100) / 2);
        return `<div class="dash-card" style="padding:10px;">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                <h4 style="color:white;">${power.name} Front</h4>
                <strong style="color:${color};">${status}</strong>
            </div>
            <div style="font-size:0.75rem;color:var(--text-muted);margin:5px 0;">Frontline position: ${score > 0 ? '+' : ''}${score} / 100 • Battles won/lost: ${campaign.battlesWon || 0}/${campaign.battlesLost || 0}</div>
            <div class="progress-bar"><div class="progress-fill" style="width:${progress}%;background:${color};"></div></div>
            <div style="font-size:0.72rem;color:var(--text-muted);margin-top:5px;">Combat strength: us ${ourStrength} vs them ${enemyStrength} • Enemy readiness: ${Math.round(campaign.enemyReadiness ?? 100)}% • Enemy losses (est.): ${(campaign.enemyCasualties || 0).toLocaleString()}</div>
            ${reports}
        </div>`;
    }).join('');
    const completedCampaigns = (m.completedCampaigns || []).slice(0, 5).map(campaign => {
        const victory = campaign.outcome === 'victory';
        const date = campaign.date ? new Date(campaign.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : 'Date unknown';
        return `<div style="font-size:0.74rem;border-top:1px solid var(--panel-border);padding:7px 0;">
            <strong style="color:${victory ? 'var(--success)' : 'var(--danger)'};">${victory ? 'VICTORY' : 'DEFEAT'} — ${campaign.targetName}</strong>
            <span style="color:var(--text-muted);"> • ${date} • Final front ${campaign.finalFrontScore > 0 ? '+' : ''}${campaign.finalFrontScore} • Battles ${campaign.battlesWon}W/${campaign.battlesLost}L</span>
            <div style="color:var(--text-muted);">Our losses: ${(campaign.playerCasualties || 0).toLocaleString()} killed, ${(campaign.woundedCasualties || 0).toLocaleString()} wounded • Estimated enemy losses: ${(campaign.enemyCasualties || 0).toLocaleString()} • Settlement: ${(campaign.resolution || 'unknown').replace(/-/g, ' ')}</div>
        </div>`;
    }).join('');
    const colonies = (game.colonies || []).map(colony => {
        const unrestColor = colony.unrest >= 65 ? 'var(--danger)' : colony.unrest >= 45 ? 'var(--warning)' : 'var(--success)';
        const sourcePower = (game.diplomacy?.powers || []).find(power => String(power.id) === String(colony.sourcePowerId));
        const sourcePopulation = Number(sourcePower?.population);
        const estimatedRevenue = (Number(colony.monthlyRevenue) || 0.35) * ((Number(colony.loyalty) || 0) / 100) * (1 - (Number(colony.unrest) || 0) / 150);
        const securityCost = colony.unrest >= 65 ? 0.12 : 0;
        const net = estimatedRevenue - (Number(colony.monthlyAdministrationCost) || 0.22) - securityCost;
        const independenceSituation = colony.independenceStatus === 'war'
            ? `<div style="font-size:0.72rem;color:var(--danger);margin-top:5px;"><strong>INDEPENDENCE WAR</strong> • Crown front ${Number(colony.independenceFrontScore || 0) > 0 ? '+' : ''}${Math.round(colony.independenceFrontScore || 0)}/100 • Rebel force ${Math.floor(colony.independenceRebelManpower || 0).toLocaleString()} • Crown deaths ${Math.floor(colony.independenceGovernmentDeaths || 0).toLocaleString()}</div>`
            : colony.independenceStatus === 'declared'
                ? '<div style="font-size:0.72rem;color:var(--danger);margin-top:5px;"><strong>INDEPENDENCE DECLARED</strong> • The Crown must choose recognition or armed suppression.</div>'
                : colony.independenceStatus === 'suppressed'
                    ? '<div style="font-size:0.72rem;color:var(--warning);margin-top:5px;"><strong>REVOLT SUPPRESSED</strong> • The colony remains under Crown administration.</div>'
                : '';
        return `<div class="dash-card" style="padding:9px;">
            <h4 style="color:white;">${colony.name}</h4>
            <div style="font-size:0.72rem;color:var(--text-muted);">Population: ${Number(colony.population || 0).toFixed(1)}M${Number.isFinite(sourcePopulation) ? ` (same as ${sourcePower.name})` : ''} • Resource: ${colony.resource}</div>
            <div style="font-size:0.72rem;margin-top:5px;">Local loyalty: ${Math.round(colony.loyalty || 0)}% • Unrest: <strong style="color:${unrestColor}">${Math.round(colony.unrest || 0)}%</strong></div>
            <div class="progress-bar"><div class="progress-fill" style="width:${Math.max(0, Math.min(100, Number(colony.unrest) || 0))}%;background:${unrestColor};"></div></div>
            ${independenceSituation}
            <div style="font-size:0.72rem;color:var(--text-muted);margin-top:5px;">Estimated monthly revenue: $${estimatedRevenue.toFixed(2)}B • administration/security: $${((Number(colony.monthlyAdministrationCost) || 0.22) + securityCost).toFixed(2)}B • net: <strong style="color:${net >= 0 ? 'var(--success)' : 'var(--warning)'}">$${net.toFixed(2)}B</strong></div>
        </div>`;
    }).join('');
    const operations = (m.activeOperations || []).map(op => `
        <div class="dash-card" style="padding:9px;">
            <h4 style="color:white;">${op.name}</h4>
            <div style="font-size:0.72rem;color:var(--text-muted);">Target: ${op.targetName || 'Unknown'} • ${op.monthsRemaining} month(s) remaining${op.recurring ? ' • Auto-repeat enabled' : ''}</div>
            <div class="progress-bar"><div class="progress-fill" style="width:${clamp(op.progress || 0, 0, 100)}%;"></div></div>
        </div>`).join('') || '<div style="font-size:0.75rem;color:var(--text-muted);">No operations currently underway.</div>';

    panel.innerHTML = `
        <h3 style="color:var(--accent-gold);margin-bottom:8px;">Battlefield Situation</h3>
        <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:8px;">Frontline position moves toward +100 when we gain ground and -100 when the enemy advances. Reports include modeled losses; enemy casualties are estimates.</div>
        ${fronts ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:8px;margin-bottom:12px;">${fronts}</div>` : '<div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:12px;">No active war fronts. Declare war to start receiving battlefield reports.</div>'}
        ${colonies ? `<div style="margin-bottom:12px;"><h3 style="color:var(--accent-gold);margin-bottom:6px;">Crown Colonies</h3><div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:8px;">The colony population is tied to the source nation's total population and stays equal as it changes. Colonies provide strategic resources but require monthly administration. High unrest adds security costs and reduces realm stability.</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;">${colonies}</div></div>` : ''}
        ${completedCampaigns ? `<div class="dash-card" style="padding:9px;margin-bottom:12px;"><h4 style="color:white;margin-bottom:4px;">Recent Campaign Outcomes</h4>${completedCampaigns}</div>` : ''}
        <h3 style="color:var(--accent-gold);margin-bottom:8px;">Manpower & War Operations</h3>
        ${investment.militaryRatio < 1 ? `<div style="font-size:0.74rem;color:var(--danger);margin-bottom:8px;">Military underfunding is reducing readiness and equipment; modeled soldier deaths are ${(investment.soldierCasualtyMultiplier * 100 - 100).toFixed(0)}% higher during war and operations.</div>` : `<div style="font-size:0.72rem;color:var(--success);margin-bottom:8px;">Military funding is at or above the level needed to sustain force readiness and equipment.</div>`}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;font-size:0.78rem;margin-bottom:10px;">
            <div>Nation population <strong>${Number(demographics.totalPopulation || 0).toFixed(1)}M</strong></div>
            <div>Civilian workforce <strong>${Number(demographics.civilianWorkforce || 0).toFixed(2)}M</strong></div>
            <div>Total service personnel <strong>${Math.floor(m.manpower).toLocaleString()}</strong></div>
            <div>Deployable personnel <strong>${Math.floor(Math.max(0, (m.manpower || 0) - (m.wounded || 0))).toLocaleString()}</strong></div>
            <div>Wounded, unavailable <strong style="color:var(--warning)">${Math.floor(m.wounded).toLocaleString()}</strong></div>
            <div>Mobilized Reserves <strong>${Math.floor(m.mobilized).toLocaleString()}</strong></div>
            <div>Adult civilians mobilized <strong>${Math.floor(m.adultCivilianMobilized || 0).toLocaleString()}</strong></div>
            <div>Adult women in service <strong>${Math.floor(m.womenMobilized || 0).toLocaleString()}</strong></div>
            <div>Reserve Pool <strong>${Math.floor(m.reserves).toLocaleString()}</strong></div>
            <div>Deaths <strong style="color:var(--danger)">${Math.floor(m.deaths).toLocaleString()}</strong></div>
            <div>Wounded <strong style="color:var(--warning)">${Math.floor(m.wounded).toLocaleString()}</strong></div>
            <div>Medical Capacity <strong>${m.medicalCapacity || 0}%</strong></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <button class="action-btn" onclick="mobilizeReserves(50000)">Mobilize 50,000</button>
            <button class="action-btn" onclick="mobilizeAdultWorkforce(50000)">Draft 50,000 adult civilians (-$0.50B)</button>
            <button class="action-btn" onclick="mobilizeWomenService(25000)">Adult women's service: 25,000 (-$0.35B)</button>
            <button class="action-btn" onclick="expandRecruitment()">Expand Recruitment (-$0.25B)</button>
            <button class="action-btn" onclick="fundFieldHospitals()">Field Hospitals (-$0.35B)</button>
        </div>
        <div style="font-size:0.7rem;color:var(--text-muted);margin:-4px 0 10px;">Wounded personnel remain in total service strength but are not deployable or eligible for another mobilization. Each injury keeps them out of action for at least 5 years before recovery can begin; medical care costs continue while they are wounded. Emergency civilian mobilization is limited to adults aged 18+; children are never eligible. Pulling adults into service shrinks the civilian workforce and can slow GDP growth.</div>
        <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:6px;">Launch Operation</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            ${game.diplomacy?.powers?.filter(p => p.war).map(p => `
                <button class="action-btn" onclick="launchMilitaryOperation('raid','${p.id}')">Border Raid: ${p.name}</button>
                <button class="action-btn primary" onclick="launchMilitaryOperation('offensive','${p.id}')">Limited Offensive: ${p.name}</button>
                <button class="action-btn" onclick="launchMilitaryOperation('sabotage','${p.id}')">Strategic Sabotage: ${p.name}</button>
                <button class="action-btn ${game.military.recurringCityStrikes?.[String(p.id)] ? 'primary' : ''}" style="border-color:${game.military.recurringCityStrikes?.[String(p.id)] ? 'var(--warning)' : 'var(--danger)'};color:${game.military.recurringCityStrikes?.[String(p.id)] ? 'var(--warning)' : 'var(--danger)'};" onclick="toggleRecurringCityStrikes('${p.id}')">${game.military.recurringCityStrikes?.[String(p.id)] ? 'Stop recurring city strikes: ' : 'Start recurring city strikes: '}${p.name}</button>
                ${game.military.recurringCityStrikeWaiting?.[String(p.id)] ? `<div style="font-size:0.7rem;color:var(--warning);">Repeat mode queued: ${game.military.recurringCityStrikeWaiting[String(p.id)] === 'funds' ? 'waiting for $1.50B' : game.military.recurringCityStrikeWaiting[String(p.id)] === 'manpower' ? 'waiting for deployable personnel' : game.military.recurringCityStrikeWaiting[String(p.id)] === 'war-decision' ? 'waiting for the war decision' : 'waiting for current operation to finish'}.</div>` : ''}
            `).join('') || '<div style="font-size:0.75rem;color:var(--text-muted);">No active wars.</div>'}
        </div>
        <div style="font-size:0.7rem;color:var(--warning);margin:-5px 0 10px;">Recurring city strikes cost $1.50B and take 2 months each. Personnel commitment scales with 1% of deployable manpower, capped at 2,500; it returns to the deployable pool when an operation ends, except for casualties. Strikes repeat automatically until stopped or the war ends; if funds or personnel run short, repeat mode waits and resumes when resources are available. Strikes can cause civilian casualties and damage enemy trade, with severe diplomatic, prestige, approval, and stability costs.</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">${operations}</div>
    `;
}

function renderMilitaryProcurement() {
    const panel = document.getElementById('military-procurement-panel');
    if (!panel || !game.military) return;
    if (game.theme?.id === "palestine-1936") {
        const revolution = game.revolution || {};
        panel.innerHTML = `
            <h3 style="color:var(--accent-gold);margin-bottom:8px;">Community Organization</h3>
            <p style="font-size:0.76rem;color:var(--text-muted);margin-bottom:8px;">Support local relief, communications, and political coordination through the campaign's community leadership.</p>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;font-size:0.76rem;">
                <div>Campaign funds: <strong>${typeof formatCampaignMoney === 'function' ? formatCampaignMoney(game.realm?.treasury || 0) : `P£${(Number(game.realm?.treasury) || 0).toFixed(1)}M`}</strong></div>
                <div>Organization: <strong>${Math.round(Number(revolution.organization) || 0)}%</strong></div>
                <div>Public support: <strong>${Math.round(Number(revolution.popularSupport) || 0)}%</strong></div>
            </div>
            <button class="action-btn primary" style="margin-top:10px;" onclick="fundCommunityOrganizing()">Fund community organizing (P£0.1M)</button>
        `;
        return;
    }
    const military = game.military;
    military.procurementPrograms ||= [];
    const faction = game.factions?.find(f => f.id === 2);
    const activePrograms = military.procurementPrograms.filter(p => p.status === 'In Production');
    const cards = Object.entries(PROCUREMENT_PROGRAMS).map(([id, p]) => `
        <div class="dash-card" style="padding:10px;">
            <h4 style="color:white; margin-bottom:4px;">${p.name}</h4>
            <div style="font-size:0.72rem; color:var(--text-muted); margin-bottom:6px;">$${p.cost.toFixed(2)}B • ${p.duration} months</div>
            <div style="font-size:0.72rem;">Completion: +${p.readinessGain} readiness • +${p.equipmentGain} equipment${p.powerField ? ` • +${p.powerGain} ${p.powerField.replace('Power', ' power')}` : ''}</div>
            <button class="action-btn" style="width:100%; margin-top:8px;" onclick="defenseProcurement('${id}')">Authorize Contract</button>
        </div>
    `).join('');
    const active = activePrograms.length ? activePrograms.map(p => `
        <div style="font-size:0.76rem; margin-top:6px;">
            <strong>${p.name}</strong> <span style="color:var(--accent-gold);">Month ${p.monthsCompleted}/${p.duration}</span>
            <div class="progress-bar"><div class="progress-fill" style="width:${p.progress}%"></div></div>
        </div>
    `).join('') : '<div style="font-size:0.75rem; color:var(--text-muted);">No active procurement contracts.</div>';
    panel.innerHTML = `
        <h3 style="color:var(--accent-gold); margin-bottom:8px;">Defense Procurement Office</h3>
        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(125px,1fr)); gap:8px; font-size:0.78rem; margin-bottom:10px;">
            <div>Treasury: <strong>$${game.realm.treasury.toFixed(2)}B</strong></div>
            <div>Readiness: <strong>${(military.readiness || 0).toFixed(0)}%</strong></div>
            <div>Equipment: <strong>${(military.equipment || 0).toFixed(0)}%</strong></div>
            <div>Modernization: <strong>${(military.modernization || 0).toFixed(0)}%</strong></div>
            <div>Industrial Capacity: <strong>${(game.economy?.industrialCapacity || 0).toFixed(0)}%</strong></div>
            <div>Military Loyalty: <strong>${(faction?.loyalty || 0).toFixed(0)}%</strong></div>
        </div>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:4px;">Active Contracts</div>${active}
        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(165px,1fr)); gap:8px; margin-top:12px;">${cards}</div>
    `;
}

function renderDiplomacyPowers() {
    const grid = document.getElementById('foreign-powers-grid');
    if (!grid) return;
    grid.innerHTML = "";
    game.diplomacy.powers.forEach(p => {
        let color = p.relations >= 50 ? 'var(--success)' : (p.relations <= 0 ? 'var(--danger)' : 'var(--accent-gold)');
        const status = p.war ? 'WAR' : (p.embargo ? 'SANCTIONS' : (p.boycotted ? 'BOYCOTT' : (p.economicAgreement ? 'TRADE PACT' : 'NORMAL')));
        const statusColor = p.war ? 'var(--danger)' : (p.embargo ? 'var(--warning)' : 'var(--success)');
        const population = Number.isFinite(Number(p.population)) ? Math.max(0, Number(p.population)) : null;
        grid.innerHTML += `
            <div class="dash-card">
                <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                    <h4 style="color:white;">${p.name}</h4>
                    <span style="color:${color}; font-weight:bold; font-size:0.8rem;">Rel: ${p.relations}</span>
                </div>
                <p style="font-size:0.72rem; color:var(--text-muted); margin-bottom:4px;">Leader: ${p.leader} • Stance: ${p.stance}</p>
                ${population === null ? '' : `<p style="font-size:0.75rem; color:var(--accent-gold); margin-bottom:4px;">Population: <strong>${population.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M</strong></p>`}
                <p style="font-size:0.75rem; color:var(--accent-blue); margin-bottom:4px;">${game.theme?.id === "palestine-1936" ? "Regional ties" : "Bilateral Trade"}: <strong>${game.theme?.id === "palestine-1936" ? p.stance : `$${p.trade}B/yr`}</strong></p>
                <p style="font-size:0.68rem; color:${statusColor}; margin-bottom:8px;">Status: <strong>${status}</strong> • Tension ${p.borderTension || 0}%</p>
                <div style="display:grid; gap:6px;">
                    ${game.theme?.id === "palestine-1936"
        ? `<button class="action-btn" style="width:100%; text-align:center;" onclick="negotiateTreaty('${p.id}')">🤝 Seek political support</button>`
        : `
                    <button class="action-btn" style="width:100%; text-align:center;" onclick="negotiateTreaty('${p.id}')">🤝 Embassy</button>
                    <button class="action-btn" style="width:100%; text-align:center;" onclick="signEconomicAgreement('${p.id}')">💼 Economic Pact</button>
                    <button class="action-btn" style="width:100%; text-align:center;" onclick="imposeSanctions('${p.id}')">🛑 ${p.embargo ? 'Lift Sanctions' : 'Sanctions'}</button>
                    <button class="action-btn" style="width:100%; text-align:center;" onclick="imposeBoycott('${p.id}')">🚫 ${p.boycotted ? 'Lift Boycott' : 'Boycott'}</button>
                    <button class="action-btn primary" style="width:100%; text-align:center;" onclick="${p.war ? `offerCeasefire('${p.id}')` : `declareWarOnPower('${p.id}')`}">${p.war ? '🕊️ Ceasefire' : '⚔️ Declare War'}</button>
                    `}
                </div>
            </div>
        `;
    });
}

function renderCompetingHouses() {
    const grid = document.getElementById('competing-houses-grid');
    if (!grid) return;
    grid.innerHTML = "";
    game.houses.forEach(h => {
        const head = game.characters.find(c => c.id === h.headId && !game.isCharacterDeceased(c));
        grid.innerHTML += `
            <div class="dash-card">
                <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                    <h4 style="color:var(--accent-gold);">${h.name.toUpperCase()}</h4>
                    <span style="font-size:0.7rem; color:var(--text-muted);">${h.type}</span>
                </div>
                <p style="font-size:0.75rem; color:var(--text-muted);">Head: <strong>${head ? head.name : 'Unassigned'}</strong></p>
                <div style="font-size:0.75rem; display:flex; justify-content:space-between; margin-top:4px;">
                    <span>${game.theme?.id === "palestine-1936" ? "Funds" : "Wealth"}: <strong>${formatCampaignMoney(h.wealth, 1)}</strong></span>
                    <span>Prestige: <strong>${h.prestige}</strong></span>
                </div>
                <div style="font-size:0.72rem; color:${h.loyaltyToCrown > 60 ? 'var(--success)' : 'var(--warning)'}; margin-top:2px;">${game.theme?.id === "palestine-1936" ? "Political alignment" : "Loyalty to Crown"}: ${h.loyaltyToCrown}%</div>
            </div>
        `;
    });
}

function renderMarriageProposals() {
    const container = document.getElementById('marriage-proposals-container');
    if (!container) return;

    const members = game.characters.filter(character =>
        character.type === "family" &&
        character.age >= 12 &&
        character.status === "Active" &&
        !character.married &&
        !character.betrothed &&
        !game.isCharacterDeceased(character)
    );
    const selectedProposerId = Number(container.querySelector('#marriage-proposer')?.value) || members[0]?.id;
    const candidates = typeof getEligibleMarriageCandidates === "function"
        ? getEligibleMarriageCandidates(selectedProposerId)
        : [];
    const selectedCandidateId = Number(container.querySelector('#marriage-candidate')?.value);
    const proposerOptions = members.map(character =>
        `<option value="${character.id}" ${character.id === selectedProposerId ? 'selected' : ''}>${character.name} · ${character.age}</option>`
    ).join('');
    const candidateOptions = candidates.map(character =>
        `<option value="${character.id}" ${character.id === selectedCandidateId ? 'selected' : ''}>${character.name} · ${character.title || 'Courtier'} · fertility ${Math.round(character.fertility || 0)}%</option>`
    ).join('');
    let html = `
        <div class="dash-card" style="grid-column:1/-1;">
            <h4 style="color:var(--accent-gold);margin-bottom:6px;">Arrange a dynastic marriage</h4>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:7px;">
                <label style="font-size:0.72rem;">Family member
                    <select id="marriage-proposer" style="display:block;width:100%;margin-top:3px;" onchange="renderMarriageProposals()">${proposerOptions || '<option value="">No eligible adults</option>'}</select>
                </label>
                <label style="font-size:0.72rem;">Potential spouse
                    <select id="marriage-candidate" style="display:block;width:100%;margin-top:3px;" ${candidateOptions ? '' : 'disabled'}>${candidateOptions || '<option value="">No eligible matches</option>'}</select>
                </label>
                <label style="font-size:0.72rem;">Children join
                    <select id="marriage-type" style="display:block;width:100%;margin-top:3px;">
                        <option value="patrilineal">Father's house (patrilineal)</option>
                        <option value="matrilineal">Mother's house (matrilineal)</option>
                    </select>
                </label>
            </div>
            <p style="font-size:0.7rem;color:var(--text-muted);margin:6px 0;">A match involving anyone under 16 is a betrothal and becomes a marriage once both are adults. Spouses add skills, may pass congenital traits to children, and form a family alliance.</p>
            <button class="action-btn primary" style="width:100%;" onclick="createCharacterMarriageProposal()" ${candidateOptions ? '' : 'disabled'}>Send Marriage Proposal / Betrothal</button>
        </div>
    `;
    if (game.marriageProposals.length === 0) {
        html += `<div class="dash-card"><span style="color:var(--text-muted)">No active marriage proposals.</span></div>`;
    } else {
        html += game.marriageProposals.map(p => `
            <div class="dash-card" style="border-color:var(--accent-gold);">
                <h4 style="color:var(--accent-gold); margin-bottom:4px;">${p.isBetrothal ? 'BETROTHAL' : 'MARRIAGE PROPOSAL'} FROM ${p.houseName.toUpperCase()}</h4>
                <p style="font-size:0.78rem; color:var(--text-main); margin-bottom:6px;">Match offer of <strong>${p.candidateName}</strong> for <strong>${p.vanceCharName}</strong>.</p>
                ${p.candidateId ? (() => {
                    const match = game.characters.find(character => character.id === p.candidateId);
                    return match ? `<div style="font-size:0.7rem;color:var(--text-muted);margin-bottom:6px;">${match.title || 'Courtier'} · ${match.age} years · Fertility ${Math.round(match.fertility || 0)}% · Traits: ${(match.traits || []).filter(trait => game.characterTraitMetadata?.[trait]?.category === 'Congenital').join(', ') || 'No known congenital traits'}</div>` : '';
                })() : ''}
                <div style="font-size:0.72rem; display:flex; justify-content:space-between; margin-bottom:8px;">
                    <span>Pol. Value: <strong style="color:var(--success)">+${p.politicalValue}</strong></span>
                    <span>Wealth Gain: <strong style="color:var(--accent-gold)">+$${p.wealthGain}B</strong></span>
                </div>
                <div style="display:flex; gap:6px;flex-wrap:wrap;">
                    ${p.isBetrothal
                        ? `<button class="action-btn primary" style="flex:1; text-align:center;" onclick="acceptMarriageProposal(${p.id},'${p.marriageType}')">🤝 Accept Betrothal</button>`
                        : p.isPlayerArranged
                        ? `<button class="action-btn primary" style="flex:1; text-align:center;" onclick="acceptMarriageProposal(${p.id},'${p.marriageType}')">💍 Confirm ${p.marriageType}</button>`
                        : `<button class="action-btn primary" style="flex:1; text-align:center;" onclick="acceptMarriageProposal(${p.id},'patrilineal')">💍 Patrilineal</button>
                           <button class="action-btn" style="flex:1; text-align:center;" onclick="acceptMarriageProposal(${p.id},'matrilineal')">💍 Matrilineal</button>`}
                    <button class="action-btn" style="flex:1; text-align:center;" onclick="rejectMarriageProposal(${p.id})">❌ Decline</button>
                </div>
            </div>
        `).join('');
    }
    if (game.betrothedCouples?.length) {
        html += game.betrothedCouples.map(proposal => {
            const first = game.characters.find(character => character.id === proposal.firstCharacterId);
            const second = game.characters.find(character => character.id === proposal.secondCharacterId);
            return first && second
                ? `<div class="dash-card"><strong>Betrothed:</strong> ${first.name} (${first.age}) and ${second.name} (${second.age}) · ${proposal.marriageType}</div>`
                : '';
        }).join('');
    }
    container.innerHTML = html;
}

function renderDynastyTreeVisualizer() {
    const container = document.getElementById('dynasty-tree-visualizer');
    if (!container) return;

    const ruler = (typeof getRulerCharacter === 'function' ? getRulerCharacter() : game.characters.find(x => x.isPlayer && (x.status === "Active" || x.status === "Alive"))) || game.characters.find(c => c.status === "Active" || c.status === "Alive");
    if (!ruler) return;

    const characterGender = character => typeof game.normalizeCharacterGender === 'function'
        ? game.normalizeCharacterGender(character)
        : (character.gender || 'Unknown');

    // Visual Family Tree Node Renderer
    function renderNodeCard(c, isRoot = false) {
        const isDeceased = game.isCharacterDeceased(c);
        const stage = game.getLifeStage(c.age);
        const borderCol = isRoot ? 'var(--accent-gold)' : (isDeceased ? 'var(--text-muted)' : 'var(--accent-blue)');
        const bgCol = isDeceased ? '#0f172a' : '#0b1324';

        return `
            <div style="background:${bgCol}; border:1px solid ${borderCol}; border-radius:6px; padding:6px 10px; cursor:pointer; min-width:160px;" onclick="openCharModal(${c.id})">
                <div style="font-weight:bold; font-size:0.8rem; color:${isRoot ? 'var(--accent-gold)' : 'white'};">
                    ${isRoot ? '👑 ' : ''}${c.name} ${isDeceased ? '✝️' : ''}
                </div>
                <div style="font-size:0.7rem; color:var(--text-muted);">
                    Age ${c.age} (${stage}) • ${c.role || 'Family'}
                </div>
                <div style="font-size:0.68rem; color:var(--accent-blue);">
                    Claim: ${c.claimStrength || 50}% ${c.married ? '• 💍 Married' : ''}
                </div>
            </div>
        `;
    }

    let treeHtml = `<div style="display:flex; flex-direction:column; gap:12px; font-family:monospace;">`;

    // Root Node (Ruler)
    treeHtml += `<div style="display:flex; justify-content:center;">${renderNodeCard(ruler, true)}</div>`;
    treeHtml += `<div style="text-align:center; color:var(--text-muted);">│</div>`;

    // Children & descendants
    const children = game.characters.filter(c => (c.parentId === ruler.id || c.motherId === ruler.id));
    if (children.length === 0) {
        treeHtml += `<div style="text-align:center; font-size:0.75rem; color:var(--text-muted);">(No direct heirs born yet)</div>`;
    } else {
        treeHtml += `<div style="display:flex; justify-content:center; gap:16px; flex-wrap:wrap;">`;
        children.forEach((ch) => {
            const grandChildren = game.characters.filter(gc => gc.parentId === ch.id || gc.motherId === ch.id);
            treeHtml += `<div style="display:flex; flex-direction:column; align-items:center; gap:6px;">`;
            treeHtml += renderNodeCard(ch);
            if (grandChildren.length > 0) {
                treeHtml += `<div style="color:var(--text-muted);">│</div>`;
                treeHtml += `<div style="display:flex; gap:8px;">`;
                grandChildren.forEach(gc => {
                    treeHtml += renderNodeCard(gc);
                });
                treeHtml += `</div>`;
            }
            treeHtml += `</div>`;
        });
        treeHtml += `</div>`;
    }

    // Deceased Historical Family Members List
    if (game.history && game.history.deceasedCharacters && game.history.deceasedCharacters.length > 0) {
        treeHtml += `<div style="margin-top:14px; border-top:1px dashed var(--panel-border); padding-top:8px; font-size:0.72rem;">`;
        treeHtml += `<h5 style="color:var(--text-muted); margin-bottom:4px;">Deceased Dynastic Ancestors Registry</h5>`;
        treeHtml += `<div style="display:flex; gap:8px; flex-wrap:wrap;">`;
        game.history.deceasedCharacters.forEach(dc => {
            treeHtml += `<span style="background:#0f172a; padding:2px 6px; border-radius:3px; border:1px solid #334155; color:var(--text-muted);">✝️ ${dc.name} (Age ${dc.ageAtDeath}, ${dc.causeOfDeath})</span>`;
        });
        treeHtml += `</div></div>`;
    }

    treeHtml += `</div>`;
    container.innerHTML = treeHtml;
}

function renderGenerationalTimeline() {
    const container = document.getElementById('generational-timeline-container');
    if (!container) return;
    container.innerHTML = game.generationalTimeline.map(t => `
        <div><strong style="color:var(--accent-blue)">[${t.year}]</strong> ${t.text}</div>
    `).join('');
}

function selectProvince(id) {
    game.selectedProvinceId = id;
    if (typeof document !== 'undefined' && document.querySelectorAll) {
        document.querySelectorAll('.province-path').forEach(p => p && p.classList && p.classList.remove('selected'));
    }
    const activeSvg = typeof document !== 'undefined' && document.getElementById ? document.getElementById(`prov-${id}`) : null;
    if (activeSvg && activeSvg.classList) activeSvg.classList.add('selected');

    const p = game.provinces.find(x => x.id === id);
    if (!p) return;
    const mapRegionNames = {
        1: ["GALILEE", "Northern Region"],
        2: ["ACRE", "Coastal Northern Region"],
        3: ["JERUSALEM", "Capital Region"],
        4: ["HAIFA", "Coastal Region"],
        5: ["GAZA", "Southern Coastal Region"],
        6: ["NABLUS", "Central Highlands"],
        7: ["JAFFA", "Coastal Region"],
        8: ["HEBRON", "Southern Highlands"]
    };
    const mapLabel = mapRegionNames[id] || [p.name.toUpperCase(), "Selected District"];
    const mapName = document.getElementById('map-region-name');
    const mapDescription = document.getElementById('map-region-description');
    if (mapName) mapName.textContent = mapLabel[0];
    if (mapDescription) mapDescription.textContent = `${mapLabel[1]} - Selected District`;
    const details = document.getElementById('province-details');
    if (!details) return;

    const historical = game.theme?.id === "palestine-1936";
    const gov = game.characters.find(c => c.id === p.governorId && !game.isCharacterDeceased(c));

    const investBtn = p.infra >= 100 ?
        `<button class="action-btn" disabled style="opacity:0.5;">🏗️ Max Infrastructure Reached</button>` :
        `<button class="action-btn" onclick="provinceAction(${p.id}, 'invest')">🏗️ ${historical ? `Fund works in ${p.name} (P£${PALESTINE_LOCAL_PUBLIC_WORKS_COST.toFixed(1)}M)` : "Infrastructure Investment (-$0.3B, +Dev, -Unrest)"}</button>`;

    const communityNetworkActive = historical ? p.hasCommunityNetwork : p.hasGarrison;
    const garrisonBtn = communityNetworkActive ?
        `<button class="action-btn" disabled style="opacity:0.5;">${historical ? "Local committee active" : "🛡️ Security Forces Active"}</button>` :
        `<button class="action-btn" onclick="provinceAction(${p.id}, '${historical ? "network" : "garrison"}')">🤝 ${historical ? "Organize local committee" : "Deploy Gendarmerie Watch (-Unrest, -Loyalty)"}</button>`;

    const taxBtn = p.actionTakenThisMonth ?
        `<button class="action-btn" disabled style="opacity:0.5;">💰 Decrees Executed This Month</button>` :
        `<button class="action-btn" onclick="provinceAction(${p.id}, 'tax')">${historical ? "🗣️ Hold a political meeting" : "💰 Levy Emergency Duties (+$0.2B, +Unrest)"}</button>`;

    details.innerHTML = `
        <div>
            <h3 style="color:var(--accent-gold); margin-bottom: 4px;">${p.name.toUpperCase()}</h3>
            <p style="font-size:0.78rem; color:var(--text-muted); margin-bottom: 12px;">${historical ? "Political contact" : "Governor"}: <strong>${gov ? gov.name : (historical ? 'Local organizers' : 'State Admin')}</strong> • ${historical ? "Livelihood" : "Output"}: <strong>${p.resource}</strong></p>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size:0.8rem; margin-bottom: 12px;">
                <div>Population: <strong>${p.population}M</strong></div>
                <div>Development: <strong>${p.dev}/100</strong></div>
                <div>${historical ? "Local support" : "Loyalty"}: <strong style="color:${p.loyalty > 50 ? 'var(--success)' : 'var(--danger)'}">${p.loyalty}%</strong></div>
                <div>Unrest: <strong style="color:${p.unrest > 30 ? 'var(--danger)' : 'var(--success)'}">${p.unrest}%</strong></div>
                ${historical ? `<div>Community organizing: <strong>${p.hasCommunityNetwork ? 'Active' : 'Not organized'}</strong></div>` : `<div>Separatism Risk: <strong style="color:${p.separatism > 30 ? 'var(--warning)' : 'var(--success)'}">${p.separatism}%</strong></div>
                <div>Security: <strong>${p.hasGarrison ? 'Garrisoned' : 'Standard'}</strong></div>`}
            </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:6px;">
            <h4 style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">${historical ? "Community actions" : "Provincial Decrees"}</h4>
            ${investBtn}
            ${garrisonBtn}
            ${taxBtn}
        </div>
    `;
}

function provinceAction(id, act) {
    const p = game.provinces.find(x => x.id === id);
    if (!p) return;

    if (p.actionTakenThisMonth) {
        log(game.theme?.id === "palestine-1936"
            ? `Local organizers in ${p.name} have completed this month's committee action.`
            : `Provincial administration in ${p.name} is executing decrees for this month.`);
        selectProvince(id);
        return;
    }

    if (game.theme?.id === "palestine-1936") {
        if (act === 'network') {
            if (p.hasCommunityNetwork) return;
            p.hasCommunityNetwork = true;
            game.revolution.organization = Math.min(100, (game.revolution.organization || 0) + 2);
            p.actionTakenThisMonth = true;
            log(`Local organizers establish a community committee in ${p.name}.`);
        } else if (act === 'invest') {
            if (p.infra >= 100) {
                log(`Local public works in ${p.name} cannot be funded: infrastructure is already at maximum.`);
                return;
            }
            if (game.realm.treasury < PALESTINE_LOCAL_PUBLIC_WORKS_COST) {
                log(`Local public works in ${p.name} require P£${PALESTINE_LOCAL_PUBLIC_WORKS_COST.toFixed(1)}M in committee funds.`);
                return;
            }
            game.realm.treasury -= PALESTINE_LOCAL_PUBLIC_WORKS_COST;
            p.dev = Math.min(100, p.dev + 4);
            p.infra = Math.min(100, p.infra + 6);
            p.unrest = Math.max(0, p.unrest - 5);
            p.actionTakenThisMonth = true;
            log(`Committee funds support local public works in ${p.name}.`);
        } else if (act === 'tax') {
            game.revolution.popularSupport = Math.min(100, (game.revolution.popularSupport || 0) + 2);
            p.loyalty = Math.min(100, p.loyalty + 2);
            p.actionTakenThisMonth = true;
            log(`The committee holds a public political meeting in ${p.name}.`);
        }
        selectProvince(id);
        updateUI();
        return;
    }

    if (act === 'garrison') {
        if (p.hasGarrison) return;
        p.hasGarrison = true;
        p.unrest = Math.max(0, p.unrest - 15);
        p.loyalty = Math.max(0, p.loyalty - 8);
        p.actionTakenThisMonth = true;
        log(`Stationed internal security forces across ${p.name}.`);
    } else if (act === 'invest') {
        if (p.infra >= 100 || game.realm.treasury < 0.3) return;
        game.realm.treasury -= 0.3;
        p.dev = Math.min(100, p.dev + 4);
        p.infra = Math.min(100, p.infra + 6);
        p.unrest = Math.max(0, p.unrest - 5);
        p.actionTakenThisMonth = true;
        log(`Funded regional infrastructure in ${p.name}.`);
    } else if (act === 'tax') {
        game.realm.treasury += 0.2;
        p.unrest = Math.min(100, p.unrest + 10);
        p.loyalty = Math.max(0, p.loyalty - 5);
        p.actionTakenThisMonth = true;
        log(`Levied emergency duties in ${p.name}.`);
    }

    selectProvince(id);
    updateUI();
}

function renderProjects() {
    const grid = document.getElementById('projects-grid');
    if (!grid) return;
    if (game.theme?.id === 'palestine-1936' && typeof renderCommunityWorks === 'function') {
        renderCommunityWorks(grid);
        return;
    }
    grid.innerHTML = "";
    game.projects.forEach(p => {
        let statusBtn = p.progress >= 100 ?
            `<button class="action-btn" style="width:100%; text-align:center;" disabled>✅ Works Completed</button>` :
            (p.active ?
                `<button class="action-btn" style="width:100%; text-align:center; border-color:var(--accent-gold);" disabled>⚙️ In Construction (${p.progress}%)</button>` :
                `<button class="action-btn" style="width:100%; text-align:center;" onclick="startProject(${p.id})">🏗️ ${game.theme?.id === "palestine-1936" ? `Begin works (${formatCampaignMoney(p.cost, 1)})` : `Authorize ($${p.cost}B)`}</button>`);

        grid.innerHTML += `
            <div class="dash-card">
                <h4 style="color:var(--accent-gold); margin-bottom:4px;">${p.name}</h4>
                <p style="font-size:0.78rem; color:var(--text-muted); margin-bottom:8px;">${p.desc}</p>
                <div class="progress-bar"><div class="progress-fill" style="width:${p.progress}%"></div></div>
                ${statusBtn}
            </div>
        `;
    });
}

function renderBlackProjects() {
    const grid = document.getElementById('black-projects-grid');
    if (!grid) return;
    grid.innerHTML = "";
    game.blackProjects.forEach(bp => {
        let statusBtn = bp.progress >= 100 ?
            `<button class="action-btn" style="width:100%; text-align:center;" disabled>⚡ Operational</button>` :
            (bp.active ?
                `<button class="action-btn" style="width:100%; text-align:center; border-color:var(--danger);" disabled>🔬 Classified R&D (${bp.progress}%)</button>` :
                `<button class="action-btn primary" style="width:100%; text-align:center;" onclick="startBlackProject('${bp.id}')">☣️ Authorize ($${bp.cost}B)</button>`);

        grid.innerHTML += `
            <div class="dash-card" style="border-color: rgba(239, 68, 68, 0.3);">
                <h4 style="color:var(--danger); margin-bottom:4px;">${bp.name}</h4>
                <p style="font-size:0.78rem; color:var(--text-muted); margin-bottom:8px;">${bp.desc}</p>
                <div class="progress-bar"><div class="progress-fill" style="width:${bp.progress}%; background:var(--danger);"></div></div>
                ${statusBtn}
            </div>
        `;
    });
}

function renderPartiesAndParliament() {
    const bar = document.getElementById('parliament-seat-bar');
    if (bar) {
        const colors = { rcp: "#f59e0b", ndp: "#38bdf8", rc: "#10b981", wa: "#ec4899", rf: "#ef4444" };
        bar.innerHTML = game.parties.map(p => {
            const measure = game.theme?.id === "palestine-1936" ? p.popularity : p.seats;
            return `
            <div class="seat-segment" style="width:${measure}%; background:${colors[p.id] || '#94a3b8'};" title="${p.name}: ${measure}${game.theme?.id === "palestine-1936" ? "% political support" : " seats"}">
                ${measure > 8 ? p.id.toUpperCase() + ' (' + measure + ')' : ''}
            </div>
        `; }).join('');
    }

    const grid = document.getElementById('parties-grid');
    if (!grid) return;
    grid.innerHTML = "";
    game.parties.forEach(p => {
        const leader = game.characters.find(c => c.id === p.leaderId && !game.isCharacterDeceased(c));
        grid.innerHTML += `
            <div class="dash-card">
                <h4 style="color:white; margin-bottom:2px;">${p.name}</h4>
                <p style="font-size:0.72rem; color:var(--accent-blue); margin-bottom:6px;">Leader: ${leader ? leader.name : 'Unknown'} • ${game.theme?.id === "palestine-1936" ? "Political support" : "Seats"}: <strong>${game.theme?.id === "palestine-1936" ? p.popularity : p.seats}%</strong></p>
                <p style="font-size:0.75rem; color:var(--text-muted); margin-bottom:6px;">${game.theme?.id === "palestine-1936" ? "Position" : "Ideology"}: ${game.theme?.id === "palestine-1936" ? p.stance : p.ideology}</p>
                <div style="font-size:0.75rem;">Public Support: <strong style="color:var(--accent-gold);">${p.popularity}%</strong></div>
            </div>
        `;
    });
}

function renderDemographicsAndPolls() {
    const grid = document.getElementById('demographics-grid');
    if (!grid) return;
    grid.innerHTML = "";
    game.demographics.forEach(d => {
        let color = d.approval >= 60 ? 'var(--success)' : (d.approval <= 40 ? 'var(--danger)' : 'var(--accent-gold)');
        grid.innerHTML += `
            <div class="dash-card">
                <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                    <h4 style="color:white;">${d.name}</h4>
                    <span style="color:${color}; font-weight:bold; font-size:0.82rem;">${d.approval}% Appr.</span>
                </div>
                <p style="font-size:0.72rem; color:var(--text-muted); margin-bottom:4px;">Pop: ${d.pop}M • Weight: ${d.weight}%</p>
                <p style="font-size:0.75rem; color:var(--accent-blue);"><strong>Primary Demand:</strong> ${d.demand}</p>
            </div>
        `;
    });
}

function renderFactions() {
    const grid = document.getElementById('factions-grid');
    if (!grid) return;
    grid.innerHTML = "";
    const setupCost = game.config?.surveillanceSetupCost ?? 0.5;
    const monthlyCost = game.config?.surveillanceMonthlyCost ?? 0.1;

    game.factions.forEach(f => {
        let color = f.loyalty >= 60 ? 'var(--success)' : (f.loyalty <= 35 ? 'var(--danger)' : 'var(--accent-gold)');
        const cooldown = game.factionCooldowns?.[f.id]?.concession;
        const isConcessionOnCooldown = cooldown && (game.totalMonthsPassed - cooldown) < game.config.concessionCooldownMonths;

        const surveillanceBtnText = f.underSurveillance 
            ? `Cancel Surveillance (-$${monthlyCost}B/mo)` 
            : `👁️ Surveillance ($${setupCost}B + $${monthlyCost}B/mo)`;
        const factionActions = game.theme?.id === "palestine-1936"
            ? `<button class="action-btn" onclick="mollifyFaction(${f.id})">🤝 Support local priorities (P£0.3M)</button>`
            : `<button class="action-btn" onclick="mollifyFaction(${f.id})" ${isConcessionOnCooldown ? 'disabled' : ''}>💰 Concession ($0.3B) ${isConcessionOnCooldown ? '(Cooldown)' : ''}</button>
               <button class="action-btn" onclick="toggleSurveillance(${f.id})">${surveillanceBtnText}</button>`;

        grid.innerHTML += `
            <div class="dash-card">
                <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                    <h4 style="color:white;">${f.name}</h4>
                    <span style="color:${color}; font-weight:bold; font-size:0.8rem;">${game.theme?.id === "palestine-1936" ? "Alignment" : "Loyalty"}: ${f.loyalty}%</span>
                </div>
                <p style="font-size:0.72rem; color:var(--text-muted); margin-bottom:6px;">Influence: ${f.power}%</p>
                <p style="font-size:0.76rem; color:var(--accent-blue); margin-bottom:10px;"><strong>Demands:</strong> ${f.demands}</p>
                <div style="display:flex; flex-direction:column; gap:6px;">${factionActions}</div>
            </div>
        `;
    });
}

function renderCommodities() {
    const grid = document.getElementById('commodities-grid');
    if (!grid) return;
    grid.innerHTML = "";
    game.commodities.forEach(c => {
        const isPositive = c.trend.startsWith('+');
        grid.innerHTML += `
            <div class="dash-card">
                <small style="color:var(--text-muted); text-transform:uppercase;">${c.name}</small>
                <h3 style="color:white; margin:2px 0;">$${c.price} <small style="font-size:0.7rem; color:var(--text-muted);">/${c.unit}</small></h3>
                <div style="display:flex; justify-content:space-between; font-size:0.72rem; margin-top:4px;">
                    <span>Trend: <strong style="color:${isPositive ? 'var(--success)' : 'var(--danger)'}">${c.trend}</strong></span>
                    <span>Output: <strong>${c.playerOutput}</strong></span>
                </div>
            </div>
        `;
    });
}

function renderDynastyView() {
    const dyn = game.dynasty;
    if (!dyn) return;
    const jewishCampaign = game.theme?.playerCommunity === "jewish-agency";
    setSafeText('dyn-prestige', dyn.prestige ?? 1420);
    setSafeText('dyn-wealth', formatCampaignMoney(jewishCampaign ? game.realm?.treasury ?? 0 : dyn.wealth ?? 8.7, 1));
    setSafeText('dyn-favor', `${jewishCampaign ? game.theme.jewishCampaign?.support ?? 48 : dyn.publicFavor ?? 61}%`);
    setSafeText('dyn-influence', `${jewishCampaign ? game.theme.jewishCampaign?.diplomacy ?? 35 : dyn.influence ?? 74}%`);
    setSafeText('dyn-security', `${jewishCampaign ? game.theme.jewishCampaign?.security ?? 35 : dyn.successionSecurity ?? 83}%`);
    setSafeText('dyn-reputation', jewishCampaign ? 'Community council leadership' : dyn.reputation || 'Political leadership');
}

function renderSuccessionDashboard() {
    const container = document.getElementById('succession-system-container');
    if (!container) return;
    const ruler = game.characters.find(character => character.id === (game.dynasty?.headId || game.realm?.rulerId));
    const heir = game.characters.find(character => character.id === game.dynasty?.heirId);
    if (game.theme?.id === "palestine-1936") {
        const jewishCampaign = game.theme.playerCommunity === "jewish-agency";
        container.innerHTML = `
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
                <div>${game.theme.alternateHistoryOutcome ? 'Current interim leader' : jewishCampaign ? 'Jewish Agency executive' : 'Current committee chair'}<br><strong style="color:var(--accent-gold)">${ruler?.name || 'Unknown'}</strong></div>
                <div>${jewishCampaign ? 'Community council successor' : 'Continuity candidate'}<br><strong style="color:var(--accent-blue)">${heir?.name || 'No candidate recorded'}</strong></div>
                <div>${jewishCampaign ? 'Agency influence' : 'Political influence'}<br><strong>${game.dynasty?.influence ?? 0}%</strong></div>
            </div>
            <div style="font-size:0.72rem;color:var(--text-muted);margin-top:8px;">${jewishCampaign ? 'Leadership continuity represents succession within a political organization, not sovereign government.' : 'Leadership continuity is an abstract campaign mechanic, not a hereditary claim to govern Palestine.'}</div>
        `;
        return;
    }
    const skills = game.getRealmCouncilSkills();
    const technology = game.technology || { military: 0, economic: 0, cultural: 0 };
    const dynasticMembers = game.characters.filter(character => character.houseId === ruler?.houseId && !game.isCharacterDeceased(character));
    const contribution = dynasticMembers.reduce((total, character) => total + (character.personalPrestige || 0) * 0.05 + (character.titleTier || 0) * 25, 0);
    if (game.dynasty && !Number.isFinite(Number(game.dynasty.legacyPrestige))) {
        game.dynasty.legacyPrestige = Number(game.dynasty.prestige) || 0;
    }
    if (game.dynasty) game.dynasty.prestige = Math.round(game.dynasty.legacyPrestige + contribution);
    container.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:10px;">
            <label style="font-size:0.75rem;color:var(--text-muted);">Succession Law
                <select style="display:block;width:100%;margin-top:4px;" onchange="setSuccessionLaw(this.value)">
                    ${(game.succession.laws || []).map(law => `<option value="${law}" ${law === game.succession.law ? 'selected' : ''}>${law}</option>`).join('')}
                </select>
            </label>
            <div style="font-size:0.75rem;">Current Ruler<br><strong style="color:var(--accent-gold)">${ruler?.name || 'Unknown'}</strong></div>
            <div style="font-size:0.75rem;">Designated Heir<br><strong style="color:var(--accent-blue)">${heir?.name || 'No eligible dynastic heir'}</strong></div>
            <div style="font-size:0.75rem;">Living House Members<br><strong>${dynasticMembers.length}</strong></div>
        </div>
        <div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:8px;">${game.theme?.id === "palestine-1936"
            ? "Leadership continuity is an abstract campaign system, not a hereditary claim to govern Palestine."
            : "The heir is selected from living members of the ruler's house. Primogeniture follows the senior descendant line; Ultimogeniture favors the youngest line; Gavelkind and elective laws use their own ranking rules."}</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;font-size:0.72rem;">
            <div>Realm Diplomacy <strong>${skills.diplomacy}</strong> · Culture tech ${technology.cultural.toFixed(1)}</div>
            <div>Realm Martial <strong>${skills.martial}</strong> · Military tech ${technology.military.toFixed(1)}</div>
            <div>Realm Stewardship <strong>${skills.stewardship}</strong> · Economic tech ${technology.economic.toFixed(1)}</div>
            <div>Realm Intrigue <strong>${skills.intrigue}</strong> · Counterplot defense</div>
            <div>Realm Learning <strong>${skills.learning}</strong> · Research spread</div>
        </div>
    `;
}

function renderIntelligenceDashboard() {
    const wiretapsContainer = document.getElementById('wiretaps-container');
    if (wiretapsContainer) {
        if (game.intelligenceSystem.activeWiretaps.size === 0) {
            wiretapsContainer.innerHTML = `<span style="color:var(--text-muted)">No active electronic wiretaps deployed.</span>`;
        } else {
            let html = '<ul style="margin-left:18px;">';
            game.intelligenceSystem.activeWiretaps.forEach(targetId => {
                const target = game.characters.find(c => c.id === targetId && !game.isCharacterDeceased(c));
                const hasDossier = game.intelligenceSystem.discoveredSecrets.has(targetId);
                html += `<li>Target: <strong>${target ? target.name : 'Unknown'}</strong> — ${hasDossier ? `<span style="color:var(--danger)">Dossier Unlocked: "${target.secret}"</span>` : 'Monitoring conversations...'}</li>`;
            });
            html += '</ul>';
            wiretapsContainer.innerHTML = html;
        }
    }

    const rumorsContainer = document.getElementById('rumors-container');
    if (rumorsContainer) {
        const activeRumors = game.intelligenceSystem.rumors.filter(r => r.status !== 'Resolved');
        if (activeRumors.length === 0) {
            rumorsContainer.innerHTML = `<div class="dash-card"><span style="color:var(--text-muted)">No court rumors flagged by counterintelligence.</span></div>`;
        } else {
            rumorsContainer.innerHTML = activeRumors.map(r => `
                <div class="dash-card">
                    <h4 style="color:var(--warning); margin-bottom:4px;">RUMOR DOSSIER</h4>
                    <p style="font-size:0.78rem; color:var(--text-main); margin-bottom:6px;">"${r.text}"</p>
                    <div style="font-size:0.7rem; color:var(--text-muted); margin-bottom:6px; text-transform:uppercase; letter-spacing:1px;">
                        Status: <strong style="color:var(--accent-blue)">${r.status || (r.verified ? 'Confirmed' : 'Rumor')}</strong>
                    </div>
                    <button class="action-btn" style="width:100%; text-align:center; margin-bottom:6px;" onclick="closeRumor(${r.id})">Close Rumor</button>
                    <div style="font-size:0.72rem; display:flex; justify-content:space-between; margin-bottom:8px;">
                        <span>Confidence: <strong>${r.confidence}%</strong></span>
                        <span>Evidence: <strong>${typeof r.evidence === 'number' ? r.evidence : 0}%</strong></span>
                        <span>Threat Level: <strong style="color:var(--danger)">${r.risk}</strong></span>
                    </div>
                    <button class="action-btn primary" style="width:100%; text-align:center;" onclick="investigateRumor(${r.id})">🔍 Investigate Rumor (-$0.2B)</button>
                </div>
            `).join('');
        }
    }

    const casesContainer = document.getElementById('cases-container');
    if (casesContainer) {
        const cases = game.intelligenceSystem.cases || [];
        if (cases.length === 0) {
            casesContainer.innerHTML = `<div class="dash-card"><span style="color:var(--text-muted)">No intelligence cases currently on file.</span></div>`;
        } else {
            casesContainer.innerHTML = cases.slice().reverse().map(c => {
                const subject = game.characters.find(ch => ch.id === c.subjectId && !game.isCharacterDeceased(ch));
                const isOpen = c.status === 'Open';
                return `
                    <div class="dash-card">
                        <h4 style="color:${isOpen ? 'var(--warning)' : 'var(--text-muted)'}; margin-bottom:4px;">${isOpen ? 'OPEN CASE' : 'CLOSED CASE'}</h4>
                        <p style="font-size:0.78rem; margin-bottom:6px;"><strong>${c.title}</strong></p>
                        <div style="font-size:0.7rem; color:var(--text-muted); margin-bottom:6px;">Type: ${c.type || 'General Intelligence'} • Subject: ${subject ? subject.name : 'Unknown'} • Evidence: ${c.evidence || 0}%</div>
                        <div style="font-size:0.7rem; color:var(--text-muted); margin-bottom:8px;">${isOpen ? (c.notes || 'Investigation active.') : `Closed: ${c.closureReason || 'No reason recorded.'}`}</div>
                        ${isOpen ? `<button class="action-btn" style="width:100%;" onclick="closeIntelligenceCase(${c.id})">Close Case</button>` : `<div style="font-size:0.68rem; color:var(--text-muted);">Archived ${c.closedAt ? new Date(c.closedAt).toLocaleDateString('en-GB') : ''}</div>`}
                    </div>
                `;
            }).join('');
        }
    }
}

function renderLegacyHistory() {
    const container = document.getElementById('legacy-history-container');
    if (!container) return;
    if (game.legacy.length === 0) {
        container.innerHTML = `<div class="dash-card"><span style="color:var(--text-muted)">Your reign is currently active. Historical reign biographies will be generated upon ruler death. HISTORY JUDGES YOU.</span></div>`;
    } else {
        container.innerHTML = game.legacy.map(l => `
            <div class="dash-card" style="border-left: 3px solid var(--accent-gold);">
                <h4 style="color:var(--accent-gold); margin-bottom:2px;">${l.name.toUpperCase()} — ${l.title}</h4>
                <small style="color:var(--text-muted);">Reign Ended: ${l.reignEndYear} • State GDP: $${l.gdp.toFixed(1)}B • Historical Approval: ${l.approval}%</small>
                <p style="font-size:0.8rem; margin-top:6px; line-height:1.4;">${l.bio}</p>
            </div>
        `).join('');
    }
}

function publishNewspaper() {
    const dateEl = document.getElementById('news-date');
    const headlineEl = document.getElementById('news-headline');
    const leadEl = document.getElementById('news-lead');
    const sidesEl = document.getElementById('news-sides');
    const titleEl = document.getElementById('news-outlet-title');
    const biasTagEl = document.getElementById('news-bias-tag');
    const paperPanel = document.getElementById('newspaper-panel');

    if (!dateEl || !headlineEl || !leadEl || !sidesEl) return;

    const dateStr = game.date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }).toUpperCase();
    dateEl.innerText = `${dateStr} EDITION`;

    if (paperPanel) {
        paperPanel.className = 'newspaper-panel ' + (currentMediaOutlet === 'opposition' ? 'opposition' : (currentMediaOutlet === 'tabloid' ? 'tabloid' : ''));
    }

    if (game.theme?.id === "palestine-1936") {
        const outlets = {
            state: ["The Jerusalem Bulletin", "JERUSALEM • BRITISH MANDATE PALESTINE"],
            opposition: ["Political Voices", "PALESTINIAN POLITICAL ORGANIZATIONS"],
            tabloid: ["Community Notices", "LOCAL REPORTS • VERIFY BEFORE SHARING"]
        };
        const [title, tag] = outlets[currentMediaOutlet] || outlets.state;
        if (titleEl) titleEl.innerText = title;
        if (biasTagEl) biasTagEl.innerText = tag;
    } else {
        const outlets = {
            state: ["The Jerusalem Bulletin", "JERUSALEM • BRITISH MANDATE PALESTINE"],
            opposition: ["Political Voices", "PALESTINIAN POLITICAL ORGANIZATIONS"],
            tabloid: ["Community Notices", "LOCAL REPORTS • VERIFY BEFORE SHARING"]
        };
        const [title, tag] = outlets[currentMediaOutlet] || outlets.state;
        if (titleEl) titleEl.innerText = title;
        if (biasTagEl) biasTagEl.innerText = tag;
    }

    let headline = "", lead = "";
    if (game.monthActions && game.monthActions.length > 0) {
        const act = game.monthActions[game.monthActions.length - 1];
        headline = currentMediaOutlet === 'opposition' ? `QUESTIONS RAISED OVER: ${act.headline}` : act.headline;
        lead = act.lead;
    }

    const openingStrikeBulletin = game.theme?.id === "palestine-1936" && game.totalMonthsPassed === 0;
    headlineEl.innerText = headline || (openingStrikeBulletin
        ? "THE ARAB HIGHER COMMITTEE IS FORMED"
        : "No major developments recorded");
    leadEl.innerText = lead || (openingStrikeBulletin
        ? "The committee is established on 25 April to coordinate Palestinian Arab political leadership, following the general strike that began six days earlier."
        : "This edition contains no significant developments.");
    sidesEl.innerHTML = "";

    const socialFeedContainer = document.getElementById('social-feed-container');
    if (socialFeedContainer) {
        const posts = [];
        if (!posts.length) {
            socialFeedContainer.innerHTML = '<div class="social-card">No community notices have been recorded.</div>';
            return;
        }
        socialFeedContainer.innerHTML = posts.map(p => `
            <div class="social-card">
                <div class="social-author">${p.handle} <span class="social-hashtag">${p.tag}</span></div>
                <div>${p.text}</div>
            </div>
        `).join('');
    }
}

// ─── REVOLUTION DASHBOARD ─────────────────────────────────────────────────────
function renderRevolutionDashboard() {
    const container = document.getElementById('revolution-dashboard');
    if (!container) return;
    const r = game.revolution;
    const palestineScenario = game.theme?.id === "palestine-1936";
    const jewishCampaign = game.theme?.playerCommunity === "jewish-agency";

    const stageBadgeColor = {
        dormant:      '#4b5563',
        agitation:    '#d97706',
        organization: '#b45309',
        unrest:       '#dc2626',
        insurrection: '#991b1b',
        revolution:   '#7f1d1d',
        civil_war:    '#450a0a',
        new_regime:   '#166534'
    };

    const stageColor = stageBadgeColor[r.stage] || '#4b5563';
    const fervor = game.regime.revolutionaryPressure;
    const lastClash = r.lastClash;

    const leaderCards = r.leaders.map(lid => {
        const ldr = game.characters.find(c => c.id === lid && !game.isCharacterDeceased(c));
        if (!ldr) return '';
        const statusColor = ldr.status === 'Imprisoned' ? 'var(--danger)' : ldr.exiled ? '#a78bfa' : '#34d399';
        const statusLabel = ldr.status === 'Imprisoned' ? '🔒 IMPRISONED' : ldr.exiled ? '✈️ EXILED' : '⚡ ACTIVE';
        return `
            <div style="background:#0f172a;border:1px solid ${stageColor};border-radius:8px;padding:10px;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <span style="font-weight:700;color:#f1f5f9;">${ldr.name}</span>
                    <span style="font-size:0.7rem;color:${statusColor};">${statusLabel}</span>
                </div>
                <div style="font-size:0.75rem;color:#94a3b8;margin-bottom:4px;">${ldr.role} • ${ldr.ideology || 'Unknown ideology'} • Age ${ldr.age}</div>
                <div style="font-size:0.72rem;color:#64748b;margin-bottom:8px;">Popularity ${ldr.popularity || ldr.publicSupport || 0}% • Influence ${ldr.influence || ldr.militarySupport || 0}%</div>
                ${!palestineScenario && ldr.status !== 'Imprisoned' && !ldr.exiled ? `
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    <button onclick="revActionNegotiate(${ldr.id})" style="font-size:0.68rem;padding:3px 7px;background:#1e3a5f;border:none;color:#93c5fd;border-radius:4px;cursor:pointer;">🤝 Negotiate</button>
                    <button onclick="revActionSurveil(${ldr.id})" style="font-size:0.68rem;padding:3px 7px;background:#1c2f3a;border:none;color:#67e8f9;border-radius:4px;cursor:pointer;">🔭 Surveil</button>
                    <button onclick="revActionArrest(${ldr.id})" style="font-size:0.68rem;padding:3px 7px;background:#3b0a0a;border:none;color:#fca5a5;border-radius:4px;cursor:pointer;">🔒 Arrest</button>
                    <button onclick="revActionExile(${ldr.id})" style="font-size:0.68rem;padding:3px 7px;background:#2d1f5e;border:none;color:#c4b5fd;border-radius:4px;cursor:pointer;">✈️ Exile</button>
                    <button onclick="revActionCoopt(${ldr.id})" style="font-size:0.68rem;padding:3px 7px;background:#14352e;border:none;color:#6ee7b7;border-radius:4px;cursor:pointer;">🎖️ Co-opt</button>
                </div>` : ''}
            </div>
        `;
    }).join('');

    const orgList = r.organizations.map(o => `
        <div style="background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:8px;margin-bottom:6px;font-size:0.75rem;">
            <div style="font-weight:700;color:#fbbf24;">${o.discovered ? '🔓' : '🕳️'} ${o.name}</div>
            <div style="color:#64748b;">${o.ideology} • Support ${o.support}% • Org ${o.organization}% • Armed Cells: ${o.armedCells || 0}</div>
        </div>
    `).join('');

    const cellList = r.cells.map(cell => {
        const province = game.provinces.find(p => p.id === cell.provinceId);
        const provinceName = cell.province || cell.provinceName || province?.name || "Unknown Province";
        // Normalize older saves that stored the province under another key.
        if (!cell.province) cell.province = provinceName;
        return `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;background:#0f172a;border:1px solid #1e293b;border-radius:5px;font-size:0.72rem;margin-bottom:4px;">
            <span style="color:#94a3b8;">${cell.armed ? '⚔️' : '🕳️'} ${provinceName}</span>
            <span style="color:#64748b;">Str ${cell.strength}% • Sec ${cell.secrecy}%</span>
        </div>
    `;
    }).join('');

    function bar(val, color) {
        return `<div style="height:5px;background:#1e293b;border-radius:3px;margin-top:3px;"><div style="height:5px;width:${val}%;background:${color};border-radius:3px;transition:width 0.4s;"></div></div>`;
    }

    const volunteerRecruitment = typeof PALESTINE_VOLUNTEER_RECRUITMENT === "undefined"
        ? { count: 100, cost: 1.0, monthlyMaintenancePerVolunteer: 0.005, maximum: 25000 }
        : PALESTINE_VOLUNTEER_RECRUITMENT;
    const availableWorkers = Math.floor(Math.max(0, Number(game.demographics?.civilianWorkforce) || 0) * 1000000);
    const canOrganizeVolunteers = palestineScenario &&
        r.active &&
        !game.theme.alternateHistoryOutcome &&
        !game.activeEvent &&
        Number(game.realm.treasury) >= volunteerRecruitment.cost &&
        availableWorkers >= volunteerRecruitment.count &&
        (Number(r.armedManpower) || 0) + volunteerRecruitment.count <= volunteerRecruitment.maximum;
    const canDeclareRevolution = palestineScenario &&
        !r.revolutionDeclared &&
        !game.theme.alternateHistoryOutcome &&
        !game.activeEvent;
    const activeOperations = Array.isArray(r.activeOperations) ? r.activeOperations : [];
    const operationsHistory = Array.isArray(r.operationsHistory) ? r.operationsHistory : [];
    const governmentDeathsTotal = Math.max(0, Number(palestineScenario ? r.mandateDeaths : r.governmentDeaths) || 0);
    const governmentWoundedTotal = Math.max(0, Number(palestineScenario ? r.mandateWounded : r.governmentWounded) || 0);
    const rebelDeathsTotal = Math.max(0, Number(r.rebelDeaths ?? r.deaths) || 0);
    const rebelWoundedTotal = Math.max(0, Number(r.rebelWounded) || 0);
    const decisiveUprisingOutcome = palestineScenario &&
        r.revolutionDeclared &&
        !r.revolutionSucceeded &&
        !game.theme.alternateHistoryOutcome &&
        ((Number(r.frontScore) || 0) >= 100 || (Number(r.mandateSecurityManpower) || 0) <= 0);
    const operationControls = palestineScenario && r.revolutionDeclared && !game.theme.alternateHistoryOutcome ? `
        <div style="margin:0 0 14px;padding:12px;background:#0b1324;border:1px solid #334155;border-radius:7px;">
            <div style="font-size:0.9rem;font-weight:700;color:#f1f5f9;margin-bottom:5px;">Revolutionary Operations</div>
            <div style="font-size:0.74rem;color:#94a3b8;margin-bottom:9px;">Choose a district and operation. Results resolve over time and may affect volunteers, Mandate forces, local support, and civilian protection.</div>
            ${activeOperations.length ? activeOperations.map(operation => `
                <div style="padding:8px;margin-bottom:8px;background:#111c30;border-radius:5px;color:#fbbf24;">
                    In progress: ${operation.name} — ${operation.provinceName} (${operation.progress || 0}%)
                    <div style="height:5px;background:#1e293b;border-radius:3px;margin-top:5px;"><div style="height:5px;width:${operation.progress || 0}%;background:#d97706;border-radius:3px;"></div></div>
                </div>
            `).join('') : `
                <label style="display:block;font-size:0.72rem;color:#cbd5e1;margin-bottom:8px;">Target district
                    <select id="palestine-operation-district" style="display:block;width:100%;margin-top:4px;padding:6px;background:#111827;color:#f8fafc;border:1px solid #475569;border-radius:4px;">
                        ${game.provinces.map(province => `<option value="${province.id}">${province.name}</option>`).join('')}
                    </select>
                </label>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button class="action-btn" onclick="launchPalestinianOperation('generalStrike', document.getElementById('palestine-operation-district').value)" ${game.activeEvent || game.realm.treasury < 0.1 ? "disabled" : ""}>Coordinated General Strike (P£0.10M)</button>
                    <button class="action-btn" onclick="launchPalestinianOperation('districtDefense', document.getElementById('palestine-operation-district').value)" ${game.activeEvent || game.realm.treasury < 0.15 ? "disabled" : ""}>Community Defense (P£0.15M)</button>
                    <button class="action-btn primary" onclick="launchPalestinianOperation('armedResistance', document.getElementById('palestine-operation-district').value)" ${game.activeEvent || game.realm.treasury < 0.2 || (Number(r.armedManpower) || 0) < 500 ? "disabled" : ""}>Armed Resistance (P£0.20M)</button>
                    <button class="action-btn" onclick="launchPalestinianOperation('outpostRaid', document.getElementById('palestine-operation-district').value)" ${game.activeEvent || game.realm.treasury < 0.3 || (Number(r.armedManpower) || 0) < 100 ? "disabled" : ""}>Raid British outpost (P£0.30M; 100+ volunteers)</button>
                    <button class="action-btn" onclick="launchPalestinianOperation('patrolAmbush', document.getElementById('palestine-operation-district').value)" ${game.activeEvent || game.realm.treasury < 0.25 || (Number(r.armedManpower) || 0) < 100 ? "disabled" : ""}>Ambush British patrol (P£0.25M; 100+ volunteers)</button>
                </div>
            `}
            ${operationsHistory.length ? `
                <div style="margin-top:10px;font-size:0.72rem;color:#94a3b8;">
                    <strong style="color:#cbd5e1;">Recent operations</strong>
                    ${operationsHistory.slice(0, 3).map(operation => `<div style="margin-top:4px;">${operation.success ? "Succeeded" : "Failed"} — ${operation.name} in ${operation.provinceName}: ${operation.detail}</div>`).join('')}
                </div>
            ` : ""}
        </div>
    ` : "";
    const conduct = game.theme.playerConduct || { score: 0, label: "Peaceful professional", actions: [] };
    const conductHistory = (conduct.actions || []).slice(0, 4).map(entry =>
        `<span style="display:inline-block;margin:4px 5px 0 0;padding:3px 6px;background:#1e293b;border-radius:4px;">${entry.action}</span>`
    ).join('');
    const palestineActions = palestineScenario && game.theme.playerCommunity === "jewish-agency" ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px;padding:12px;background:#0b1324;border:1px solid #334155;border-radius:7px;">
            <div style="width:100%;font-size:0.76rem;color:#cbd5e1;">Lead the Jewish Agency through civic services, labor organizing, diplomacy, and community protection. Choices affect support and your political-conduct profile.</div>
            <button class="action-btn primary" onclick="organizeJewishCommunityAction('relief')">Fund neighborhood relief (P£0.30M)</button>
            <button class="action-btn" onclick="organizeJewishCommunityAction('labor')">Organize labor council (P£0.20M)</button>
            <button class="action-btn" onclick="organizeJewishCommunityAction('protest')">Organize public protest (P£0.05M)</button>
            <button class="action-btn" onclick="organizeJewishCommunityAction('strike')">Organize labor strike (P£0.15M)</button>
            <button class="action-btn" onclick="organizeJewishCommunityAction('petition')">Petition Mandate Commission (P£0.10M)</button>
            <button class="action-btn" onclick="organizeJewishCommunityAction('dialogue')">Open intercommunal talks (P£0.20M)</button>
            <button class="action-btn" onclick="organizeJewishCommunityAction('protection')">Expand community protection (P£0.25M)</button>
            <div style="width:100%;font-size:0.72rem;color:#cbd5e1;">Jewish community support: ${game.theme.jewishCampaign?.support || 0}% • Civic relief: ${game.theme.jewishCampaign?.relief || 0}% • Mandate engagement: ${game.theme.jewishCampaign?.diplomacy || 0}% • Community protection: ${game.theme.jewishCampaign?.security || 0}% • Intercommunal trust: ${game.theme.communityRelations || 0}%</div>
        </div>
    ` : palestineScenario && !game.theme.alternateHistoryOutcome ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 14px;padding:12px;background:#0b1324;border:1px solid #334155;border-radius:7px;">
            <div style="width:100%;font-size:0.76rem;color:#cbd5e1;">Choose civic pressure or an alternate-history armed uprising. Strikes and protests raise support and organization but also increase disruption and Mandate pressure.</div>
            <label style="font-size:0.72rem;color:#cbd5e1;">District
                <select id="palestine-public-action-district" style="margin-left:5px;padding:5px;background:#111827;color:#f8fafc;border:1px solid #475569;border-radius:4px;">
                    ${game.provinces.map(province => `<option value="${province.id}">${province.name}</option>`).join('')}
                </select>
            </label>
            <button class="action-btn" onclick="organizePalestinianCollectiveAction('protest', document.getElementById('palestine-public-action-district').value)">Organize protest (P£0.05M)</button>
            <button class="action-btn" onclick="organizePalestinianCollectiveAction('strike', document.getElementById('palestine-public-action-district').value)">Organize strike (P£0.15M)</button>
            <button class="action-btn primary" onclick="declarePalestinianRevolution()" ${canDeclareRevolution ? "" : "disabled"}>
                ${r.revolutionDeclared ? "Revolution Declared" : "Declare Revolution (alternate history)"}
            </button>
            <button class="action-btn" onclick="organizePalestinianArmedVolunteers()" ${canOrganizeVolunteers ? "" : "disabled"}>
                Organize ${volunteerRecruitment.count.toLocaleString()} Armed Volunteers (P£${volunteerRecruitment.cost.toFixed(2)}M)
            </button>
            <div style="width:100%;font-size:0.7rem;color:#94a3b8;">Upkeep: P£${((Number(r.armedManpower) || 0) * volunteerRecruitment.monthlyMaintenancePerVolunteer).toFixed(2)}M/month (P£5,000 per volunteer) • Volunteer limit: ${Math.floor(Number(r.armedManpower) || 0).toLocaleString()} / ${volunteerRecruitment.maximum.toLocaleString()} • Intercommunal trust: ${game.theme.communityRelations || 0}%.</div>
        </div>
    ` : "";
    const conductPanel = palestineScenario ? `
        <div style="margin:0 0 14px;padding:10px;background:#111827;border:1px solid #334155;border-radius:7px;">
            <div style="font-size:0.68rem;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;">Political conduct record</div>
            <div style="font-size:0.88rem;font-weight:700;color:#e2e8f0;margin-top:3px;">${conduct.label || "Peaceful professional"} • ${Math.round(Number(conduct.score) || 0)}/100</div>
            <div style="height:5px;background:#1e293b;border-radius:3px;margin-top:5px;"><div style="height:5px;width:${Math.max(0, Math.min(100, Number(conduct.score) || 0))}%;background:#c4844d;border-radius:3px;"></div></div>
            <div style="font-size:0.68rem;color:#94a3b8;margin-top:5px;">Tracks your choices from civic organizing through militancy to insurgency; it is a campaign conduct system, not a wanted-level meter.</div>
            <div style="font-size:0.68rem;color:#cbd5e1;margin-top:3px;">Recent actions: ${conductHistory || "No actions recorded yet."}</div>
        </div>
    ` : "";

    container.innerHTML = `
        <div style="border:1px solid ${stageColor};border-radius:10px;padding:16px;background:#080f1c;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                <div>
                    <div style="font-size:0.65rem;color:#64748b;text-transform:uppercase;letter-spacing:2px;">${palestineScenario ? "PALESTINE CAMPAIGN" : "REVOLUTIONARY CRISIS ENGINE"}</div>
                    <div style="font-size:1.1rem;font-weight:800;color:#f1f5f9;margin-top:2px;">
                        ${jewishCampaign ? 'JEWISH AGENCY COMMUNITY CAMPAIGN' : r.revolutionSucceeded ? (palestineScenario ? '🔴 INTERIM ADMINISTRATION' : '🔴 NEW REGIME') : (r.active ? (palestineScenario ? (r.revolutionDeclared ? '⚑ REVOLUTION DECLARED' : 'GENERAL STRIKE & POLITICAL ORGANIZING') : '⚑ REVOLUTION ACTIVE') : (r.crushed ? '⚔️ MOVEMENT SUPPRESSED' : '● DORMANT'))}
                    </div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:0.68rem;color:#64748b;">${jewishCampaign ? "CAMPAIGN FOCUS" : "STAGE"}</div>
                    <div style="font-size:0.82rem;font-weight:700;color:${stageColor};text-transform:uppercase;">${jewishCampaign ? "CIVIC ORGANIZING" : r.stage}</div>
                    ${r.active ? `<div style="font-size:0.65rem;color:#4b5563;">Month ${r.monthsActive} active</div>` : ''}
                </div>
            </div>

            ${fervor >= 80 ? `<div style="background:#3b0a0a;border:1px solid #dc2626;border-radius:6px;padding:8px;margin-bottom:12px;font-size:0.75rem;color:#fca5a5;">⚠️ ${palestineScenario ? "MANDATE PRESSURE" : "REVOLUTIONARY PRESSURE"}: <strong>${fervor}%</strong>${!palestineScenario && fervor >= 100 ? ' — CRITICAL: MOVEMENT ACTIVATING' : ''}</div>` : ''}
            ${r.clashes ? `<div class="dash-card" style="padding:9px;margin-bottom:12px;">
                <h4 style="color:white;margin-bottom:4px;">${palestineScenario ? "Uprising Front Progress" : "Civil War Front"} • ${r.clashes} clash(es) • Front ${r.frontScore > 0 ? '+' : ''}${r.frontScore || 0}</h4>
                ${palestineScenario ? `<div style="font-size:0.72rem;color:#cbd5e1;margin-bottom:4px;">Reach +100 for a decisive alternate-history victory and interim-administration event; −100 or no remaining volunteers means defeat.</div>` : ""}
                <div style="font-size:0.74rem;color:#94a3b8;">Cumulative — ${palestineScenario ? "Mandate" : "Government"}: ${governmentDeathsTotal.toLocaleString()} killed + ${governmentWoundedTotal.toLocaleString()} wounded = ${(governmentDeathsTotal + governmentWoundedTotal).toLocaleString()} casualties; ${(Number(r.governmentCaptives) || 0).toLocaleString()} captured. Revolution: ${rebelDeathsTotal.toLocaleString()} killed + ${rebelWoundedTotal.toLocaleString()} wounded = ${(rebelDeathsTotal + rebelWoundedTotal).toLocaleString()} casualties; ${(Number(r.rebelCaptives) || 0).toLocaleString()} captured.</div>
                ${palestineScenario ? `<div style="font-size:0.72rem;color:#94a3b8;margin-top:3px;">Remaining manpower — Mandate: ${Math.floor(Number(r.mandateSecurityManpower) || 0).toLocaleString()} active, ${Math.floor(Number(r.mandateSecurityWounded) || 0).toLocaleString()} wounded; rebels: ${Math.floor(Math.max(0, (Number(r.armedManpower) || 0) - (Number(r.woundedRebels) || 0))).toLocaleString()} active, ${Math.floor(Number(r.woundedRebels) || 0).toLocaleString()} wounded.</div>` : ''}
                ${lastClash ? `<div style="font-size:0.72rem;color:#64748b;margin-top:4px;">Latest clash: ${palestineScenario ? "Mandate forces" : "Govt."} ${lastClash.governmentDeaths} killed, ${lastClash.governmentWounded} wounded, ${lastClash.governmentCaptured} captured • Rebels ${lastClash.rebelDeaths} killed, ${lastClash.rebelWounded} wounded, ${lastClash.rebelCaptured} captured</div>` : ''}
            </div>` : ''}

            ${decisiveUprisingOutcome ? `<div style="padding:10px;margin-bottom:12px;background:#12301f;border:1px solid #22c55e;border-radius:6px;color:#dcfce7;">
                Decisive victory reached. Continue to the interim-administration decision.
                <button class="action-btn primary" style="display:block;margin-top:8px;" onclick="completePalestinianUprising()">Proceed to Interim Administration</button>
            </div>` : ""}

            ${palestineActions}
            ${conductPanel}
            ${operationControls}

            ${jewishCampaign ? `
            <div style="padding:10px;background:#0b1324;border:1px solid #334155;border-radius:6px;color:#cbd5e1;font-size:0.76rem;">
                The campaign centers on Jewish Agency leadership, community councils, labor groups, civic services, and relations among communities. Your local initiatives and scheduled events shape support, relief, diplomacy, and intercommunal trust.
            </div>
            ` : r.active ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
                <div style="background:#0b1324;padding:10px;border-radius:6px;">
                    <div style="font-size:0.65rem;color:#64748b;text-transform:uppercase;">Organization</div>
                    <div style="font-size:1rem;font-weight:700;color:#fbbf24;">${r.organization}%</div>
                    ${bar(r.organization,'#d97706')}
                </div>
                <div style="background:#0b1324;padding:10px;border-radius:6px;">
                    <div style="font-size:0.65rem;color:#64748b;text-transform:uppercase;">Popular Support</div>
                    <div style="font-size:1rem;font-weight:700;color:#f87171;">${r.popularSupport}%</div>
                    ${bar(r.popularSupport,'#dc2626')}
                </div>
                <div style="background:#0b1324;padding:10px;border-radius:6px;">
                    <div style="font-size:0.65rem;color:#64748b;text-transform:uppercase;">Armed Support</div>
                    <div style="font-size:1rem;font-weight:700;color:#ef4444;">${r.armedSupport}%</div>
                    ${bar(r.armedSupport,'#b91c1c')}
                </div>
                <div style="background:#0b1324;padding:10px;border-radius:6px;">
                    <div style="font-size:0.65rem;color:#64748b;text-transform:uppercase;">Rev. Legitimacy</div>
                    <div style="font-size:1rem;font-weight:700;color:#a78bfa;">${r.revolutionaryLegitimacy}%</div>
                    ${bar(r.revolutionaryLegitimacy,'#7c3aed')}
                </div>
            </div>

            ${r.leaders.length > 0 ? `<div style="font-size:0.65rem;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;">REVOLUTIONARY LEADERSHIP</div>${leaderCards}` : ''}
            ${r.organizations.length > 0 ? `<div style="font-size:0.65rem;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;margin-top:10px;">UNDERGROUND ORGANIZATIONS</div>${orgList}` : ''}
            ${r.cells.length > 0 ? `<div style="font-size:0.65rem;color:#64748b;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;margin-top:10px;">PROVINCIAL CELLS (${r.cells.length})</div>${cellList}` : ''}
            ` : `<div style="color:#4b5563;font-size:0.8rem;text-align:center;padding:20px 0;">No active revolutionary movement.<br>Revolutionary Pressure: <strong style="color:${fervor > 60 ? '#d97706' : '#64748b'};">${fervor}%</strong></div>`}
        </div>
    `;
}

// ─── REVOLUTIONARY CHARACTER ACTION HANDLERS ──────────────────────────────────
function revActionNegotiate(charId) {
    const ldr = game.characters.find(c => c.id === charId);
    if (!ldr) return;
    const r = game.revolution;
    r.organization += 8;
    r.cooldown = Math.max(r.cooldown, 3);
    game.realm.approval += 5;
    game.realm.stability += 5;
    log(`🤝 Opened secret negotiations with ${ldr.name}. Movement gains legitimacy from the concession.`);
    updateUI();
}

function revActionSurveil(charId) {
    const ldr = game.characters.find(c => c.id === charId);
    if (!ldr) return;
    ldr.underSurveillance = true;
    if (game.intelligenceSystem) game.intelligenceSystem.activeWiretaps.add(charId);
    game.intelligence.domesticControl = Math.min(100, game.intelligence.domesticControl + 10);
    log(`🔭 24/7 surveillance placed on ${ldr.name}. Intel will reveal organization structure.`);
    updateUI();
}

function revActionArrest(charId) {
    const ldr = game.characters.find(c => c.id === charId);
    if (!ldr || ldr.status === 'Imprisoned') return;
    const r = game.revolution;
    if (Math.random() < 0.55) {
        ldr.status = 'Imprisoned';
        ldr.imprisoned = true;
        if (typeof registerPrisonerCharacter === 'function') registerPrisonerCharacter(ldr, 'revolutionaries');
        r.governmentResponse += 20;
        // Martyr effect
        r.organization += 20;
        r.popularSupport += 12;
        log(`🔒 ${ldr.name} ARRESTED AND IMPRISONED. Martyrdom effect: +20 org, +12 popular support.`);
    } else {
        r.organization += 8;
        log(`Arrest attempt on ${ldr.name} FAILED — went underground. Organization +8.`);
    }
    updateUI();
}

/* UI Navigation & Title Screen Modal Functions */

function showTitleScreen() {
    const ts = document.getElementById('title-screen');
    if (ts) ts.style.display = 'flex';
    checkContinuePreview();
}

function hideTitleScreen() {
    const ts = document.getElementById('title-screen');
    if (ts) ts.style.display = 'none';
}

function showNewGameModal() {
    const m = document.getElementById('new-game-modal');
    if (m) m.style.display = 'flex';
}

function closeNewGameModal() {
    const m = document.getElementById('new-game-modal');
    if (m) m.style.display = 'none';
}

function showLoadGameModal() {
    const m = document.getElementById('load-game-modal');
    if (m) {
        m.style.display = 'flex';
        renderRecentSavesList();
    }
}

function closeLoadGameModal() {
    const m = document.getElementById('load-game-modal');
    if (m) m.style.display = 'none';
}

function openPauseMenu() {
    setSpeed(0);
    const m = document.getElementById('pause-menu-modal');
    if (m) m.style.display = 'flex';
}

function closePauseMenu() {
    const m = document.getElementById('pause-menu-modal');
    if (m) m.style.display = 'none';
}

function promptReturnToTitle() {
    closePauseMenu();
    const m = document.getElementById('return-title-modal');
    if (m) m.style.display = 'flex';
}

function closeReturnTitleModal() {
    const m = document.getElementById('return-title-modal');
    if (m) m.style.display = 'none';
}

function showSettingsModal() {
    const m = document.getElementById('settings-modal');
    if (m) m.style.display = 'flex';
}

function closeSettingsModal() {
    const m = document.getElementById('settings-modal');
    if (m) m.style.display = 'none';
}

function showCreditsModal() {
    const m = document.getElementById('credits-modal');
    if (m) m.style.display = 'flex';
}

function closeCreditsModal() {
    const m = document.getElementById('credits-modal');
    if (m) m.style.display = 'none';
}

function revActionExile(charId) {
    const ldr = game.characters.find(c => c.id === charId);
    if (!ldr || ldr.exiled) return;
    const r = game.revolution;
    ldr.status = 'Exiled';
    ldr.exiled = true;
    r.organization -= 10;
    r.popularSupport -= 5;
    game.realm.treasury -= 0.05;
    log(`✈️ ${ldr.name} forcibly exiled. Movement loses organizational capacity.`);
    updateUI();
}

function revActionCoopt(charId) {
    const ldr = game.characters.find(c => c.id === charId);
    if (!ldr) return;
    const r = game.revolution;
    if (Math.random() < 0.35) {
        // Success
        ldr.role = 'Minister (Co-opted)';
        ldr.opinion = 40;
        ldr.revolutionary = false;
        r.leaders = r.leaders.filter(id => id !== charId);
        r.organization -= 25;
        r.popularSupport -= 15;
        log(`🎖️ ${ldr.name} ACCEPTED ministerial post. Co-opted — movement loses principal leader.`);
        if (r.leaders.length === 0) {
            r.active = false;
            r.stage = 'dormant';
            log('Revolutionary movement collapses without leadership.');
        }
    } else {
        r.popularSupport += 12;
        r.organization += 8;
        log(`Co-optation REJECTED by ${ldr.name}. Used offer as revolutionary propaganda.`);
    }
    updateUI();
}
