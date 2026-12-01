

const eventList = document.getElementById("event-list");
const searchInput = document.getElementById("search-tasks");
const sortInput = document.getElementById("sort-tasks");
const tabs = [...document.querySelectorAll(".tab")];

const detailsModal = document.getElementById("details-modal");
const detailsContent = document.getElementById("details-content");
const closeModalButton = document.getElementById("close-modal");
const modalCloseBottom = document.getElementById("modal-close-bottom");
const backButton = document.getElementById("back-button");

// LOCAL STORAGE

const STORAGE_KEY = "plannerEvents";

function loadTasks() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        console.error("Could not load assignments:", error);
        return [];
    }
}

let events = loadTasks();
let activeFilter = "all";

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch (error) {
        console.error("Could not save assignments:", error);
        alert("Unable to save assignments.");
    }
}


function makeElement(tag, className = "", text = "") {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}

function displayDate(dateString) {
    if (!dateString) return "Not specified";

    const date = new Date(`${dateString}T12:00:00`);

    if (Number.isNaN(date.getTime())) return "Not specified";

    return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function categoryLabel(category) {
    const labels = {
        class: "Class",
        assignment: "Assignment",
        exam: "Exam",
        meeting: "Meeting",
        personal: "Personal"
    };

    return labels[category] || "Assignment";
}
// FILTER AND SORT ASSIGNMENTS

function getVisibleTasks() {
    const search = searchInput?.value.trim().toLowerCase() || "";

    let result = events.filter(task => {
        const text = `${task.title || ""} ${task.category || ""}`.toLowerCase();
        const matchesSearch = text.includes(search);

        const completed = Boolean(task.completed);

        const matchesFilter =
            activeFilter === "all" ||
            (activeFilter === "completed" && completed) ||
            (activeFilter === "pending" && !completed);

        return matchesSearch && matchesFilter;
    });

    const sort = sortInput?.value || "date";

    result.sort((a, b) => {
        if (sort === "title") {
            return (a.title || "").localeCompare(b.title || "");
        }

        return (a.date || "").localeCompare(b.date || "") ||
            (a.time || "").localeCompare(b.time || "");
    });

    return result;
}

// RENDER ASSIGNMENT LIST

function renderList() {
    if (!eventList) return;

    eventList.replaceChildren();

    const tasks = getVisibleTasks();

    if (!tasks.length) {
        eventList.appendChild(
            makeElement(
                "p",
                "empty-message",
                "No assignments found. Add an assignment or change your search."
            )
        );
        return;
    }

    tasks.forEach(task => {
        const card = makeElement(
            "article",
            `task-card${task.completed ? " completed" : ""}`
        );

        // Completion checkbox
        const checkbox = makeElement("input", "task-checkbox");
        checkbox.type = "checkbox";
        checkbox.checked = Boolean(task.completed);
        checkbox.setAttribute(
            "aria-label",
            `Mark ${task.title} as ${task.completed ? "pending" : "completed"}`
        );

        checkbox.addEventListener("change", () => {
            task.completed = checkbox.checked;
            saveTasks();
            renderList();
        });

        // Assignment content
        const content = makeElement("div", "task-content");

        content.appendChild(
            makeElement("h3", "task-title", task.title || "Untitled Assignment")
        );

        // Assignment information
        const meta = makeElement("div", "task-meta");

        meta.append(
            makeElement("span", "category", categoryLabel(task.category)),
            makeElement("span", "due-date", `Due ${displayDate(task.date)}`)
        );

        content.appendChild(meta);

        // Assignment progress
        const progressSection = makeElement("div", "progress-section");

        const progressLabel = makeElement("span", "progress-label", "Progress");

        const progressInput = makeElement("input", "progress-input");
        progressInput.type = "number";
        progressInput.min = "0";
        progressInput.max = "100";
        progressInput.value = task.completed ? 100 : (task.progress || 0);
        progressInput.setAttribute(
            "aria-label",
            "Assignment progress percentage"
        );

        const progressPercent = makeElement("span", "progress-percent", "%");

        const progressBar = makeElement("div", "progress-bar");
        const progressFill = makeElement("div", "progress-fill");

        progressFill.style.width = `${progressInput.value}%`;
        progressBar.appendChild(progressFill);

        progressInput.addEventListener("change", () => {
            const value = Math.max(
                0,
                Math.min(100, Number(progressInput.value) || 0)
            );

            task.progress = value;
            progressInput.value = value;
            progressFill.style.width = `${value}%`;

            saveTasks();
        });

        progressSection.append(
            progressLabel,
            progressInput,
            progressPercent,
            progressBar
        );

        // Assignment action buttons
        const actions = makeElement("div", "task-actions");

        const detailsButton = makeElement(
            "button",
            "details-button",
            "View Details"
        );

        detailsButton.type = "button";
        detailsButton.addEventListener("click", () => showDetails(task.id));

        const editButton = makeElement("button", "icon-button", "Edit");

        editButton.type = "button";
        editButton.addEventListener("click", () => editTask(task.id));

        const deleteButton = makeElement(
            "button",
            "icon-button delete-button",
            "Delete"
        );

        deleteButton.type = "button";
        deleteButton.addEventListener("click", () => deleteTask(task.id));

        actions.append(detailsButton, editButton, deleteButton);
        content.appendChild(actions);

        card.append(checkbox, content, progressSection);
        eventList.appendChild(card);
    });
}

// VIEW ASSIGNMENT DETAILS

function showDetails(id) {
    const task = events.find(item => String(item.id) === String(id));

    if (!task || !detailsModal || !detailsContent) return;

    detailsContent.replaceChildren();

    const details = [
        ["Assignment Title", task.title || "Not specified"],
        ["Due Date", displayDate(task.date)],
        ["Due Time", task.time || "Not specified"],
        ["Category", categoryLabel(task.category)],
        ["Status", task.completed ? "Completed" : "Pending"]
    ];

    details.forEach(([label, value]) => {
        const item = makeElement("div", "detail-item");

        item.append(
            makeElement("strong", "", label),
            makeElement("p", "", value)
        );

        detailsContent.appendChild(item);
    });

    detailsModal.hidden = false;
    closeModalButton?.focus();
}

// CLOSE DETAILS MODAL

function closeDetails() {
    if (detailsModal) {
        detailsModal.hidden = true;
    }
}

closeModalButton?.addEventListener("click", closeDetails);
modalCloseBottom?.addEventListener("click", closeDetails);

detailsModal?.addEventListener("click", event => {
    if (event.target === detailsModal) {
        closeDetails();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && detailsModal && !detailsModal.hidden) {
        closeDetails();
    }
});

// EDIT ASSIGNMENT

function editTask(id) {
    const task = events.find(item => String(item.id) === String(id));

    if (!task) return;

    localStorage.setItem("editAssignmentId", String(task.id));
    window.location.href = "dashboard.html";// return to dashbord page

    const editAssignmentId = localStorage.getItem("editAssignmentId");

if (editAssignmentId) {

    const assignment = events.find(
        item => String(item.id) === String(editAssignmentId)
    );

    if (assignment) {

        // Fill in the existing assignment
        document.getElementById("assignmentTitle").value =
            assignment.title || "";

        document.getElementById("dueDate").value =
            assignment.dueDate || "";

        document.getElementById("category").value =
            assignment.category || "";

        document.getElementById("time").value =
            assignment.time || "";
    }
}
}
// DELETE ASSIGNMENT

function deleteTask(id) {
    const task = events.find(item => String(item.id) === String(id));

    if (!task) return;

    if (!confirm(`Delete "${task.title}"?`)) return;

    events = events.filter(item => String(item.id) !== String(id));

    saveTasks();
    renderList();
}
// FILTER TABS

tabs.forEach(tab => {
    tab.addEventListener("click", () => {
        activeFilter = tab.dataset.filter;

        tabs.forEach(item => {
            const selected = item === tab;

            item.classList.toggle("active", selected);
            item.setAttribute("aria-pressed", String(selected));
        });

        renderList();
    });
});

// SEARCH AND SORT

searchInput?.addEventListener("input", renderList);
sortInput?.addEventListener("change", renderList);

// BACK BUTTON

backButton?.addEventListener("click", () => {
    window.location.href = "./dashboard.html";   //retun to dashdoard
});


renderList();
