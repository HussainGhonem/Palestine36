const ACCESSIBILITY_FONT_KEY = "palestine_1936_text_size";
const ACCESSIBILITY_MOTION_KEY = "palestine_1936_reduce_motion";
let accessibilityModalObserver = null;
let accessibilityActiveModal = null;
const accessibilityModalReturnTargets = new WeakMap();
const ACCESSIBILITY_DISTRICT_NAMES = {
    1: "GALILEE district",
    2: "ACRE district",
    3: "JERUSALEM district",
    4: "HAIFA district",
    5: "GAZA district",
    6: "NABLUS district",
    7: "JAFFA district",
    8: "HEBRON district"
};

function applyTextSize(size) {
    const allowedSizes = new Set(["default", "large", "larger"]);
    const selectedSize = allowedSizes.has(size) ? size : "default";
    document.documentElement.dataset.textSize = selectedSize;
    localStorage.setItem(ACCESSIBILITY_FONT_KEY, selectedSize);
    const input = document.getElementById("setting-text-size");
    if (input && input.value !== selectedSize) input.value = selectedSize;
}

function applyReducedMotion(enabled) {
    const reduceMotion = Boolean(enabled);
    document.documentElement.classList.toggle("reduce-motion", reduceMotion);
    localStorage.setItem(ACCESSIBILITY_MOTION_KEY, String(reduceMotion));
    const input = document.getElementById("setting-reduced-motion");
    if (input && input.checked !== reduceMotion) input.checked = reduceMotion;
}

function loadAccessibilitySettings() {
    const storedSize = localStorage.getItem(ACCESSIBILITY_FONT_KEY) || "default";
    applyTextSize(storedSize);
    const storedMotion = localStorage.getItem(ACCESSIBILITY_MOTION_KEY);
    const osPrefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false;
    applyReducedMotion(storedMotion === null ? osPrefersReducedMotion : storedMotion === "true");
}

function getAccessibilityDialogs() {
    return Array.from(document.querySelectorAll(".modal, .event-modal, #dynasty-game-over, #title-screen"));
}

function isAccessibilityDialogVisible(dialog) {
    return dialog.isConnected && getComputedStyle(dialog).display !== "none" && !dialog.hidden;
}

function getTopAccessibilityDialog() {
    return getAccessibilityDialogs()
        .filter(isAccessibilityDialogVisible)
        .sort((a, b) => (Number(getComputedStyle(a).zIndex) || 0) - (Number(getComputedStyle(b).zIndex) || 0))
        .pop() || null;
}

function getDialogFocusableElements(dialog) {
    return Array.from(dialog.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden");
}

function labelAccessibilityDialog(dialog) {
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("tabindex", "-1");
    dialog.setAttribute("aria-hidden", "false");
    const title = dialog.querySelector(".event-title, h1, h2, h3, [role='heading']");
    if (title) {
        if (!title.id) title.id = `a11y-title-${dialog.id || "dialog"}`;
        dialog.setAttribute("aria-labelledby", title.id);
    } else if (!dialog.hasAttribute("aria-label")) {
        dialog.setAttribute("aria-label", translateText("Dialog"));
    }
    const description = dialog.querySelector(".event-desc, [data-dialog-description]");
    if (description) {
        if (!description.id) description.id = `a11y-description-${dialog.id || "dialog"}`;
        dialog.setAttribute("aria-describedby", description.id);
    }
}

function focusAccessibilityDialog(dialog) {
    const focusable = getDialogFocusableElements(dialog);
    const target = focusable[0] || dialog;
    target.focus({ preventScroll: true });
}

function syncAccessibilityDialogs() {
    const dialogs = getAccessibilityDialogs();
    dialogs.forEach(labelAccessibilityDialog);
    const topDialog = getTopAccessibilityDialog();
    dialogs.forEach(dialog => {
        dialog.setAttribute("aria-hidden", dialog === topDialog ? "false" : "true");
        dialog.setAttribute("aria-modal", dialog === topDialog ? "true" : "false");
    });

    if (accessibilityActiveModal === topDialog) return;
    const closedDialog = accessibilityActiveModal;
    accessibilityActiveModal = topDialog;

    if (topDialog) {
        accessibilityModalReturnTargets.set(topDialog, document.activeElement);
        const returnTarget = closedDialog && accessibilityModalReturnTargets.get(closedDialog);
        if (returnTarget?.isConnected && topDialog.contains(returnTarget)) {
            returnTarget.focus({ preventScroll: true });
        } else {
            focusAccessibilityDialog(topDialog);
        }
        return;
    }

    if (closedDialog) {
        const returnTarget = accessibilityModalReturnTargets.get(closedDialog);
        if (returnTarget?.isConnected && typeof returnTarget.focus === "function") {
            returnTarget.focus({ preventScroll: true });
        }
    }
}

function trapAccessibilityDialogFocus(event) {
    const dialog = getTopAccessibilityDialog();
    if (!dialog) return;

    if (event.key === "Escape") {
        const closeControl = dialog.querySelector("[data-dialog-close]");
        if (closeControl) {
            event.preventDefault();
            closeControl.click();
        }
        return;
    }
    if (event.key !== "Tab") return;

    const focusable = getDialogFocusableElements(dialog);
    if (!focusable.length) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
        return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
    }
}

