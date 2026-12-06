document.addEventListener("DOMContentLoaded", function () {

    // =====================================================
    // GET ALL ELEMENTS
    // =====================================================

    const navItems = document.querySelectorAll(".nav-item");

    const pages = {
        analyze: document.getElementById("analyzePage"),
        dashboard: document.getElementById("dashboardPage"),
        history: document.getElementById("historyPage"),
        saved: document.getElementById("savedPage"),
        tips: document.getElementById("tipsPage"),
        profile: document.getElementById("profilePage"),
        settings: document.getElementById("settingsPage")
    };


    // =====================================================
    // PAGE NAVIGATION
    // =====================================================

    function showPage(pageName) {

        // Hide all pages
        Object.values(pages).forEach(function (page) {

            if (page) {
                page.classList.remove("active-page");
            }

        });


        // Show selected page
        if (pages[pageName]) {

            pages[pageName].classList.add("active-page");

        }


        // Remove active from all sidebar items
        navItems.forEach(function (item) {

            item.classList.remove("active");

        });


        // Add active to clicked sidebar item
        const activeNav = document.querySelector(
            '.nav-item[data-page="' + pageName + '"]'
        );

        if (activeNav) {

            activeNav.classList.add("active");

        }


        // Change URL
        window.location.hash = pageName;
        if (pageName === "saved") {
    loadSavedReports();
}

if (pageName === "history") {
    loadHistory();
}


        // Scroll page to top
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }


    // =====================================================
    // SIDEBAR CLICK
    // =====================================================

    navItems.forEach(function (item) {

        item.addEventListener("click", function (event) {

            event.preventDefault();

            const pageName = item.getAttribute("data-page");

            if (pages[pageName]) {

                showPage(pageName);

            }

        });

    });


    // =====================================================
    // OPEN PAGE FROM URL
    // =====================================================

    function loadPageFromHash() {

        const hash = window.location.hash.replace("#", "");

        if (hash && pages[hash]) {

            showPage(hash);

        } else {

            showPage("analyze");

        }

    }


    loadPageFromHash();


    // =====================================================
    // BROWSER BACK / FORWARD
    // =====================================================

    window.addEventListener("hashchange", function () {

        const hash = window.location.hash.replace("#", "");

        if (hash && pages[hash]) {

            showPage(hash);

        }

    });


    // =====================================================
    // FILE UPLOAD
    // =====================================================

    const browseBtn = document.getElementById("browseBtn");
    const resumeFile = document.getElementById("resumeFile");
    const selectedFile = document.getElementById("selectedFile");
    const fileName = document.getElementById("fileName");
    const deleteFile = document.getElementById("deleteFile");
    const dropZone = document.getElementById("dropZone");


    // Browse File button
    if (browseBtn && resumeFile) {

        browseBtn.addEventListener("click", function () {

            resumeFile.click();

        });

    }


    // =====================================================
    // FILE SELECTED
    // =====================================================

    if (resumeFile) {

        resumeFile.addEventListener("change", function () {

            handleSelectedFile();

        });

    }


    function handleSelectedFile() {

        if (!resumeFile || resumeFile.files.length === 0) {

            return;

        }


        const file = resumeFile.files[0];


        // Check file size
        const maxSize = 5 * 1024 * 1024;

        if (file.size > maxSize) {

            alert("File size must be less than 5MB.");

            resumeFile.value = "";

            return;

        }


        // Check file type
        const fileNameLower = file.name.toLowerCase();

        const isPDF = fileNameLower.endsWith(".pdf");
        const isDOCX = fileNameLower.endsWith(".docx");


        if (!isPDF && !isDOCX) {

            alert("Please upload only PDF or DOCX files.");

            resumeFile.value = "";

            return;

        }


        // Show selected file
        if (fileName) {

            fileName.textContent = file.name;

        }


        if (selectedFile) {

            selectedFile.style.display = "flex";

        }

    }


    // =====================================================
    // DELETE SELECTED FILE
    // =====================================================

    if (deleteFile) {

        deleteFile.addEventListener("click", function () {

            if (resumeFile) {

                resumeFile.value = "";

            }


            if (fileName) {

                fileName.textContent = "";

            }


            if (selectedFile) {

                selectedFile.style.display = "none";

            }

        });

    }


    // =====================================================
    // DRAG & DROP
    // =====================================================

    if (dropZone) {

        dropZone.addEventListener("dragover", function (event) {

            event.preventDefault();

            dropZone.style.borderColor = "#a57cff";
            dropZone.style.background = "rgba(106,44,255,0.1)";

        });


        dropZone.addEventListener("dragleave", function () {

            dropZone.style.borderColor = "#693cff";
            dropZone.style.background = "";

        });


        dropZone.addEventListener("drop", function (event) {

            event.preventDefault();

            dropZone.style.borderColor = "#693cff";
            dropZone.style.background = "";


            const files = event.dataTransfer.files;


            if (files.length > 0) {

                const file = files[0];


                try {

                    const dataTransfer = new DataTransfer();

                    dataTransfer.items.add(file);

                    resumeFile.files = dataTransfer.files;

                    handleSelectedFile();

                } catch (error) {

                    console.log("Drag and drop error:", error);

                }

            }

        });

    }


    // =====================================================
// ANALYZE RESUME BUTTON - FLASK CONNECTION
// =====================================================




    // =====================================================
    // DYNAMIC DASHBOARD - BROWSER STORAGE FOR NOW
    // Later this can be connected to Flask + MySQL
    // =====================================================

    const DASHBOARD_KEY = "aiResumeAnalyzerAnalyses";

    function getDashboardRecords() {
        try {
            const records = JSON.parse(
                localStorage.getItem(DASHBOARD_KEY) || "[]"
            );

            return Array.isArray(records) ? records : [];
        } catch (error) {
            console.error("Dashboard read error:", error);
            return [];
        }
    }

    function saveDashboardAnalysis(data, file, role) {
        const skills = Array.isArray(data.skills)
            ? data.skills
            : [];

        const missing = Array.isArray(data.missing)
            ? data.missing
            : [];

        const score = Number(data.score);
        const matched = Number(
            data.skillCount ?? data.matched ?? skills.length
        ) || 0;

        const suppliedTotal = Number(
            data.totalSkills ?? data.total
        );

        const total = Number.isFinite(suppliedTotal) &&
                      suppliedTotal >= matched
            ? suppliedTotal
            : matched + missing.length;

        const record = {
            fileName: data.fileName || file.name,
            score: Number.isFinite(score) ? score : 0,
            scoreMessage: data.scoreMessage || "",
            skills: skills,
            missing: missing,
            matched: matched,
            total: total,
            suggestions: Array.isArray(data.suggestions)
                ? data.suggestions
                : [],
            role: role || "",
            timestamp: new Date().toISOString()
        };

        const records = getDashboardRecords();
        records.unshift(record);

        try {
            localStorage.setItem(
                DASHBOARD_KEY,
                JSON.stringify(records)
            );
        } catch (error) {
            console.error("Dashboard save error:", error);
        }

        renderDashboard();
        return record;
    }

    function renderDashboard() {
        const records = getDashboardRecords();
        const scores = records
            .map(record => Number(record.score))
            .filter(score => Number.isFinite(score));

        const average = scores.length
            ? Math.round(
                scores.reduce((sum, score) => sum + score, 0)
                / scores.length
            )
            : 0;

        const best = scores.length ? Math.max(...scores) : 0;

        function setText(selector, value) {
            const element = document.querySelector(selector);
            if (element) element.textContent = value;
        }

        setText("#totalAnalyses", records.length);
        setText("#averageScore", average + "%");
        setText("#bestScore", best + "%");
        setText("#jobsAnalyzed", records.length);

        const latest = records[0];

        if (latest) {
            setText(
                "#latestDashboard .resume-file-info strong",
                latest.fileName
            );

            setText(
                "#latestDashboard .resume-file-info small",
                "Analyzed " +
                new Date(latest.timestamp).toLocaleString()
            );

            setText(
                "#latestDashboard .latest-score strong",
                latest.score + "%"
            );

            setText(
                "#latestDashboard .analysis-details-grid " +
                ".detail-box:not(.warning-detail) strong",
                `${latest.matched} / ${latest.total}`
            );

            setText(
                "#latestDashboard .analysis-details-grid " +
                ".warning-detail strong",
                latest.missing.length
            );

            setText(
                ".ats-score-panel .ats-circle strong",
                latest.score + "%"
            );

            setText(
                ".ats-score-panel .ats-circle span",
                latest.score >= 80 ? "Good Match" :
                latest.score >= 60 ? "Moderate Match" :
                "Needs Improvement"
            );

            setText(
                ".ats-score-panel .ats-message",
                latest.scoreMessage ||
                "Your latest resume ATS score is " +
                latest.score + "%."
            );

            setText(
                "#skillsRoleLabel",
                "Target Role: " + (latest.role || "Not specified")
            );

            const skillsList = document.getElementById("roleSkillsList");

            if (skillsList) {
                skillsList.replaceChildren();

                if (latest.skills.length) {
                    latest.skills.forEach(skill => {
                        const item = document.createElement("span");
                        item.className = "skill-chip matched";
                        item.textContent = skill;
                        skillsList.appendChild(item);
                    });
                } else {
                    skillsList.textContent =
                        "No matched skills returned by the analysis.";
                }
            }

            const suggestionsPanel =
                document.querySelector(".suggestions-panel");

            if (suggestionsPanel) {
                suggestionsPanel
                    .querySelectorAll(".suggestion-item")
                    .forEach(item => item.remove());

                const suggestions = latest.suggestions.length
                    ? latest.suggestions
                    : ["No suggestions were returned by the analysis."];

                suggestions.forEach(suggestion => {
                    const item = document.createElement("div");
                    item.className = "suggestion-item";

                    const icon = document.createElement("i");
                    icon.className = "bx bx-bulb";

                    const text = document.createElement("span");
                    text.textContent = suggestion;

                    item.append(icon, text);
                    suggestionsPanel.appendChild(item);
                });
            }
        } else {
            setText("#latestDashboard .resume-file-info strong",
                "No resume analyzed yet");
            setText("#latestDashboard .resume-file-info small",
                "Your latest analysis will appear here");
            setText("#latestDashboard .latest-score strong", "—");
            setText(".ats-score-panel .ats-circle strong", "—");
            setText(".ats-score-panel .ats-circle span", "No analysis yet");
            setText(".ats-score-panel .ats-message",
                "Analyze a resume to see its real ATS score.");
            setText("#skillsRoleLabel", "Target Role: —");
        }

        const activityList = document.querySelector(
            ".recent-activity-panel .activity-list"
        );

        if (activityList) {
            activityList.replaceChildren();

            if (!records.length) {
                activityList.textContent = "No recent activity yet.";
            } else {
                records.slice(0, 5).forEach(record => {
                    const item = document.createElement("div");
                    item.className = "activity-item";

                    const iconBox = document.createElement("div");
                    iconBox.className = "activity-icon";

                    const icon = document.createElement("i");
                    icon.className = "bx bx-check-circle";
                    iconBox.appendChild(icon);

                    const details = document.createElement("div");
                    const title = document.createElement("strong");
                    title.textContent = "Resume analyzed";

                    const time = document.createElement("small");
                    time.textContent =
                        `${record.fileName} • ` +
                        new Date(record.timestamp).toLocaleString();

                    details.append(title, time);
                    item.append(iconBox, details);
                    activityList.appendChild(item);
                });
            }
        }
    }

    // Show actual saved analyses when Dashboard opens
    renderDashboard();

const analyzeBtn = document.getElementById("analyzeBtn");

if (analyzeBtn) {

    analyzeBtn.addEventListener("click", async function () {

        if (!resumeFile || resumeFile.files.length === 0) {

            showSimpleModal(
                "Resume Required",
                "Please upload your PDF or DOCX resume first.",
                "Okay"
            );

            return;
        }

        const file = resumeFile.files[0];

        const jobRoleElement =
            document.getElementById("job-role");

        const selectedJobRole =
            jobRoleElement ? jobRoleElement.value : "";

        if (!selectedJobRole) {

            showSimpleModal(
                "Job Role Required",
                "Please select a job role before analyzing your resume.",
                "Okay"
            );

            return;
        }

        // Disable button while analyzing
        analyzeBtn.disabled = true;
        analyzeBtn.textContent = "Analyzing...";

        try {

            const formData = new FormData();

            formData.append("resume", file);
            formData.append("job_role", selectedJobRole);

            const response = await fetch(
                "http://127.0.0.1:5000/api/analyze",
                {
                    method: "POST",
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Resume analysis failed."
                );
            }

            
            // Save successful analysis and update Dashboard
            data.fileName = data.fileName || file.name;

            const dashboardRecord = saveDashboardAnalysis(
                data,
                file,
                selectedJobRole
            );

            // Display the actual analysis result
            showResultModal(dashboardRecord);


        } catch (error) {

            console.error(
                "Resume analysis error:",
                error
            );

            showSimpleModal(
                "Analysis Error",
                error.message ||
                "Unable to connect to Flask server.",
                "Okay"
            );

        } finally {

            analyzeBtn.disabled = false;
            analyzeBtn.textContent = "Analyze Resume";
        }

    });

}


    // =====================================================
// RESULT MODAL - REAL FLASK DATA
// =====================================================

const resultModal = document.getElementById("resultModal");
const closeResult = document.getElementById("closeResult");

let currentReportData = null;
function showResultModal(data) {

    if (!resultModal) return;
    currentReportData = data;

    // -------------------------------------------------
    // SHOW RESULT MODAL PROPERLY
    // -------------------------------------------------

    resultModal.style.display = "flex";
    resultModal.style.visibility = "visible";
    resultModal.style.opacity = "1";
    resultModal.style.pointerEvents = "auto";

    resultModal.classList.add("active");
    resultModal.classList.remove("show");
    resultModal.classList.remove("open");

    resultModal.setAttribute(
        "aria-hidden",
        "false"
    );


    // -------------------------------------------------
    // GET RESULT ELEMENTS
    // -------------------------------------------------

    const resultFileName =
        document.getElementById("resultFileName");

    const scoreValue =
        document.getElementById("scoreValue");

    const scoreMessage =
        document.getElementById("scoreMessage");

    const skillCount =
        document.getElementById("skillCount");

    const keywordCount =
        document.getElementById("keywordCount");

    const missingCount =
        document.getElementById("missingCount");


    // -------------------------------------------------
    // FILE NAME
    // -------------------------------------------------

    if (resultFileName) {

        resultFileName.textContent =
            data.fileName || "Resume Report";

    }


    // -------------------------------------------------
    // ATS SCORE
    // -------------------------------------------------

    if (scoreValue) {

        scoreValue.textContent =
            data.score ?? 0;

    }


    // -------------------------------------------------
    // SCORE MESSAGE
    // -------------------------------------------------

    if (scoreMessage) {

        scoreMessage.textContent =
            data.scoreMessage ||
            "Resume analysis completed.";

    }


    // -------------------------------------------------
    // SKILL COUNT
    // -------------------------------------------------

    if (skillCount) {

        skillCount.textContent =
            data.skillCount ??
            data.matched ??
            0;

    }


    // -------------------------------------------------
    // KEYWORD COUNT
    // -------------------------------------------------

    if (keywordCount) {

        keywordCount.textContent =
            data.keywordCount ??
            data.matched ??
            0;

    }


    // -------------------------------------------------
    // MISSING COUNT
    // -------------------------------------------------

    if (missingCount) {

        missingCount.textContent =
            data.missingCount ??
            (Array.isArray(data.missing)
                ? data.missing.length
                : 0);

    }


    // =================================================
    // MATCHED SKILLS
    // =================================================

    const skillsList =
        document.getElementById("skillsList");

    if (skillsList) {

        const skills =
            Array.isArray(data.skills)
                ? data.skills
                : [];

        if (skills.length > 0) {

            skillsList.innerHTML =
                skills
                    .map(function (skill) {

                        return `
                            <span class="chip">
                                ${skill}
                            </span>
                        `;

                    })
                    .join("");

        } else {

            skillsList.innerHTML =
                `<span class="chip">
                    No matching skills found
                </span>`;

        }

    }


    // =================================================
    // MISSING KEYWORDS
    // =================================================

    const missingList =
        document.getElementById("missingList");

    if (missingList) {

        const missing =
            Array.isArray(data.missing)
                ? data.missing
                : [];

        if (missing.length > 0) {

            missingList.innerHTML =
                missing
                    .map(function (skill) {

                        return `
                            <span class="chip">
                                ${skill}
                            </span>
                        `;

                    })
                    .join("");

        } else {

            missingList.innerHTML =
                `<span class="chip">
                    No major missing keywords
                </span>`;

        }

    }


    // =================================================
    // SMART SUGGESTIONS
    // =================================================

    const suggestionsList =
        document.getElementById("suggestionsList");

    if (suggestionsList) {

        const suggestions =
            Array.isArray(data.suggestions)
                ? data.suggestions
                : [];

        if (suggestions.length > 0) {

            suggestionsList.innerHTML =
                suggestions
                    .map(function (suggestion) {

                        return `
                            <li>
                                ${suggestion}
                            </li>
                        `;

                    })
                    .join("");

        } else {

            suggestionsList.innerHTML =
                `<li>
                    Your resume looks good for the selected job role.
                </li>`;

        }

    }

}


// =====================================================
// CLOSE RESULT MODAL
// =====================================================

function closeResultModal() {

    const modal =
        document.getElementById("resultModal");

    if (!modal) return;


    modal.classList.remove("active");
    modal.classList.remove("show");
    modal.classList.remove("open");


    modal.style.display = "none";
    modal.style.visibility = "hidden";
    modal.style.opacity = "0";
    modal.style.pointerEvents = "none";


    modal.setAttribute(
        "aria-hidden",
        "true"
    );

}


// =====================================================
// NORMAL CLOSE BUTTON
// =====================================================

if (closeResult) {

    closeResult.addEventListener(
        "click",
        function (event) {

            event.preventDefault();
            event.stopPropagation();

            closeResultModal();

        }
    );

}


// =====================================================
// CLOSE MODAL BY CLICKING OUTSIDE
// =====================================================

if (resultModal) {

    resultModal.addEventListener(
        "click",
        function (event) {

            if (event.target === resultModal) {

                closeResultModal();

            }

        }
    );

}


// =====================================================
// ESC KEY
// =====================================================

document.addEventListener(
    "keydown",
    function (event) {

        if (event.key === "Escape") {

            closeResultModal();

        }

    }
);


    // =====================================================
    // CLOSE RESULT MODAL
    // =====================================================

    function closeResultModal() {

        const modal =
            document.getElementById("resultModal");


        if (!modal) return;


        // Remove active class
        modal.classList.remove("active");


        // Hide modal
        modal.style.display = "none";


        // Accessibility
        modal.setAttribute(
            "aria-hidden",
            "true"
        );


        // Remove possible open classes
        modal.classList.remove("show");
        modal.classList.remove("open");


        // Remove inline visibility if any
        modal.style.visibility = "hidden";
        modal.style.opacity = "0";
        modal.style.pointerEvents = "none";


        // Restore after closing
        setTimeout(function () {

            if (!modal.classList.contains("active")) {

                modal.style.display = "none";
                modal.style.visibility = "hidden";
                modal.style.opacity = "0";
                modal.style.pointerEvents = "none";

            }

        }, 10);

    }


    // =====================================================
    // NORMAL CLOSE BUTTON
    // =====================================================

    if (closeResult) {

        closeResult.addEventListener(
            "click",
            function (event) {

                event.preventDefault();
                event.stopPropagation();

                closeResultModal();

            }
        );

    }


    // =====================================================
    // FINAL × BUTTON CLOSE FIX
    // =====================================================

    document.addEventListener(
        "click",
        function (event) {

            // Check if clicked element is close button
            const clickedClose =
                event.target.closest("#closeResult");


            if (!clickedClose) {

                return;

            }


            event.preventDefault();
            event.stopPropagation();


            // Find modal again
            const modal =
                document.getElementById("resultModal");


            if (!modal) {

                return;

            }


            // Force close
            modal.classList.remove("active");
            modal.classList.remove("show");
            modal.classList.remove("open");


            modal.style.display = "none";
            modal.style.visibility = "hidden";
            modal.style.opacity = "0";
            modal.style.pointerEvents = "none";


            modal.setAttribute(
                "aria-hidden",
                "true"
            );

        },
        true
    );


    // =====================================================
    // CLOSE MODAL BY CLICKING OUTSIDE
    // =====================================================

    if (resultModal) {

        resultModal.addEventListener(
            "click",
            function (event) {

                if (event.target === resultModal) {

                    closeResultModal();

                }

            }
        );

    }


    // =====================================================
// DASHBOARD VIEW REPORT
// =====================================================

const viewReportBtn = document.getElementById("viewReportBtn");

if (viewReportBtn) {
    viewReportBtn.addEventListener("click", function () {
        const records = getDashboardRecords();

        if (records.length > 0) {
            showResultModal(records[0]);
        } else {
            showSimpleModal(
                "No Report Available",
                "Please analyze a resume first.",
                "Okay"
            );
        }
    });
}


    // =====================================================
    // ESC KEY
    // =====================================================

    document.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Escape") {

                closeResultModal();
                closeSimpleModal();

            }

        }
    );


    // =====================================================
    // THEME BUTTON + DARK MODE SETTING
    // =====================================================

    const themeBtn =
        document.getElementById("themeBtn");

    const darkModeToggle =
        document.getElementById("darkModeToggle");


    // =====================================================
    // APPLY THEME
    // =====================================================

    function applyTheme(isDark) {

        if (isDark) {

            // DARK MODE
            document.body.classList.remove("light-theme");


            // Settings toggle ON
            if (darkModeToggle) {

                darkModeToggle.checked = true;

            }


            // Moon icon
            if (themeBtn) {

                const icon =
                    themeBtn.querySelector("i");


                if (icon) {

                    icon.classList.remove("bx-sun");

                    icon.classList.add("bx-moon");

                }

            }

        } else {

            // LIGHT MODE
            document.body.classList.add("light-theme");


            // Settings toggle OFF
            if (darkModeToggle) {

                darkModeToggle.checked = false;

            }


            // Sun icon
            if (themeBtn) {

                const icon =
                    themeBtn.querySelector("i");


                if (icon) {

                    icon.classList.remove("bx-moon");

                    icon.classList.add("bx-sun");

                }

            }

        }

    }


    // =====================================================
    // TOP THEME BUTTON
    // =====================================================

    if (themeBtn) {

        themeBtn.addEventListener(
            "click",
            function (event) {

                event.preventDefault();


                const isCurrentlyDark =
                    !document.body.classList.contains(
                        "light-theme"
                    );


                applyTheme(!isCurrentlyDark);

            }
        );

    }


    // =====================================================
    // SETTINGS → DARK MODE TOGGLE
    // =====================================================

    if (darkModeToggle) {

        darkModeToggle.addEventListener(
            "change",
            function () {

                applyTheme(
                    darkModeToggle.checked
                );

            }
        );

    }


    // =====================================================
    // NOTIFICATION BUTTON
    // =====================================================

    const notificationBtn =
        document.getElementById(
            "notificationBtn"
        );

    const notificationToggle =
        document.getElementById(
            "notificationToggle"
        );


    if (notificationBtn) {

        notificationBtn.addEventListener(
            "click",
            function () {

                showSimpleModal(
                    "Notifications",
                    "No new notifications. Your resume analysis is up to date.",
                    "Okay"
                );

            }
        );

    }


    // =====================================================
    // AI ASSISTANT
    // =====================================================

    const assistantBtn =
        document.getElementById(
            "assistantBtn"
        );


    if (assistantBtn) {

        assistantBtn.addEventListener(
            "click",
            function () {

                showSimpleModal(
                    "AI Assistant",
                    "Upload your resume and use the Analyze Resume section to get ATS score, skill insights, missing keywords and improvement suggestions.",
                    "Continue"
                );

            }
        );

    }


    // =====================================================
    // PREMIUM UPGRADE
    // =====================================================

    const upgradeBtn =
        document.getElementById(
            "upgradeBtn"
        );


    if (upgradeBtn) {

        upgradeBtn.addEventListener(
            "click",
            function () {

                showSimpleModal(
                    "Premium",
                    "Premium features will be available soon.",
                    "Okay"
                );

            }
        );

    }


    // =====================================================
    // PROFILE BUTTON
    // =====================================================

    const profileButton =
        document.getElementById(
            "profileButton"
        );


    if (profileButton) {

        profileButton.addEventListener(
            "click",
            function () {

                showPage("profile");

            }
        );

    }


    // =====================================================
    // SIMPLE MODAL
    // =====================================================

    const simpleModal =
        document.getElementById(
            "simpleModal"
        );

    const closeSimpleModalBtn =
        document.getElementById(
            "closeSimpleModal"
        );

    const simpleModalTitle =
        document.getElementById(
            "simpleModalTitle"
        );

    const simpleModalText =
        document.getElementById(
            "simpleModalText"
        );

    const simpleModalButton =
        document.getElementById(
            "simpleModalButton"
        );


    function showSimpleModal(
        title,
        message,
        buttonText
    ) {

        if (!simpleModal) return;


        if (simpleModalTitle) {

            simpleModalTitle.textContent =
                title;

        }


        if (simpleModalText) {

            simpleModalText.textContent =
                message;

        }


        if (simpleModalButton) {

            simpleModalButton.textContent =
                buttonText || "Continue";

        }


        simpleModal.style.display = "flex";
        simpleModal.classList.add("active");

    }


    function closeSimpleModal() {

        if (!simpleModal) return;

        simpleModal.style.display = "none";
        simpleModal.classList.remove("active");

    }


    if (closeSimpleModalBtn) {

        closeSimpleModalBtn.addEventListener(
            "click",
            closeSimpleModal
        );

    }


    if (simpleModalButton) {

        simpleModalButton.addEventListener(
            "click",
            closeSimpleModal
        );

    }


    if (simpleModal) {

        simpleModal.addEventListener(
            "click",
            function (event) {

                if (event.target === simpleModal) {

                    closeSimpleModal();

                }

            }
        );

    }


    
