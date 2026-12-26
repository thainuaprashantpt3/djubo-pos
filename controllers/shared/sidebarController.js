
/* =========================================
   DJUBO POS - SIDEBAR CONTROLLER
========================================= */

app.controller("SidebarController", [
    "$scope",
    "$rootScope",
    "$window",
    "UserService",
    "$location",

    function ($scope, $rootScope, $window, UserService, $location) {

        // ==========================================
        // 1. INITIALIZE SIDEBAR
        // ==========================================

        $scope.sidebarTemplate = "views/shared/components/sidebar.html";

        $scope.pageName = $location.path().substring(1);

        // Do not reset shared sidebar state
        if (typeof $rootScope.sidebarOpen === "undefined") {
            $rootScope.sidebarOpen = false;
        }


        // ==========================================
        // 2. CHECK CURRENT USER
        // ==========================================

        var user = UserService.getCurrentUser();

        if (!user) {
            $location.path("/login");
            return;
        }

        $scope.currentRole = user.role;


        // ==========================================
        // 3. ADMIN MENU
        // ==========================================

        var adminMainMenu = [
            { name: "Dashboard", page: "dashboard", url: "#!/dashboard", icon: "bi-speedometer2" },
            { name: "Orders", page: "orders", url: "#!/orders", icon: "bi-receipt" },
            { name: "Kitchen", page: "kitchen", url: "#!/kitchen", icon: "bi-fire" },
            { name: "Tables", page: "tables", url: "#!/tables", icon: "bi-grid" },
            //{ name: "Reservations", page: "reservations", url: "", icon: "bi-calendar-check" }
        ];

        var adminManagementMenu = [
            { name: "Menu", page: "menu", url: "#!/menu", icon: "bi-journal-text" },
            { name: "Inventory", page: "inventory", url: "", icon: "bi-box-seam" },
            // { name: "Customers", page: "customers", url: "", icon: "bi-people" },
            // { name: "Staff", page: "staff", url: "", icon: "bi-person-badge" },
            // { name: "Payments", page: "payments", url: "", icon: "bi-credit-card" },
            { name: "Reports", page: "reports", url: "", icon: "bi-bar-chart" }
        ];


        // ==========================================
        // 4. USER MENU
        // ==========================================


var userMainMenu = [
    {
        name: "Dashboard",
        page: "staff-dashboard",
        url: "#!/staff-dashboard",
        icon: "bi-speedometer2"
    },
    {
        name: "Select Table",
        page: "table-selection",
        url: "#!/table-selection",
        icon: "bi-grid"
    },
    {
        name: "Menu",
        page: "menu",
        url: "#!/menu",
        icon: "bi-journal-text"
    },
        {
        name: "Cart / Checkout",
        page: "checkout",
        url: "#!/checkout",
        icon: "bi-cart3"
    },
    {
        name: "My Orders",
        page: "orders",
        url: "#!/orders",
        icon: "bi-receipt"
    },
      {
        name: "My Profile",
        page: "profile",
        url: "#!/profile",
        icon: "bi-person-circle"
    }
];


        // ==========================================
        // 5. ROLE-BASED MENU ASSIGNMENT
        // ==========================================

        if (user.role === "admin") {

            $scope.mainMenu = adminMainMenu;
            $scope.managementMenu = adminManagementMenu;

        } else if (user.role === "user") {

            $scope.mainMenu = userMainMenu;
            $scope.managementMenu = [];

        } else {

            UserService.logout();
            $location.path("/login");
            return;

        }


        // ==========================================
        // 6. SIDEBAR TOGGLE
        // ==========================================

        $rootScope.toggleSidebar = function () {

            $rootScope.sidebarOpen = !$rootScope.sidebarOpen;

        };

        $scope.closeSidebar = function () {

            $rootScope.sidebarOpen = false;

        };


        // ==========================================
        // 7. BODY SCROLL CONTROL
        // ==========================================

        var stopSidebarWatch = $rootScope.$watch(
            "sidebarOpen",
            function (isOpen) {

                if (isOpen) {
                    $window.document.body.classList.add("sidebar-active");
                } else {
                    $window.document.body.classList.remove("sidebar-active");
                }

            }
        );


        // ==========================================
        // 8. CLOSE SIDEBAR ON ESCAPE
        // ==========================================

        function handleEscape(event) {

            if (event.key === "Escape") {

                $scope.$evalAsync(function () {
                    $scope.closeSidebar();
                });

            }

        }


        // ==========================================
        // 9. CLOSE SIDEBAR ON DESKTOP
        // ==========================================

        function handleResize() {

            if ($window.innerWidth > 991) {

                $scope.$evalAsync(function () {
                    $scope.closeSidebar();
                });

            }

        }


        $window.document.addEventListener("keydown", handleEscape);
        $window.addEventListener("resize", handleResize);


        // ==========================================
        // 10. LOGOUT
        // ==========================================

        $scope.logout = function () {

            var logoutSuccess = UserService.logout();

            if (logoutSuccess) {

                $rootScope.sidebarOpen = false;
                $location.path("/login");

            } else {

                console.error("Unable to clear current session.");

            }

        };


        // ==========================================
        // 11. CLEANUP
        // ==========================================

        $scope.$on("$destroy", function () {

            $window.document.removeEventListener(
                "keydown",
                handleEscape
            );

            $window.removeEventListener(
                "resize",
                handleResize
            );

            stopSidebarWatch();

            $window.document.body.classList.remove("sidebar-active");

        });

    }

]);