function getTabViewName(button) {
    const match = button.getAttribute("onclick")?.match(/switchMainView\(['"]([^'"]+)['"]\)/);
    return match?.[1] || null;
}

function getSidebarTabName(button) {
    const match = button.getAttribute("onclick")?.match(/switchTab\(['"]([^'"]+)['"]\)/);
    return match?.[1] || null;
}

function initializeAccessibleTablist(tablist, getName, idPrefix, getPanelId) {
    if (!tablist) return;
    tablist.setAttribute("role", "tablist");
    const tabs = Array.from(tablist.querySelectorAll(".nav-btn, .tab-btn"));
    const activeTab = tabs.find(tab => tab.classList.contains("active")) || tabs[0];
    tabs.forEach(tab => {
        const name = getName(tab);
        if (!name) return;
        tab.id ||= `${idPrefix}-tab-${name}`;
        tab.setAttribute("role", "tab");
        tab.dataset.tabName = name;
        tab.setAttribute("aria-controls", getPanelId(name));
        tab.setAttribute("aria-selected", tab.classList.contains("active") ? "true" : "false");
        tab.tabIndex = tab === activeTab ? 0 : -1;
        const panel = document.getElementById(getPanelId(name));
        if (panel) {
            panel.setAttribute("role", "tabpanel");
            panel.setAttribute("aria-labelledby", tab.id);
            panel.tabIndex = 0;
            panel.setAttribute("aria-hidden", getComputedStyle(panel).display === "none" ? "true" : "false");
        }
    });

    tablist.addEventListener("keydown", event => {
        const current = event.target.closest('[role="tab"]');
        if (!current || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        const enabledTabs = tabs.filter(tab => !tab.disabled);
        const currentIndex = enabledTabs.indexOf(current);
        if (currentIndex < 0) return;

        let nextIndex = currentIndex;
        if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = enabledTabs.length - 1;
        else {
            const direction = getComputedStyle(tablist).direction === "rtl" ? -1 : 1;
            const step = event.key === "ArrowRight" ? direction : -direction;
            nextIndex = (currentIndex + step + enabledTabs.length) % enabledTabs.length;
        }

        event.preventDefault();
        const nextTab = enabledTabs[nextIndex];
        nextTab.focus();
        nextTab.click();
    });
}

function initializeAccessibleNavigation() {
    initializeAccessibleTablist(
        document.querySelector(".nav-bar"),
        getTabViewName,
        "view",
        name => `view-${name}`
    );
    const sidebarTablist = document.querySelector(".sidebar-tabs");
    initializeAccessibleTablist(
        sidebarTablist,
        getSidebarTabName,
        "sidebar",
        () => "court-list"
    );
    const characterPanel = document.getElementById("court-list");
    if (characterPanel) {
        characterPanel.setAttribute("role", "tabpanel");
        characterPanel.tabIndex = 0;
        const selectedTab = sidebarTablist?.querySelector('[role="tab"][aria-selected="true"]');
        if (selectedTab) {
            characterPanel.setAttribute("aria-labelledby", selectedTab.id);
            characterPanel.setAttribute("aria-hidden", "false");
        }
    }

    document.querySelectorAll(".view-panel").forEach(panel => {
        panel.setAttribute("role", "tabpanel");
        panel.tabIndex = 0;
        panel.setAttribute("aria-hidden", getComputedStyle(panel).display === "none" ? "true" : "false");
    });

    const districtMap = document.querySelector(".map-svg-wrap svg");
    if (districtMap) {
        districtMap.setAttribute("role", "group");
        districtMap.setAttribute("aria-label", translateText("Interactive historic Palestine map with eight gameplay districts"));
    }

    document.querySelectorAll(".province-path").forEach(path => {
        const districtId = Number(path.id.replace("prov-", ""));
        const district = game.provinces?.find(item => Number(item.id) === districtId);
        path.setAttribute("role", "button");
        path.setAttribute("tabindex", path.classList.contains("selected") ? "0" : "-1");
        path.setAttribute("aria-pressed", path.classList.contains("selected") ? "true" : "false");
        if (district) {
            path.setAttribute("aria-label", translateText(ACCESSIBILITY_DISTRICT_NAMES[districtId] || `${district.name} district`));
        }
        path.setAttribute("aria-keyshortcuts", "Enter Space");
        if (path.dataset.keyboardReady) return;
        path.dataset.keyboardReady = "true";
        path.addEventListener("keydown", event => {
            const paths = Array.from(document.querySelectorAll(".province-path"));
            const currentIndex = paths.indexOf(path);
            const isRtl = getComputedStyle(document.documentElement).direction === "rtl";
            let nextIndex = currentIndex;
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectProvince(districtId);
            } else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
                event.preventDefault();
                if (event.key === "Home") nextIndex = 0;
                else if (event.key === "End") nextIndex = paths.length - 1;
                else {
                    const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
                    const horizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
                    const step = horizontal && isRtl ? (forward ? -1 : 1) : (forward ? 1 : -1);
                    nextIndex = (currentIndex + step + paths.length) % paths.length;
                }
                const nextPath = paths[nextIndex];
                nextPath.focus();
                selectProvince(Number(nextPath.id.replace("prov-", "")));
            }
        });
    });
}

function initializeAccessibility() {
    loadAccessibilitySettings();
    initializeAccessibleNavigation();
    syncAccessibilityDialogs();
    document.addEventListener("keydown", trapAccessibilityDialogFocus, true);
    if (typeof MutationObserver === "function") {
        accessibilityModalObserver = new MutationObserver(syncAccessibilityDialogs);
        getAccessibilityDialogs().forEach(dialog => {
            accessibilityModalObserver.observe(dialog, { attributes: true, attributeFilter: ["style", "class", "hidden"] });
        });
    }
    document.addEventListener("localechange", () => {
        document.documentElement.dir = getLocale() === "en" ? "ltr" : "rtl";
        document.querySelectorAll(".province-path").forEach(path => {
            const districtId = Number(path.id.replace("prov-", ""));
            path.setAttribute("aria-label", translateText(ACCESSIBILITY_DISTRICT_NAMES[districtId] || path.getAttribute("aria-label")));
        });
        const districtMap = document.querySelector(".map-svg-wrap svg");
        if (districtMap) districtMap.setAttribute("aria-label", translateText("Interactive historic Palestine map with eight gameplay districts"));
    });
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeAccessibility, { once: true });
} else {
    initializeAccessibility();
}
