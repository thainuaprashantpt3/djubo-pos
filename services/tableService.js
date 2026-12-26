
/* =========================================
   DJUBO POS - TABLE SERVICE
   JSON SERVER API + CRUD + ERROR HANDLING
========================================= */

app.factory("TableService", [
    "$http",
    "$q",
    "API_CONFIG",
    "UserService",

    function ($http, $q, API_CONFIG, UserService) {

        var ADMIN_API_URL =
    API_CONFIG.DJANGO_API_BASE_URL + "/tables/admin/";

var USER_API_URL =
    API_CONFIG.DJANGO_API_BASE_URL + "/tables/user/";

var SELECT_API_URL =
    API_CONFIG.DJANGO_API_BASE_URL + "/tables/select/";

var RELEASE_API_URL =
    API_CONFIG.DJANGO_API_BASE_URL + "/tables/release/";


function getTableListUrl() {

    var currentUser = UserService.getCurrentUser();

    if (currentUser && currentUser.role === "admin") {
        return ADMIN_API_URL;
    }

    return USER_API_URL;
}


        // =========================================
        // 1. COMMON ERROR HANDLER
        // =========================================

        function handleError(error) {

            var message = "Something went wrong. Please try again.";

            if (error && error.apiMessage) {
                message = error.apiMessage;

            } else if (error && error.status === 0) {
                message = "Unable to connect to server. Please check your connection.";

            } else if (error && error.status === 400) {
                message = "Invalid request. Please check the entered data.";

            } else if (error && error.status === 404) {
                message = "Requested table was not found.";

            } else if (error && error.status >= 500) {
                message = "Server error. Please try again later.";
            }

            var handledError = error || {};

            handledError.apiMessage = message;

            return $q.reject(handledError);
        }


        // =========================================
        // 2. VALID TABLE STATUSES
        // =========================================

        var VALID_STATUSES = [
            "Available",
            "Occupied",
            "Reserved",
            "Cleaning"
        ];


        // =========================================
        // 3. VALIDATE TABLE DATA
        // =========================================

        function validateTable(tableData) {

            if (
                !tableData ||
                typeof tableData !== "object" ||
                Array.isArray(tableData)
            ) {
                return "Invalid table data.";
            }

            if (
                !tableData.tableNumber ||
                !String(tableData.tableNumber).trim()
            ) {
                return "Table number is required.";
            }

            if (
                tableData.capacity === "" ||
                tableData.capacity === null ||
                tableData.capacity === undefined ||
                !Number.isInteger(Number(tableData.capacity)) ||
                Number(tableData.capacity) <= 0
            ) {
                return "Table capacity must be a positive whole number.";
            }

            if (
                VALID_STATUSES.indexOf(tableData.status) === -1
            ) {
                return "Invalid table status.";
            }

            return null;
        }


        // =========================================
        // 4. GET ALL TABLES
        // =========================================

        function getAllTables() {

           return $http.get(getTableListUrl())

                .then(function (response) {

                    if (!Array.isArray(response.data)) {

                        return $q.reject({
                            apiMessage: "Invalid table data received from server."
                        });

                    }

                    return response.data;

                })

                .catch(handleError);
        }


        // =========================================
        // 5. GET TABLE BY ID
        // =========================================

        function getTableById(tableId) {

            if (!tableId) {

                return $q.reject({
                    apiMessage: "Table ID is required."
                });

            }

            return $http.get(
                ADMIN_API_URL + encodeURIComponent(tableId) + "/"
            )

                .then(function (response) {

                    if (
                        !response.data ||
                        typeof response.data !== "object"
                    ) {

                        return $q.reject({
                            apiMessage: "Invalid table data received."
                        });

                    }

                    return response.data;

                })

                .catch(handleError);
        }


        // =========================================
        // 6. CHECK DUPLICATE TABLE NUMBER
        // =========================================

        function checkDuplicateTableNumber(
            tableNumber,
            excludeId
        ) {

            return getAllTables()

                .then(function (tables) {

                    var normalizedNumber = String(tableNumber)
                        .trim()
                        .toLowerCase();

                    return tables.some(function (table) {

                        return (
                            String(table.tableNumber)
                                .trim()
                                .toLowerCase() === normalizedNumber &&

                            String(table.id) !== String(excludeId || "")

                        );

                    });

                })

                .catch(handleError);
        }


        // =========================================
        // 7. ADD NEW TABLE
        // =========================================

        function addTable(tableData) {

            var newData = angular.copy(tableData || {});

            // Default status for new tables
            if (!newData.status) {
                newData.status = "Available";
            }

            var validationError = validateTable(newData);

            if (validationError) {

                return $q.reject({
                    apiMessage: validationError
                });

            }

            return checkDuplicateTableNumber(
                newData.tableNumber
            )

                .then(function (isDuplicate) {

                    if (isDuplicate) {

                        return $q.reject({
                            apiMessage: "This table number already exists."
                        });

                    }

                    var newTable = {

    tableNumber: String(
        newData.tableNumber
    ).trim(),

    capacity: Number(newData.capacity),

    status: newData.status

};

                    return $http.post(ADMIN_API_URL, newTable)

                        .then(function (response) {

                            return response.data;

                        });

                })

                .catch(handleError);
        }


        // =========================================
        // 8. UPDATE TABLE
        // =========================================

        function updateTable(tableId, tableData) {

            if (!tableId) {

                return $q.reject({
                    apiMessage: "Table ID is required."
                });

            }

            var updatedData = angular.copy(tableData || {});

            var validationError = validateTable(updatedData);

            if (validationError) {

                return $q.reject({
                    apiMessage: validationError
                });

            }

            return checkDuplicateTableNumber(
                updatedData.tableNumber,
                tableId
            )

                .then(function (isDuplicate) {

                    if (isDuplicate) {

                        return $q.reject({
                            apiMessage: "This table number already exists."
                        });

                    }

                    var payload = {

                        tableNumber: String(
                            updatedData.tableNumber
                        ).trim(),

                        capacity: Number(updatedData.capacity),

                        status: updatedData.status

                    };

                    return $http.patch(

                        ADMIN_API_URL + encodeURIComponent(tableId) + "/",

                        payload

                    ).then(function (response) {

                        return response.data;

                    });

                })

                .catch(handleError);
        }


        // =========================================
        // 9. UPDATE TABLE STATUS
        // =========================================

        function updateTableStatus(tableId, status) {

            if (!tableId) {

                return $q.reject({
                    apiMessage: "Table ID is required."
                });

            }

            if (VALID_STATUSES.indexOf(status) === -1) {

                return $q.reject({
                    apiMessage: "Invalid table status."
                });

            }

            return $http.patch(

                ADMIN_API_URL + encodeURIComponent(tableId) + "/",

                {
                    status: status
                }

            )

                .then(function (response) {

                    return response.data;

                })

                .catch(handleError);
        }




// ==========================================
// SELECT AVAILABLE TABLE
// Check availability only.
// Do NOT change table status here.
// ==========================================

// function selectAvailableTable(tableId) {
//
//     if (!tableId) {
//         return $q.reject({
//             apiMessage: "Table ID is required."
//         });
//     }
//
//     return getTableById(tableId)
//
//         .then(function (table) {
//
//             // Always verify the latest status from JSON Server
//             if (table.status !== "Available") {
//
//                 return $q.reject({
//                     apiMessage: "Sorry! This table is no longer available."
//                 });
//             }
//
//             // Return selected table without changing its status
//             return table;
//
//         })
//
//         .catch(handleError);
// }



function selectAvailableTable(tableId) {

    if (!tableId) {
        return $q.reject({
            apiMessage: "Table ID is required."
        });
    }

    return $http.post(
        SELECT_API_URL + encodeURIComponent(tableId) + "/",
        {}
    )

        .then(function (response) {

            if (
                !response.data ||
                !response.data.table
            ) {
                return $q.reject({
                    apiMessage: "Invalid reservation response received."
                });
            }

            return response.data.table;

        })

        .catch(handleError);
}


function releaseTableReservation(tableId) {

    if (!tableId) {
        return $q.reject({
            apiMessage: "Table ID is required."
        });
    }

    return $http.post(
        RELEASE_API_URL + encodeURIComponent(tableId) + "/",
        {}
    )

        .then(function (response) {
            return response.data;
        })

        .catch(handleError);
}


        // =========================================
        // 10. DELETE TABLE
        // =========================================

        function deleteTable(tableId) {

            if (!tableId) {

                return $q.reject({
                    apiMessage: "Table ID is required."
                });

            }

            return $http.delete(

                ADMIN_API_URL + encodeURIComponent(tableId) + "/"

            )

                .then(function () {

                    return {

                        success: true,

                        message: "Table deleted successfully."

                    };

                })

                .catch(handleError);
        }


        // =========================================
        // 11. SERVICE METHODS
        // =========================================

        return {

            getAllTables: getAllTables,

            getTableById: getTableById,

            checkDuplicateTableNumber: checkDuplicateTableNumber,

            addTable: addTable,

            updateTable: updateTable,

            updateTableStatus: updateTableStatus,

            selectAvailableTable: selectAvailableTable,
            releaseTableReservation: releaseTableReservation,

            deleteTable: deleteTable

        };

    }
]);
