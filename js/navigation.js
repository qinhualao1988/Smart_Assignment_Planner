(() => {
    const pages = [
        { label: "Import Calendar", path: "/", aliases: ["/html/calendarInfoInput.html"] },
        { label: "Dashboard", path: "/html/dashboard.html", aliases: [] },
        { label: "Assignments", path: "/Assignment.html", aliases: ["/html/Assignment.html"] },
        { label: "Plans", path: "/html/dashboard.html#plans", aliases: [] }
    ];

    const nav = document.createElement("nav");
    nav.className = "planner-nav";
    nav.setAttribute("aria-label", "Main navigation");

    const toggle = document.createElement("button");
    toggle.className = "planner-nav-toggle";
    toggle.type = "button";
    toggle.textContent = "☰";
    toggle.setAttribute("aria-label", "Navigation menu");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "planner-nav-links");

    const links = document.createElement("div");
    links.id = "planner-nav-links";
    for (const { label, path, aliases } of pages) {
        const link = document.createElement("a");
        link.href = path;
        link.textContent = label;
        links.append(link);

        function updateCurrentLink() {
            const currentPath = window.location.pathname +
                (window.location.hash === "#plans" ? "#plans" : "");
            if ([path, ...aliases].includes(currentPath)) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        }

        updateCurrentLink();
        window.addEventListener("hashchange", updateCurrentLink);
        link.addEventListener("click", () => setMenuOpen(false));
    }

    function setMenuOpen(open) {
        toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", () => {
        setMenuOpen(toggle.getAttribute("aria-expanded") === "false");
    });

    nav.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
            setMenuOpen(false);
            toggle.focus();
        }
    });

    window.matchMedia("(max-width: 600px)").addEventListener("change", () => {
        setMenuOpen(false);
    });

    nav.append(toggle, links);
    document.querySelector("header").after(nav);
})();
