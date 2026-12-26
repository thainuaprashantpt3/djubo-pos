// Get navbar container
const navbarContainer = document.getElementById("navbar-container");

if (navbarContainer) {

    // Get base path
    const basePath = navbarContainer.dataset.base || "";

    // Load navbar component
    fetch(`${basePath}components/navbar.html`)
        .then(response => {

            if (!response.ok) {
                throw new Error("Navbar loading failed");
            }

            return response.text();

        })
        .then(data => {

            navbarContainer.innerHTML = data;

            // The component is used by pages inside /pages and at the project root.
            const brandLink = navbarContainer.querySelector(".topbar-brand");
            if (brandLink) {
                brandLink.href = `${basePath}dashboard.html`;
            }

        })
        .catch(error => {

            console.error("Navbar Error:", error);

        });

}