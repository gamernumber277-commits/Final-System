const STORAGE_KEY = "lostCampusCreatedGames";

const statusText = document.getElementById("statusText");
const createBtn = document.getElementById("createBtn");
const previewBtn = document.getElementById("previewBtn");
const leaderboardBtn = document.getElementById("leaderboardBtn");
const announceBtn = document.getElementById("announceBtn");
const insightsBtn = document.getElementById("insightsBtn");
const createBtnAlt = document.getElementById("createBtnAlt");
const insightsBtnAlt = document.getElementById("insightsBtnAlt");
const exitBtn = document.getElementById("exitBtn");
const insightsPanel = document.getElementById("insightsPanel");
const insightGames = document.getElementById("insightGames");
const insightLast = document.getElementById("insightLast");

function showAdminCardDialog(config) {
    const {
        title = "Admin",
        message = "",
        inputType = null,
        inputValue = "",
        options = [],
        okLabel = "OK",
        cancelLabel = "Cancel"
    } = config || {};

    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.style.position = "fixed";
        overlay.style.inset = "0";
        overlay.style.display = "flex";
        overlay.style.alignItems = "center";
        overlay.style.justifyContent = "center";
        overlay.style.zIndex = "2400";
        overlay.style.background = "rgba(8, 17, 32, 0.66)";
        overlay.style.backdropFilter = "blur(2px)";
        overlay.style.padding = "16px";

        const card = document.createElement("div");
        card.style.width = "min(460px, 95vw)";
        card.style.background = "linear-gradient(180deg, rgba(248,250,255,0.98), rgba(234,241,252,0.98))";
        card.style.border = "1px solid rgba(85, 126, 183, 0.6)";
        card.style.borderRadius = "12px";
        card.style.boxShadow = "0 20px 36px rgba(0, 0, 0, 0.28)";
        card.style.padding = "14px";
        card.style.color = "#1c3554";

        const titleEl = document.createElement("div");
        titleEl.textContent = title;
        titleEl.style.fontSize = "16px";
        titleEl.style.fontWeight = "700";
        titleEl.style.marginBottom = "8px";
        titleEl.style.color = "#244f84";

        const bodyEl = document.createElement("div");
        bodyEl.textContent = String(message || "");
        bodyEl.style.fontSize = "14px";
        bodyEl.style.lineHeight = "1.45";
        bodyEl.style.whiteSpace = "pre-wrap";
        bodyEl.style.marginBottom = "10px";

        let inputEl = null;
        if (inputType === "text") {
            inputEl = document.createElement("input");
            inputEl.type = "text";
            inputEl.value = String(inputValue || "");
            inputEl.style.width = "100%";
            inputEl.style.height = "38px";
            inputEl.style.border = "1px solid rgba(85, 126, 183, 0.6)";
            inputEl.style.borderRadius = "8px";
            inputEl.style.padding = "0 10px";
        } else if (inputType === "select") {
            inputEl = document.createElement("select");
            inputEl.style.width = "100%";
            inputEl.style.height = "38px";
            inputEl.style.border = "1px solid rgba(85, 126, 183, 0.6)";
            inputEl.style.borderRadius = "8px";
            inputEl.style.padding = "0 10px";
            options.forEach((opt) => {
                const optionEl = document.createElement("option");
                optionEl.value = opt.value;
                optionEl.textContent = opt.label;
                inputEl.appendChild(optionEl);
            });
            if (inputValue) inputEl.value = String(inputValue);
        }

        const actions = document.createElement("div");
        actions.style.marginTop = "12px";
        actions.style.display = "flex";
        actions.style.justifyContent = "flex-end";
        actions.style.gap = "8px";

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.textContent = cancelLabel;
        cancelBtn.style.border = "1px solid rgba(85, 126, 183, 0.5)";
        cancelBtn.style.background = "rgba(52, 84, 128, 0.12)";
        cancelBtn.style.color = "#1c3554";
        cancelBtn.style.borderRadius = "8px";
        cancelBtn.style.padding = "7px 12px";
        cancelBtn.style.cursor = "pointer";

        const okBtn = document.createElement("button");
        okBtn.type = "button";
        okBtn.textContent = okLabel;
        okBtn.style.border = "1px solid rgba(74, 130, 207, 0.65)";
        okBtn.style.background = "rgba(67, 138, 236, 0.22)";
        okBtn.style.color = "#1c3554";
        okBtn.style.borderRadius = "8px";
        okBtn.style.padding = "7px 14px";
        okBtn.style.cursor = "pointer";

        const close = (value, cancelled) => {
            cancelBtn.removeEventListener("click", onCancel);
            okBtn.removeEventListener("click", onOk);
            overlay.removeEventListener("click", onOverlay);
            document.removeEventListener("keydown", onEsc);
            overlay.remove();
            resolve({ value, cancelled: !!cancelled });
        };
        const onCancel = () => close(null, true);
        const onOk = () => {
            const value = inputEl ? inputEl.value : true;
            close(value, false);
        };
        const onOverlay = (event) => {
            if (event.target === overlay) close(null, true);
        };
        const onEsc = (event) => {
            if (event.key === "Escape") close(null, true);
        };

        cancelBtn.addEventListener("click", onCancel);
        okBtn.addEventListener("click", onOk);
        overlay.addEventListener("click", onOverlay);
        document.addEventListener("keydown", onEsc);

        actions.appendChild(cancelBtn);
        actions.appendChild(okBtn);
        card.appendChild(titleEl);
        card.appendChild(bodyEl);
        if (inputEl) card.appendChild(inputEl);
        card.appendChild(actions);
        overlay.appendChild(card);
        document.body.appendChild(overlay);
        (inputEl || cancelBtn).focus();
    });
}

