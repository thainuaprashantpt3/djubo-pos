
/* =========================================
   DJUBO POS - ADMIN TABLES CONTROLLER
   TABLE CRUD + ERROR HANDLING
========================================= */

app.controller("TablesController", [
    "$scope",
    "$window",
    "$timeout",
    "UserService",
    "TableService",

    function (
        $scope,
        $window,
        $timeout,
        UserService,
        TableService
    ) {

        // =========================================
        // 1. INITIALIZATION
        // =========================================

        var currentUser = UserService.getCurrentUser();

        if (!currentUser || currentUser.role !== "admin") {
            $window.location.href = "#!/login";
            return;
        }

        $scope.tables = [];

        $scope.loading = false;
        $scope.saving = false;
        $scope.deleting = false;

        $scope.errorMessage = "";
        $scope.successMessage = "";

        $scope.isEditing = false;
        $scope.selectedTableId = null;

        $scope.tableForm = {
            tableNumber: "",
            capacity: 2,
            status: "Available"
        };


        // =========================================
        // 2. STATUS COUNTS
        // =========================================

        $scope.tableStats = {
            total: 0,
            available: 0,
            occupied: 0,
            reserved: 0,
            cleaning: 0
        };


        function updateTableStats() {

            $scope.tableStats.total = $scope.tables.length;

            $scope.tableStats.available = 0;
            $scope.tableStats.occupied = 0;
            $scope.tableStats.reserved = 0;
            $scope.tableStats.cleaning = 0;

            $scope.tables.forEach(function (table) {

                switch (table.status) {

                    case "Available":
                        $scope.tableStats.available++;
                        break;

                    case "Occupied":
                        $scope.tableStats.occupied++;
                        break;

                    case "Reserved":
                        $scope.tableStats.reserved++;
                        break;

                    case "Cleaning":
                        $scope.tableStats.cleaning++;
                        break;

                }

            });

        }


        // =========================================
        // 3. MESSAGE HANDLING
        // =========================================

        function showError(error, fallbackMessage) {

            $scope.errorMessage =
                (error && error.apiMessage) ||
                fallbackMessage ||
                "Something went wrong. Please try again.";

            $scope.successMessage = "";

        }


        function showSuccess(message) {

            $scope.successMessage = message;
            $scope.errorMessage = "";

            $timeout(function () {

                $scope.successMessage = "";

            }, 3000);

        }


        function clearMessages() {

            $scope.errorMessage = "";
            $scope.successMessage = "";

        }


        // =========================================
        // 4. RESET FORM
        // =========================================

        $scope.resetTableForm = function () {

            $scope.tableForm = {
                tableNumber: "",
                capacity: 2,
                status: "Available"
            };

            $scope.isEditing = false;
            $scope.selectedTableId = null;

             $scope.showTableForm = false;


        };


        // =========================================
        // 5. LOAD ALL TABLES
        // =========================================

        $scope.loadTables = function () {

            $scope.loading = true;

            clearMessages();

            return TableService.getAllTables()

                .then(function (tables) {

                    $scope.tables = tables;

                    updateTableStats();

                })

                .catch(function (error) {

                    showError(
                        error,
                        "Unable to load tables."
                    );

                })

                .finally(function () {

                    $scope.loading = false;

                });

        };


        // =========================================
        // 6. ADD TABLE
        // =========================================

        $scope.addTable = function () {

            if ($scope.saving) {
                return;
            }

            clearMessages();

            $scope.saving = true;

            var tableData = angular.copy($scope.tableForm);

            return TableService.addTable(tableData)

                .then(function (newTable) {

                    $scope.tables.push(newTable);

                    updateTableStats();

                    $scope.resetTableForm();

                    showSuccess(
                        "New table added successfully."
                    );

                })

                .catch(function (error) {

                    showError(
                        error,
                        "Unable to add table."
                    );

                })

                .finally(function () {

                    $scope.saving = false;

                });

        };


        // =========================================
        // 7. SELECT TABLE FOR EDITING
        // =========================================

        $scope.editTable = function (table) {

            $scope.showTableForm = true;

            if (!table) {
                return;
            }

            clearMessages();

            $scope.isEditing = true;

             $scope.showTableForm = true;

            $scope.selectedTableId = table.id;

            $scope.tableForm = {

                tableNumber: table.tableNumber,

                capacity: Number(table.capacity),

                status: table.status

            };

        };


        // =========================================
        // 8. UPDATE TABLE
        // =========================================

        $scope.updateTable = function () {

            if (!$scope.selectedTableId || $scope.saving) {
                return;
            }

            clearMessages();

            $scope.saving = true;

            var tableId = $scope.selectedTableId;

            var tableData = angular.copy($scope.tableForm);

            return TableService.updateTable(
                tableId,
                tableData
            )

                .then(function (updatedTable) {

                    var index = $scope.tables.findIndex(
                        function (table) {
                            return String(table.id) === String(tableId);
                        }
                    );

                    if (index !== -1) {

                        $scope.tables[index] = updatedTable;

                    }

                    updateTableStats();

                    $scope.resetTableForm();

                    showSuccess(
                        "Table updated successfully."
                    );

                })

                .catch(function (error) {

                    showError(
                        error,
                        "Unable to update table."
                    );

                })

                .finally(function () {

                    $scope.saving = false;

                });

        };


        // =========================================
        // 9. UPDATE TABLE STATUS
        // =========================================

        $scope.changeTableStatus = function (table, newStatus) {

            if (!table || !table.id) {
                return;
            }

            if ($scope.saving) {
                return;
            }

            if (
                ["Available", "Occupied", "Reserved", "Cleaning"]
                    .indexOf(newStatus) === -1
            ) {
                showError(
                    null,
                    "Invalid table status."
                );
                return;
            }

            // Occupied table cannot be made Available
            // directly from Admin table management.
            // Use Staff release / order workflow.

            if (
                table.status === "Occupied" &&
                newStatus === "Available"
            ) {

                showError(
                    null,
                    "Release the occupied table through the Staff workflow."
                );

                return;
            }

            if (
                table.status === "Reserved" &&
                newStatus === "Available"
            ) {

                showError(
                    null,
                    "Cancel the reservation before making this table available."
                );

                return;
            }

            var confirmed = $window.confirm(
                "Are you sure you want to change this table status?"
            );

            if (!confirmed) {
                return;
            }

            $scope.saving = true;

            clearMessages();

            return TableService.updateTableStatus(
                table.id,
                newStatus
            )

                .then(function (updatedTable) {

                    var index = $scope.tables.findIndex(
                        function (item) {
                            return String(item.id) === String(table.id);
                        }
                    );

                    if (index !== -1) {

                        $scope.tables[index] = updatedTable;

                    }

                    updateTableStats();

                    showSuccess(
                        "Table status updated successfully."
                    );

                })

                .catch(function (error) {

                    showError(
                        error,
                        "Unable to update table status."
                    );

                })

                .finally(function () {

                    $scope.saving = false;

                });

        };


        // =========================================
        // 10. DELETE TABLE
        // =========================================

        $scope.deleteTable = function (table) {

            if (!table || !table.id || $scope.deleting) {
                return;
            }

var warningMessage = "";

if (table.status === "Occupied") {
    warningMessage =
        "\n\nWarning: This table is currently occupied. Check active orders before deleting.";
}

if (table.status === "Reserved") {
    warningMessage =
        "\n\nWarning: This table has a reservation. Check reservation records before deleting.";
}

if (table.status === "Cleaning") {
    warningMessage =
        "\n\nWarning: This table is currently under cleaning.";
}

            var confirmed = $window.confirm(
                "Are you sure you want to delete " +
                 table.tableNumber +
    "?" +
    warningMessage +
    "\n\nThis action cannot be undone."
);

            if (!confirmed) {
                return;
            }

            $scope.deleting = true;

            clearMessages();

            return TableService.deleteTable(table.id)

                .then(function () {

                    $scope.tables = $scope.tables.filter(
                        function (item) {
                            return String(item.id) !== String(table.id);
                        }
                    );

                    updateTableStats();

                    if (
                        String($scope.selectedTableId) === String(table.id)
                    ) {
                        $scope.resetTableForm();
                    }

                    showSuccess(
                        "Table deleted successfully."
                    );

                })

                .catch(function (error) {

                    showError(
                        error,
                        "Unable to delete table."
                    );

                })

                .finally(function () {

                    $scope.deleting = false;

                });

        };


        // =========================================
        // 11. INITIAL DATA LOAD
        // =========================================

        $scope.loadTables();

    }
]);
