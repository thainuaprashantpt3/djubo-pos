
/* =========================================
   DJUBO POS - STAFF DASHBOARD SERVICE
   ANGULARJS FACTORY
========================================= */

app.factory("StaffDashboardService", [
    "$http",

    function ($http) {

        // Load Staff Dashboard data from JSON
        function loadStaffDashboardData() {

            return $http.get("models/data/staffDashboardData.json")
                .then(function (response) {

                    return response.data;

                });

        }

        return {
            loadStaffDashboardData: loadStaffDashboardData
        };

    }
]);
