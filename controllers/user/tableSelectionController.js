
/* =========================================
   DJUBO POS - TABLE SELECTION CONTROLLER
========================================= */

app.controller("TableSelectionController", [
    "$scope",
    "$location",
    "$window",
    "UserService",
    "TableService",

    function ($scope, $location, $window, UserService, TableService) {

        // ==========================================
        // 1. INITIALIZE
        // ==========================================

        $scope.availableTables = [];
        $scope.occupiedTables = [];
        $scope.reservedTables = [];
        $scope.cleaningTables = [];

        $scope.isLoading = false;
        $scope.isSelecting = false;
        $scope.errorMessage = "";
        $scope.successMessage = "";

        // ==========================================
        // 2. CHECK USER SESSION
        // ==========================================

        var currentUser = UserService.getCurrentUser();

        if (!currentUser) {
            $location.path("/login");
            return;
        }

        if (currentUser.role !== "user") {

            if (currentUser.role === "admin") {
                $location.path("/dashboard");
            } else {
                UserService.logout();
                $location.path("/login");
            }

            return;
        }

        // ==========================================
        // 3. LOAD TABLES FROM JSON SERVER
        // ==========================================

        $scope.loadTables = function () {

            $scope.isLoading = true;
            $scope.errorMessage = "";

            TableService.getAllTables()

                .then(function (tables) {

                    $scope.availableTables = [];
                    $scope.occupiedTables = [];
                    $scope.reservedTables = [];
                    $scope.cleaningTables = [];

                    tables.forEach(function (table) {

                        if (table.status === "Available") {
                            $scope.availableTables.push(table);
                        }

                        else if (table.status === "Occupied") {
                            $scope.occupiedTables.push(table);
                        }

                        else if (table.status === "Reserved") {
                            $scope.reservedTables.push(table);
                        }

                        else if (table.status === "Cleaning") {
                            $scope.cleaningTables.push(table);
                        }

                    });

                })

                .catch(function (error) {

                    $scope.errorMessage =
                        error.apiMessage ||
                        "Unable to load tables. Please try again.";

                })

                .finally(function () {
                    $scope.isLoading = false;
                });
        };


$scope.selectTable = function (table) {

    if (!table || !table.id) {
        $scope.errorMessage = "Invalid table selected.";
        return;
    }

    if ($scope.isSelecting) {
        return;
    }

    $scope.isSelecting = true;
    $scope.errorMessage = "";
    $scope.successMessage = "";

    // Verify availability from JSON Server
    TableService.selectAvailableTable(table.id)

        .then(function (availableTable) {

            // Save selected table in current browser session
            var selectedTable = {
                id: availableTable.id,
                tableNumber: availableTable.tableNumber,
                capacity: availableTable.capacity
            };

            $window.sessionStorage.setItem(
                "djuboSelectedTable",
                JSON.stringify(selectedTable)
            );

            // Redirect to Menu page
            $location.path("/menu");

        })

        .catch(function (error) {

            $scope.errorMessage =
                error.apiMessage ||
                "Unable to select table. Please try again.";

            // Reload latest table status
            $scope.loadTables();

        })

        .finally(function () {
            $scope.isSelecting = false;
        });
};


        // ==========================================
        // 5. INITIAL LOAD
        // ==========================================

        $scope.loadTables();

    }
]);
