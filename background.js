chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "getGrokCookie",
    title: "⚡ DẠ HÀNH | TRÍCH XUẤT TOKEN",
    contexts: ["all"]
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "getGrokCookie") {
    extractCookies();
  }
});

chrome.action.onClicked.addListener((tab) => {
    extractCookies();
});

const POPUP_WIDTH = 260;
const POPUP_HEIGHT = 250;

async function extractCookies() {
    try {
        let all = [];

        // 1. Standard scan
        const standard = await chrome.cookies.getAll({});
        all = all.concat(standard);

        // 2. Partitioned scan (For CHIPS cookies like cf_clearance)
        try {
            const partitioned = await chrome.cookies.getAll({ partitionKey: {} });
            all = all.concat(partitioned);
        } catch (e) {}

        // 3. Domain-specific sweep
        const domains = [".grok.com", "grok.com", ".x.ai", "x.ai"];
        for (const d of domains) {
            const dCookies = await chrome.cookies.getAll({ domain: d });
            all = all.concat(dCookies);
        }

        let ssoValue = "";
        let cfValue = "";

        // Deduplicate and filter
        for (const c of all) {
            if (c.name === "sso" && c.value.length > ssoValue.length) {
                ssoValue = c.value;
            }
            if (c.name === "cf_clearance" && c.value.length > cfValue.length) {
                cfValue = c.value;
            }
        }

        await chrome.storage.local.set({ 
            "last_sso": ssoValue,
            "last_cf": cfValue,
            "timestamp": new Date().toLocaleString()
        });

        // Open centered popup window
        chrome.windows.getCurrent((currentWin) => {
            const left = Math.round(currentWin.left + (currentWin.width - POPUP_WIDTH) / 2);
            const top = Math.round(currentWin.top + (currentWin.height - POPUP_HEIGHT) / 2);

            chrome.windows.create({
                url: "popup.html",
                type: "popup",
                width: POPUP_WIDTH,
                height: POPUP_HEIGHT,
                left: left,
                top: top,
                focused: true
            });
        });

    } catch (err) {
        console.error("CRITICAL_ERR:", err);
    }
}

// Logic Bridge Scraper
async function bypassCloudflare() {
    try {
        const response = await fetch("http://localhost:3001/bypass");
        const data = await response.json();
        if (data.cf_clearance) {
            await chrome.cookies.set({
                url: "https://grok.com/",
                name: "cf_clearance",
                value: data.cf_clearance,
                domain: ".grok.com",
                path: "/",
                secure: true,
                httpOnly: true,
                sameSite: "no_restriction"
            });
            return { success: true, cf: data.cf_clearance };
        }
        return { success: false, error: "NO_TOKEN_FROM_BRIDGE" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "bypassCF") {
        bypassCloudflare().then(sendResponse);
        return true;
    }
});
