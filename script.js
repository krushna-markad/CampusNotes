
let notes = JSON.parse(localStorage.getItem("campusNotes") || "[]");

let downloads = Number(localStorage.getItem("downloads") || 0);

function saveData() {
    localStorage.setItem("campusNotes", JSON.stringify(notes));
}

function showPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(page).classList.remove("hidden");

    renderNotes();
    updateDashboard();
}

function openCategory(type) {
    document.getElementById("typeFilter").value = type;
    showPage("browse");
}

function toggleTheme() {
    document.body.classList.toggle("dark");

    localStorage.setItem(
        "theme",
        document.body.classList.contains("dark") ? "dark" : "light"
    );
}

if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");
}

document.getElementById("uploadForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const file = document.getElementById("noteFile").files[0];

    if (!file) {
        alert("Please select a file.");
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        alert("File size must be less than 2 MB.");
        return;
    }

    if (!/\.(pdf|docx|png|jpg|jpeg)$/i.test(file.name)) {
        alert("Unsupported file type.");
        return;
    }

    const reader = new FileReader();

    reader.onload = function() {

        const note = {
            id: Date.now(),
            student: document.getElementById("studentName").value,
            title: document.getElementById("noteTitle").value,
            branch: document.getElementById("branch").value,
            semester: document.getElementById("semester").value,
            subject: document.getElementById("subject").value,
            type: document.getElementById("materialType").value,
            description: document.getElementById("description").value,
            fileName: file.name,
            fileData: reader.result,
            saved: false
        };

        notes.unshift(note);

        try {
            saveData();
        } catch (error) {
            notes.shift();
            alert("Browser storage is full. Delete some notes or upload a smaller file.");
            return;
        }

        alert("Notes uploaded successfully!");

        document.getElementById("uploadForm").reset();

        showPage("dashboard");
    };

    reader.onerror = function() {
        alert("Unable to read the selected file.");
    };

    reader.readAsDataURL(file);
});

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function createCard(note) {

    return `
        <div class="note-card">

            <span class="tag">${escapeHTML(note.type)}</span>

            <h3>📄 ${escapeHTML(note.title)}</h3>

            <p><b>Subject:</b> ${escapeHTML(note.subject)}</p>
            <p><b>Branch:</b> ${escapeHTML(note.branch)}</p>
            <p><b>Semester:</b> ${escapeHTML(note.semester)}</p>
            <p><b>Uploaded by:</b> ${escapeHTML(note.student)}</p>
            <p>${escapeHTML(note.description)}</p>

            <div class="actions">

                <button onclick="previewNote(${note.id})">
                    Preview
                </button>

                <button onclick="downloadNote(${note.id})">
                    Download
                </button>

                <button onclick="saveNote(${note.id})">
                    ${note.saved ? "Unsave" : "Save"}
                </button>

                <button class="delete"
                        onclick="deleteNote(${note.id})">
                    Delete
                </button>

            </div>
        </div>
    `;
}

function displayCards(elementId, items) {

    document.getElementById(elementId).innerHTML =
        items.length
            ? items.map(createCard).join("")
            : "<p>No study materials available.</p>";
}

function renderNotes() {

    const search = document.getElementById("search").value.toLowerCase();

    const branch = document.getElementById("branchFilter").value;

    const semester = document.getElementById("semesterFilter").value;

    const type = document.getElementById("typeFilter").value;

    const filtered = notes.filter(note => {

        const matchesSearch =
            note.title.toLowerCase().includes(search) ||
            note.subject.toLowerCase().includes(search);

        return matchesSearch &&
            (!branch || note.branch === branch) &&
            (!semester || note.semester === semester) &&
            (!type || note.type === type);
    });

    displayCards("notesList", filtered);

    displayCards("savedList", notes.filter(note => note.saved));

    displayCards("recentNotes", notes.slice(0, 6));
}

function updateDashboard() {

    document.getElementById("totalNotes").textContent = notes.length;

    document.getElementById("totalSubjects").textContent =
        new Set(notes.map(note => note.subject.toLowerCase())).size;

    document.getElementById("totalDownloads").textContent = downloads;

    document.getElementById("totalSaved").textContent =
        notes.filter(note => note.saved).length;
}

function downloadNote(id) {

    const note = notes.find(note => note.id === id);

    if (!note) return;

    const link = document.createElement("a");

    link.href = note.fileData;
    link.download = note.fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    downloads++;

    localStorage.setItem("downloads", downloads);

    updateDashboard();
}

function previewNote(id) {

    const note = notes.find(note => note.id === id);

    if (!note) return;

    if (!/\.(pdf|png|jpg|jpeg)$/i.test(note.fileName)) {
        alert("Preview is available for PDF and images. Download Word files to view them.");
        return;
    }

    const extension = note.fileName.split(".").pop().toLowerCase();

    const mimeTypes = {
        pdf: "application/pdf",
        png: "image/png",
        jpg: "image/jpeg",
        jpeg: "image/jpeg"
    };

    const bytes = Uint8Array.from(
        atob(note.fileData.split(",")[1]),
        character => character.charCodeAt(0)
    );

    const blob = new Blob([bytes], {
        type: mimeTypes[extension]
    });

    const url = URL.createObjectURL(blob);

    window.open(url, "_blank", "noopener");

    setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function saveNote(id) {

    const note = notes.find(note => note.id === id);

    if (!note) return;

    note.saved = !note.saved;

    saveData();
    renderNotes();
    updateDashboard();
}

function deleteNote(id) {

    if (!confirm("Are you sure you want to delete this note?")) {
        return;
    }

    notes = notes.filter(note => note.id !== id);

    saveData();
    renderNotes();
    updateDashboard();
}

renderNotes();
updateDashboard();