// =====================================================
// SAVE REPORT + LOAD SAVED REPORTS
// =====================================================

const saveReportBtn = document.getElementById("saveReportBtn");

async function loadSavedReports() {

    const savedList = document.getElementById("savedList");

    if (!savedList) return;

    savedList.innerHTML = "<p>Loading saved reports...</p>";

    try {

        const response = await fetch(
            "http://127.0.0.1:5000/api/saved-reports"
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load reports.");
        }

        savedList.innerHTML = "";

        if (!data.reports || data.reports.length === 0) {
            savedList.innerHTML = "<p>No saved reports yet.</p>";
            return;
        }



// DELETE ALL SAVED REPORTS

const deleteAllBtn = document.createElement("button");
deleteAllBtn.type = "button";
deleteAllBtn.textContent = "Delete All Saved Reports";

deleteAllBtn.addEventListener("click", async function() {

    if (!confirm("Are you sure you want to delete ALL saved reports?")) {
        return;
    }

    try {

        const response = await fetch(
            "http://127.0.0.1:5000/api/saved-reports",
            { method: "DELETE" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Delete failed.");
        }

        showToast("All saved reports deleted.");
        loadSavedReports();

    } catch(error) {
        showToast(error.message);
    }

});

savedList.appendChild(deleteAllBtn);







        data.reports.forEach(function(item) {

            const card = document.createElement("div");
            card.className = "saved-report-card";

            const name = document.createElement("h3");
            name.textContent = item.resumeName || "Resume Report";

            const score = document.createElement("p");
            score.textContent = "ATS Score: " + (item.score ?? 0) + "%";

            const date = document.createElement("small");
            date.textContent = item.createdAt
                ? new Date(item.createdAt).toLocaleString()
                : "";

            const viewBtn = document.createElement("button");
            viewBtn.type = "button";
            viewBtn.textContent = "View Report";

            viewBtn.addEventListener("click", function() {

                if (item.reportData) {
                    showResultModal(item.reportData);
                } else {
                    showToast("Report data is not available.");
                }

            });

            card.appendChild(name);
            card.appendChild(score);
            card.appendChild(date);
            card.appendChild(viewBtn);

            savedList.appendChild(card);

        });

    } catch(error) {

        console.error("Load Saved Reports Error:", error);

        savedList.innerHTML =
            "<p>Unable to load saved reports. Please try again.</p>";

    }
}


// SAVE REPORT BUTTON

if (saveReportBtn) {

    saveReportBtn.addEventListener("click", async function() {

        if (!currentReportData) {
            showToast("Please analyze a resume first.");
            return;
        }

        saveReportBtn.disabled = true;

        try {

            const response = await fetch(
                "http://127.0.0.1:5000/api/saved-reports",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        reportData: currentReportData
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Report could not be saved.");
            }

            showToast("Resume report saved successfully.");

            loadSavedReports();

        } catch(error) {

            console.error("Save Report Error:", error);

            showToast(error.message || "Unable to save report.");

        } finally {

            saveReportBtn.disabled = false;

        }

    });

}


    

 // =====================================================
 // DOWNLOAD REPORT - CLEAN WHITE RESUME STYLE PDF
 // =====================================================

const downloadReportBtn =
    document.getElementById("downloadReportBtn");

if (downloadReportBtn) {

    downloadReportBtn.addEventListener("click", async function () {

        if (!currentReportData) {
            showToast("Please analyze a resume first.");
            return;
        }

        if (typeof html2pdf === "undefined") {
            showToast("PDF library not loaded. Refresh the page.");
            return;
        }

        const data = currentReportData;

        const safe = value => String(value ?? "").replace(
            /[&<>"']/g,
            char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]
        );

        const section = (heading, content) => `
            <section style="margin-top:24px;">
                <h2 style="font-size:19px; margin:0 0 10px;
                    padding-bottom:7px; border-bottom:1px solid #333;
                    color:#202633;">
                    ${heading}
                </h2>
                ${content}
            </section>
        `;

        const list = items => {
            if (!Array.isArray(items) || !items.length) {
                return "<p>Not available</p>";
            }

            return `<ul style="padding-left:22px; line-height:1.9;">
                ${items.map(item => `<li>${safe(item)}</li>`).join("")}
            </ul>`;
        };

        const report = document.createElement("div");

        report.style.cssText = `
            width: 100%;
            box-sizing: border-box;
            padding: 38px;
            background: #ffffff;
            color: #252b36;
            font-family: Arial, sans-serif;
            border: 1px solid #555;
            line-height: 1.5;
        `;

        report.innerHTML = `
            <header style="text-align:center; margin-bottom:28px;">
                <h1 style="font-size:29px; letter-spacing:1px;
                    margin:0; color:#172033;">
                    RESUME ANALYSIS REPORT
                </h1>

                <p style="font-size:14px; letter-spacing:2px;
                    margin:7px 0 20px; color:#555;">
                    AI POWERED ATS ANALYSIS
                </p>

                <div style="border-top:1px solid #333;
                    border-bottom:1px solid #333;
                    padding:12px 0; font-size:13px;">
                    <strong>Resume:</strong> ${safe(data.fileName)}
                    &nbsp;&nbsp; | &nbsp;&nbsp;
                    <strong>Target Role:</strong> ${safe(data.role || "Not specified")}
                </div>
            </header>

            ${section("ATS SCORE", `
                <h2 style="font-size:32px; margin:8px 0;">
                    ${safe(data.score)} / 100
                </h2>
                <p>${safe(data.scoreMessage || "Resume compatibility analysis")}</p>
            `)}

            ${section("SKILLS FOUND", list(data.skills))}

            ${section("MISSING KEYWORDS", list(data.missing))}

            ${section("IMPROVEMENT SUGGESTIONS", list(data.suggestions))}

            <footer style="margin-top:35px; padding-top:12px;
                border-top:1px solid #777; text-align:center;
                font-size:11px; color:#666;">
                Generated by AI Resume Analyzer
            </footer>
        `;

        const wrapper = document.createElement("div");
        wrapper.style.cssText =
            "position:fixed;left:-10000px;top:0;width:794px;background:#fff;";

        wrapper.appendChild(report);
        document.body.appendChild(wrapper);

        const fileName = (data.fileName || "Resume")
            .replace(/[\\/:*?"<>|]/g, "_")
            .replace(/\.[^.]+$/, "");

        downloadReportBtn.disabled = true;

        try {

            await html2pdf()
                .set({
                    margin: 10,
                    filename: fileName + "_Analysis_Report.pdf",
                    image: { type: "jpeg", quality: 0.98 },
                    html2canvas: {
                        scale: 2,
                        backgroundColor: "#ffffff"
                    },
                    jsPDF: {
                        unit: "mm",
                        format: "a4",
                        orientation: "portrait"
                    }
                })
                .from(report)
                .save();

            showToast("PDF downloaded successfully.");

        } catch (error) {

            console.error("PDF Download Error:", error);
            showToast("PDF download failed.");

        } finally {

            wrapper.remove();
            downloadReportBtn.disabled = false;

        }

    });

}




    // =====================================================
    // TOAST
    // =====================================================

    const toast =
        document.getElementById("toast");

    const toastMessage =
        document.getElementById(
            "toastMessage"
        );


    let toastTimer;


    function showToast(message) {

        if (!toast) return;


        if (toastMessage) {

            toastMessage.textContent =
                message;

        }


        toast.style.display = "flex";
        toast.classList.add("show");


        clearTimeout(toastTimer);


        toastTimer = setTimeout(
            function () {

                toast.style.display = "none";
                toast.classList.remove("show");

            },
            3000
        );

    }



// =====================================================
// HISTORY PAGE - LOAD AND DELETE
// =====================================================

const historyList = document.getElementById("historyList");

async function loadHistory() {

    if (!historyList) return;

    historyList.innerHTML = "<p>Loading history...</p>";

    try {

        const response = await fetch(
            "http://127.0.0.1:5000/api/history"
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load history.");
        }

        historyList.innerHTML = "";

        if (!data.history.length) {
            historyList.innerHTML = "<p>No history available.</p>";
            return;
        }

        const deleteAllBtn = document.createElement("button");
        deleteAllBtn.textContent = "Delete All History";
        deleteAllBtn.type = "button";

        deleteAllBtn.addEventListener("click", async function() {

            if (!confirm("Are you sure you want to delete ALL history?")) return;

            try {
                const res = await fetch(
                    "http://127.0.0.1:5000/api/history",
                    { method: "DELETE" }
                );

                const result = await res.json();

                if (!res.ok || !result.success) {
                    throw new Error(result.message || "Delete failed.");
                }

                showToast("All history deleted successfully.");
                loadHistory();

            } catch(error) {
                showToast(error.message);
            }

        });

        historyList.appendChild(deleteAllBtn);

        data.history.forEach(function(item) {

            const card = document.createElement("div");
            card.className = "history-card";

            const name = document.createElement("h3");
            name.textContent = item.resumeName;

            const score = document.createElement("p");
            score.textContent = "ATS Score: " + item.score + "%";

            const skills = document.createElement("p");
            skills.textContent =
                "Matched Skills: " + (item.matchedSkills || []).length;

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.type = "button";

            deleteBtn.addEventListener("click", async function() {

                if (!confirm("Delete this history record?")) return;

                try {
                    const res = await fetch(
                        "http://127.0.0.1:5000/api/history/" + item.id,
                        { method: "DELETE" }
                    );

                    const result = await res.json();

                    if (!res.ok || !result.success) {
                        throw new Error(result.message || "Delete failed.");
                    }

                    showToast("History deleted successfully.");
                    loadHistory();

                } catch(error) {
                    showToast(error.message);
                }

            });

            card.append(name, score, skills, deleteBtn);
            historyList.appendChild(card);

        });

    } catch(error) {

        console.error("History Error:", error);
        historyList.innerHTML = "<p>Unable to load history.</p>";

    }
}



// -----------------------------------------------------
// IMPORTANT:
// No permanent/demo history is added here.
// History will contain only real analyzed resumes.
// Later Python + SQL can provide real records.
// -----------------------------------------------------

if (historyList) {

    historyList.innerHTML = "";

}


// =====================================================
// SAVED REPORTS
// =====================================================

const savedList =
    document.getElementById(
        "savedList"
    );


// No permanent/demo saved reports.
// Saved reports will be added later from real data.

if (savedList) {

    savedList.innerHTML = "";

}


    // =====================================================
    // NOTIFICATION SETTING
    // =====================================================

    if (notificationToggle) {

        notificationToggle.addEventListener(
            "change",
            function () {

                if (notificationToggle.checked) {

                    showToast(
                        "Notifications enabled."
                    );

                } else {

                    showToast(
                        "Notifications disabled."
                    );

                }

            }
        );

    }


    // =====================================================
    // JOB ROLE CHANGE
    // =====================================================

    const jobRole =
        document.getElementById(
            "job-role"
        );


    if (jobRole) {

        jobRole.addEventListener(
            "change",
            function () {

                console.log(
                    "Selected Job Role:",
                    jobRole.value
                );

            }
        );

    }


    // =====================================================
    // INITIAL MESSAGE
    // =====================================================

    console.log(
        "AI Resume Analyzer JavaScript loaded successfully."
    );

});