function sanitizeClassName(name) {
    return (name || "").replace(/\s+/g, "").replace(/[^a-zA-Z0-9_]/g, "");
}

function loadCreatedGames() {
    try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function saveCreatedGames(games) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
}

async function sendAnnouncementToAll() {
    const categoryResult = await showAdminCardDialog({
        title: "Send Announcement",
        message: "Category: report / important / others",
        inputType: "select",
        inputValue: "others",
        options: [
            { value: "report", label: "report" },
            { value: "important", label: "important" },
            { value: "others", label: "others" }
        ],
        okLabel: "Next"
    });
    if (categoryResult.cancelled) {
        statusText.textContent = "Announcement cancelled.";
        return;
    }
    const categoryInput = String(categoryResult.value || "others").trim().toLowerCase();
    const allowedCategories = ["report", "important", "others"];
    const category = allowedCategories.includes(categoryInput) ? categoryInput : "others";

    const titleResult = await showAdminCardDialog({
        title: "Send Announcement",
        message: "Announcement title:",
        inputType: "text",
        okLabel: "Next"
    });
    if (titleResult.cancelled) {
        statusText.textContent = "Announcement cancelled.";
        return;
    }
    const title = String(titleResult.value || "").trim();
    if (!title) {
        statusText.textContent = "Announcement cancelled.";
        return;
    }

    const bodyResult = await showAdminCardDialog({
        title: "Send Announcement",
        message: "Announcement message:",
        inputType: "text",
        okLabel: "Send"
    });
    if (bodyResult.cancelled) {
        statusText.textContent = "Announcement cancelled.";
        return;
    }
    const body = String(bodyResult.value || "").trim();
    if (!body) {
        statusText.textContent = "Announcement cancelled.";
        return;
    }

    try {
        const response = await fetch("../Login/announcements_api.php?action=send_all", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ category, title, body })
        });
        const data = await response.json();
        if (!response.ok || !data.ok) {
            statusText.textContent = data.message || "Failed to send announcement.";
            return;
        }
        statusText.textContent = `Announcement sent (${category}).`;
    } catch (error) {
        statusText.textContent = "Announcement send failed.";
    }
}

