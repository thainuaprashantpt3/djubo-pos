
document.addEventListener("DOMContentLoaded", function () {

    const sidebarContainer = document.getElementById("sidebar-container");

    if (!sidebarContainer) return;

    const pageName = document.body.dataset.page;
    const basePath = sidebarContainer.dataset.base || "";

    fetch(basePath + "components/sidebar.html")
        .then(function (response) {
            return response.text();
        })
        .then(function (data) {

            sidebarContainer.outerHTML = data;

            const sidebar = document.getElementById("dashboardSidebar");
            const toggleButton = document.getElementById("sidebarToggle");
            const closeButton = document.getElementById("sidebarClose");
            const overlay = document.getElementById("sidebarOverlay");

            // Set active menu link
// Set page links and active menu
const sidebarLinks = document.querySelectorAll(".menu-link");

const pagePaths = {
    dashboard: "dashboard.html",
    orders: "pages/orders.html",
    menu: "pages/menu.html",
};

sidebarLinks.forEach(function (link) {

    const linkPage = link.dataset.page;

    if (pagePaths[linkPage]) {
        link.href = basePath + pagePaths[linkPage];
    }

    if (linkPage === pageName) {
        link.classList.add("active");
    }

});

// Logout link
const logoutLink = document.getElementById("logoutLink");

if (logoutLink) {
    logoutLink.href = basePath + "login.html";
}

            if (!sidebar || !toggleButton || !closeButton || !overlay) return;

            // Open sidebar
            function openSidebar() {

                sidebar.classList.add("sidebar-open");
                overlay.classList.add("overlay-visible");
                document.body.classList.add("sidebar-active");

                toggleButton.setAttribute("aria-expanded", "true");

            }

            // Close sidebar
            function closeSidebar() {

                sidebar.classList.remove("sidebar-open");
                overlay.classList.remove("overlay-visible");
                document.body.classList.remove("sidebar-active");

                toggleButton.setAttribute("aria-expanded", "false");

            }

            // Hamburger button
            toggleButton.addEventListener("click", openSidebar);

            // Close button
            closeButton.addEventListener("click", closeSidebar);

            // Overlay click
            overlay.addEventListener("click", closeSidebar);
            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape") closeSidebar();
            });
            window.addEventListener("resize", function () {
                if (window.innerWidth > 991) closeSidebar();
            });

        })
        .catch(function (error) {
            console.log("Sidebar loading error:", error);
        });

});
