
/* =========================================
   DJUBO POS - ADMIN DASHBOARD CONTROLLER
   DJANGO REST API
========================================= */

app.controller("DashboardController", [
    "$scope",
    "$location",
    "UserService",
    "DashboardService",

    function ($scope, $location, UserService, DashboardService) {

        // ---------------------------------
        // 1. CHECK LOGIN USER
        // ---------------------------------

        var user = UserService.getCurrentUser();

        if (!user) {
            $location.path("/login");
            return;
        }

        if (user.role !== "admin") {
            $location.path("/login");
            return;
        }

        $scope.currentUser = {
            name: user.name || "Admin",
            role: "Administrator"
        };

        // ---------------------------------
        // 2. WELCOME GREETING
        // ---------------------------------

        var currentHour = new Date().getHours();

        if (currentHour < 12) {
            $scope.greeting = "Good Morning";
        } else if (currentHour < 17) {
            $scope.greeting = "Good Afternoon";
        } else {
            $scope.greeting = "Good Evening";
        }

        // ---------------------------------
        // 3. CURRENT DATE
        // ---------------------------------

        $scope.currentDate = new Date();

        // ---------------------------------
        // 4. DASHBOARD INITIAL STATE
        // ---------------------------------

        $scope.salesPeriod = "7days";

        $scope.overview = {
            total_revenue: 0,
            completed_orders: 0,
            average_order_value: 0,
            total_orders: 0,
            today_sales: 0,
            available_tables: 0,
            total_tables: 0,
            pending_orders: 0
        };

        $scope.orderStatus = {
            completed: 0,
            preparing: 0,
            pending: 0,
            ready: 0,
            cancelled: 0
        };

        $scope.recentOrders = [];
        $scope.chartItems = [];
        $scope.chartAxisLabels = [];
        $scope.chartMaxValue = 1;

        $scope.isDashboardLoading = false;
        $scope.dashboardError = false;

        var salesData = {};

        // ---------------------------------
        // 5. LOAD DASHBOARD DATA
        // ---------------------------------

        $scope.loadDashboardData = function () {

            $scope.isDashboardLoading = true;
            $scope.dashboardError = false;

            DashboardService.loadDashboardData()

                .then(function (data) {

                    // Overview cards
                    $scope.overview = data.overview || $scope.overview;

                    // Order status
                    $scope.orderStatus =
                        data.order_status || $scope.orderStatus;

                    // Sales analytics
                    salesData = data.sales_data || {};

                    // Recent orders
                    $scope.recentOrders =
                        data.recent_orders || [];

                    // Update chart
                    $scope.updateSalesChart();

                })

                .catch(function (error) {

                    $scope.dashboardError = true;

                    console.error(
                        "Unable to load Django dashboard data:",
                        error
                    );

                })

                .finally(function () {
                    $scope.isDashboardLoading = false;
                });
        };

        // ---------------------------------
        // 6. UPDATE SALES CHART
        // ---------------------------------

        $scope.updateSalesChart = function () {

            var selectedData = salesData[$scope.salesPeriod];

            if (!selectedData) {
                $scope.chartItems = [];
                return;
            }

            $scope.salesDescription =
                selectedData.description;

            var values = selectedData.values || [];
            var labels = selectedData.labels || [];

            var highestValue = Math.max.apply(
                Math,
                values.length ? values : [0]
            );

            $scope.chartMaxValue = Math.max(
                1,
                Math.ceil(highestValue / 1000) * 1000
            );

            $scope.chartItems = values.map(function (value, index) {

                return {
                    label: labels[index],
                    value: value,
                    isHighest: value === highestValue
                };

            });

            // Dynamic Y-axis labels
            $scope.chartAxisLabels = [];

            for (var i = 4; i >= 0; i--) {

                var axisValue = ($scope.chartMaxValue / 4) * i;

                $scope.chartAxisLabels.push(
                    "₹" + Math.round(axisValue).toLocaleString("en-IN")
                );
            }
        };

        // ---------------------------------
        // 7. RECENT ORDERS SEARCH
        // ---------------------------------

        $scope.orderSearch = "";

        // ---------------------------------
        // 8. LOGOUT
        // ---------------------------------

        $scope.logout = function () {

            UserService.logout();
            $location.path("/login");

        };

        // ---------------------------------
        // 9. INITIAL LOAD
        // ---------------------------------

        $scope.loadDashboardData();

    }
]);
