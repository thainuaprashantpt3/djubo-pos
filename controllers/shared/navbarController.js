
/* =========================================
   DJUBO POS - NAVBAR CONTROLLER
========================================= */

app.controller("NavbarController", [
    "$scope",
    "$rootScope",
    "UserService",
    "$location",

    function ($scope, $rootScope, UserService, $location) {

        // ==========================================
        // 1. NAVBAR TEMPLATE
        // ==========================================

        $scope.navbarTemplate = "views/shared/components/navbar.html";


        // ==========================================
        // 2. SHARED SIDEBAR STATE
        // ==========================================

        if (typeof $rootScope.sidebarOpen === "undefined") {
            $rootScope.sidebarOpen = false;
        }

        $scope.toggleSidebar = function () {

            $rootScope.sidebarOpen = !$rootScope.sidebarOpen;

            console.log("Sidebar State:", $rootScope.sidebarOpen);

        };


        // ==========================================
        // 3. GET CURRENT LOGGED-IN USER
        // ==========================================

        function loadCurrentUser() {

            var user = UserService.getCurrentUser();

            if (!user) {

                $scope.currentUser = null;
                $location.path("/login");

                return;
            }

            var roleLabel = "Unknown";

            if (user.role === "admin") {
                roleLabel = "Administrator";
            } else if (user.role === "user") {
                roleLabel = "User";
            }

            $scope.currentUser = {
                id: user.id || null,
                name: user.name || "User",
                email: user.email || "",
                role: user.role,
                roleLabel: roleLabel
            };

        }

        loadCurrentUser();


        // ==========================================
        // 4. LOGOUT FUNCTION
        // ==========================================

        $scope.logout = function () {

            var logoutSuccess = UserService.logout();

            if (logoutSuccess) {

                $scope.currentUser = null;

                $rootScope.sidebarOpen = false;

                $location.path("/login");

            } else {

                console.error("Unable to clear current session.");

            }

        };

    }

]);
