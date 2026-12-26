
/* =========================================
   DJUBO POS - ROUTE CONFIGURATION
========================================= */

app.config([
    "$routeProvider",
    function ($routeProvider) {

        $routeProvider

            // AUTH ROUTES
            .when("/login", {
                templateUrl: "views/auth/login.html",
                controller: "AuthController"
            })

            .when("/admin-login", {
                templateUrl: "views/auth/admin-login.html",
                controller: "AdminAuthController"
            })

            .when("/signup", {
                templateUrl: "views/auth/signup.html",
                controller: "SignupController"
            })

            // ADMIN ROUTES
            .when("/dashboard", {
                templateUrl: "views/admin/dashboard.html",
                controller: "DashboardController",
                data: {
                    allowedRoles: ["admin"]
                }
            })

            .when("/admin/create", {
    templateUrl: "views/admin/create-admin.html",
    controller: "CreateAdminController",
    data: {
        allowedRoles: ["admin"]
    }
})

            .when("/kitchen", {
                templateUrl: "views/admin/kitchen.html",
                controller: "KitchenController",
                data: {
                    allowedRoles: ["admin"]
                }
            })

            .when("/tables", {
                templateUrl: "views/admin/tables.html",
                controller: "TablesController",
                data: {
                    allowedRoles: ["admin"]
                }
            })

            // SHARED ROUTES
            .when("/menu", {
                templateUrl: "views/shared/menu.html",
                controller: "MenuController",
                data: {
                    allowedRoles: ["admin", "user"]
                }
            })

            .when("/orders", {
                templateUrl: "views/shared/orders.html",
                controller: "OrdersController",
                data: {
                    allowedRoles: ["admin", "user"]
                }
            })

            // USER ROUTES
            .when("/checkout", {
                templateUrl: "views/user/checkout.html",
                controller: "CheckoutController",
                data: {
                    allowedRoles: ["user"]
                }
            })

            .when("/staff-dashboard", {
                templateUrl: "views/user/staff-dashboard.html",
                controller: "StaffDashboardController",
                data: {
                    allowedRoles: ["user"]
                }
            })

            .when("/table-selection", {
                templateUrl: "views/user/table-selection.html",
                controller: "TableSelectionController",
                data: {
                    allowedRoles: ["user"]
                }
            })

            .when("/profile", {
                templateUrl: "views/user/profile.html",
                controller: "ProfileController",
                data: {
                    allowedRoles: ["user"]
                }
            })

            .otherwise({
                redirectTo: "/login"
            });
    }
]);

/* =========================================
   ROUTE AUTHENTICATION GUARD
========================================= */

app.run([
    "$rootScope",
    "$location",
    "UserService",

    function ($rootScope, $location, UserService) {

        $rootScope.$on("$routeChangeStart", function (event, next) {

            if (!next || !next.data || !next.data.allowedRoles) {
                return;
            }

            var currentUser = UserService.getCurrentUser();

            if (!currentUser) {
                event.preventDefault();
                $location.path("/login");
                return;
            }

            var allowedRoles = next.data.allowedRoles;

            if (allowedRoles.indexOf(currentUser.role) === -1) {

                event.preventDefault();

                if (currentUser.role === "admin") {
                    $location.path("/dashboard");
                } else if (currentUser.role === "user") {
                    $location.path("/staff-dashboard");
                } else {
                    UserService.logout();
                    $location.path("/login");
                }
            }
        });
    }
]);
