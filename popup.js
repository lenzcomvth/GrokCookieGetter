document.addEventListener('DOMContentLoaded', () => {
    const combinedData = document.getElementById('combinedData');
    const timeText = document.getElementById('time');
    const copyAllBtn = document.getElementById('copyAll');
    const autoBypassBtn = document.getElementById('autoBypass');
    const blurHint = document.querySelector('.blur-hint');
    const contentBox = document.querySelector('.content-box');

    // Hover logic to hide hint
    contentBox.addEventListener('mouseenter', () => {
        if(blurHint) blurHint.style.opacity = '0';
    });
    contentBox.addEventListener('mouseleave', () => {
        if(blurHint) blurHint.style.opacity = '1';
    });

    const updateUI = () => {
        chrome.storage.local.get(['last_sso', 'last_cf', 'timestamp'], (data) => {
            const sso = data.last_sso && !data.last_sso.startsWith('KHÔNG') ? data.last_sso : null;
            const cf = data.last_cf && !data.last_cf.startsWith('KHÔNG') ? data.last_cf : null;

            let displayText = "";
            if (sso) displayText += sso + "\n";
            if (cf) displayText += cf;

            if (!displayText) {
                combinedData.value = "No Token Detected.\nPlease log in to grok.com";
                combinedData.style.textAlign = "center";
                combinedData.style.paddingTop = "40px";
            } else {
                combinedData.value = displayText;
            }

            if (timeText) timeText.textContent = "Synced: " + (data.timestamp || "Never");
        });
    };

    updateUI();

    const showToast = (btn, originalText) => {
        btn.textContent = 'COPIED TO CLIPBOARD!';
        btn.classList.add('toast-active');
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.classList.remove('toast-active');
        }, 1500);
    };

    if (copyAllBtn) {
        copyAllBtn.onclick = () => {
            if (!combinedData.value || combinedData.value.includes("No Token")) return;
            
            navigator.clipboard.writeText(combinedData.value).then(() => {
                showToast(copyAllBtn, '<span>⚡ COPY TOKEN DATA</span>');
                // Auto close after copy
                setTimeout(() => {
                    window.close();
                }, 800);
            });
        };
    }

    if (autoBypassBtn) {
        autoBypassBtn.onclick = () => {
            autoBypassBtn.textContent = "Processing...";
            autoBypassBtn.disabled = true;
            
            chrome.runtime.sendMessage({ action: "bypassCF" }, (response) => {
                if (response && response.success) {
                    autoBypassBtn.textContent = "Done";
                    updateUI();
                } else {
                    autoBypassBtn.textContent = "Failed";
                }
                setTimeout(() => {
                    autoBypassBtn.textContent = "🛡️ Auto Bypass Cloudflare";
                    autoBypassBtn.disabled = false;
                }, 2000);
            });
        };
    }
});
