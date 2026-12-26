
/* =========================================
   DJUBO POS - STAFF DASHBOARD CONTROLLER
   ANGULARJS MVC
========================================= */

app.controller("StaffDashboardController", [
    "$scope",
    "$location",
    "UserService",
    "StaffDashboardService",

    function ($scope, $location, UserService, StaffDashboardService) {

        // Check logged-in user
        var currentUser = UserService.getCurrentUser();

        // Redirect to login if user is not logged in
        if (!currentUser) {
            $location.path("/login");
            return;
        }

        // Set current user details
        $scope.currentUser = {
            name: currentUser.name || "Staff",
            role: currentUser.role || "staff"
        };

        // Get current date
        $scope.currentDate = new Date();

        // Generate greeting according to current time
        function getGreeting() {

            var currentHour = new Date().getHours();

            if (currentHour < 12) {
                return "Good Morning";
            }

            if (currentHour < 17) {
                return "Good Afternoon";
            }

            return "Good Evening";
        }

        $scope.greeting = getGreeting();

        // Default dashboard data
        $scope.overview = {};
        $scope.assignedOrders = [];
        $scope.quickActions = [];
        $scope.shiftDetails = {};
        $scope.announcement = {};

        // Load dashboard data from JSON
        StaffDashboardService.loadStaffDashboardData()
            .then(function (data) {

                $scope.overview = data.overview || {};
                $scope.assignedOrders = data.assignedOrders || [];
                $scope.quickActions = data.quickActions || [];
                $scope.shiftDetails = data.shiftDetails || {};
                $scope.announcement = data.announcement || {};

            })
            .catch(function (error) {

                console.error(
                    "Unable to load Staff Dashboard data:",
                    error
                );

            });

    }
]);