function buildJavaTemplate(className) {
    const pkg = `GAMES.${className}`;
    return [
        `package ${pkg};`,
        "",
        "import javax.swing.*;",
        "import java.awt.*;",
        "",
        `public class ${className} extends JFrame {`,
        "",
        `    public ${className}() {`,
        `        setTitle("Project: ${className}");`,
        "        setSize(800, 600);",
        "        setDefaultCloseOperation(DISPOSE_ON_CLOSE);",
        "        setLocationRelativeTo(null);",
        "        JPanel canvas = new JPanel() {",
        "            @Override",
        "            protected void paintComponent(Graphics g) {",
        "                super.paintComponent(g);",
        "                this.setBackground(Color.BLACK);",
        "                g.setColor(Color.WHITE);",
        "                g.setFont(new Font(\"Arial\", Font.BOLD, 20));",
        `                g.drawString("GAME LOADED: ${className}", 50, 100);`,
        "            }",
        "        };",
        "        add(canvas);",
        "    }",
        "",
        "    public static void main(String[] args) {",
        `        EventQueue.invokeLater(() -> new ${className}().setVisible(true));`,
        "    }",
        "}"
    ].join("\n");
}

function downloadJavaFile(className, content) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${className}.java`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}

function updateInsights() {
    const games = loadCreatedGames();
    insightGames.textContent = `Created game templates: ${games.length}`;
    insightLast.textContent = games.length
        ? `Last created: ${games[games.length - 1].name}`
        : "Last created: none";
}

createBtn.addEventListener("click", async () => {
    const inputResult = await showAdminCardDialog({
        title: "Create Java Template",
        message: "Enter Game Class Name:",
        inputType: "text",
        okLabel: "Create"
    });
    if (inputResult.cancelled) {
        statusText.textContent = "Creation cancelled.";
        return;
    }
    const className = sanitizeClassName(inputResult.value);

    if (!className) {
        statusText.textContent = "Creation cancelled.";
        return;
    }

    const content = buildJavaTemplate(className);
    downloadJavaFile(className, content);

    const games = loadCreatedGames();
    games.push({ name: className, createdAt: new Date().toISOString() });
    saveCreatedGames(games);
    updateInsights();

    statusText.textContent = `Created template: ${className}.java`;
});

previewBtn.addEventListener("click", async () => {
    const selectedResult = await showAdminCardDialog({
        title: "Preview Target",
        message: "Select preview destination:",
        inputType: "select",
        inputValue: "maze",
        options: [
            { value: "maze", label: "maze -> open Maze game" },
            { value: "platform", label: "platform -> open Platform game" },
            { value: "leaderboard", label: "leaderboard -> open Leaderboard" },
            { value: "admin", label: "admin -> stay in Admin" }
        ],
        okLabel: "Open"
    });
    if (selectedResult.cancelled) {
        statusText.textContent = "Preview selection cancelled.";
        return;
    }
    const selected = selectedResult.value;

    switch ((selected || "").trim().toLowerCase()) {
        case "maze":
            window.open("../Maze/index.html?from=admin", "_blank", "noopener");
            return;
        case "platform":
            window.open("../Platform/index.html?from=admin", "_blank", "noopener");
            return;
        case "leaderboard":
            window.open("../Leaderboard/leaderboard.html?from=admin", "_blank", "noopener");
            return;
        case "admin":
            statusText.textContent = "Preview stayed in Admin.";
            return;
        default:
            statusText.textContent = "Invalid preview selection.";
    }
});

leaderboardBtn.addEventListener("click", () => {
    window.open("../Leaderboard/leaderboard.html?from=admin", "_blank", "noopener");
});

if (announceBtn) {
    announceBtn.addEventListener("click", () => {
        sendAnnouncementToAll();
    });
}

insightsBtn.addEventListener("click", () => {
    insightsPanel.classList.toggle("hidden");
    updateInsights();
});

if (createBtnAlt) {
    createBtnAlt.addEventListener("click", () => createBtn.click());
}

if (insightsBtnAlt) {
    insightsBtnAlt.addEventListener("click", () => insightsBtn.click());
}

if (exitBtn) {
    exitBtn.addEventListener("click", () => {
        window.close();
        setTimeout(() => {
            if (!window.closed) {
                window.location.href = "../Login/logout.php";
            }
        }, 120);
    });
}

updateInsights();
