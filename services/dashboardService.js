
/* =========================================
   DJUBO POS - DASHBOARD SERVICE
   DJANGO REST API
========================================= */

app.factory("DashboardService", [
    "$http",
    "API_CONFIG",

    function ($http, API_CONFIG) {

        var API_URL =
            API_CONFIG.DJANGO_API_BASE_URL + "/dashboard/";

        function loadDashboardData() {

            return $http.get(API_URL)
                .then(function (response) {
                    return response.data;
                })
                .catch(function (error) {

                    console.error(
                        "Unable to load dashboard data:",
                        error
                    );

                    return Promise.reject(error);
                });
        }

        return {
            loadDashboardData: loadDashboardData
        };
    }
]);
