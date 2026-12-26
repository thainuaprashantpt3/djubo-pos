
/* =========================================
   DJUBO POS - KITCHEN CONTROLLER
========================================= */

app.controller("KitchenController", [
    "$scope",
    "$window",
    "UserService",
    "KitchenService",

    function (
        $scope,
        $window,
        UserService,
        KitchenService
    ) {

        // =========================================
        // 1. INITIAL DATA
        // =========================================

        $scope.currentDate = new Date();

        $scope.kitchenOrders = [];

        $scope.kitchenSearch = "";

        $scope.activeKitchenFilter = "all";

        $scope.isLoading = false;

        $scope.kitchenStats = {
            newOrders: 0,
            preparing: 0,
            ready: 0,
            completed: 0
        };


        // =========================================
        // 2. GET CURRENT USER
        // =========================================

        var currentUser = UserService.getCurrentUser();


        // =========================================
        // 3. CALCULATE KITCHEN STATISTICS
        // =========================================

        function calculateKitchenStats() {

            var stats = {
                newOrders: 0,
                preparing: 0,
                ready: 0,
                completed: 0
            };

            $scope.kitchenOrders.forEach(function (order) {

                switch (order.status) {

                    case "new":
                        stats.newOrders++;
                        break;

                    case "preparing":
                        stats.preparing++;
                        break;

                    case "ready":
                        stats.ready++;
                        break;

                    case "completed":
                        stats.completed++;
                        break;

                }

            });

            $scope.kitchenStats = stats;

        }


        // =========================================
        // 4. LOAD KITCHEN ORDERS
        // =========================================

        $scope.loadKitchenOrders = function () {

            $scope.isLoading = true;

            KitchenService.getKitchenOrders()

                .then(function (orders) {

                    $scope.kitchenOrders = orders.map(
                        function (order) {

                            // Kitchen UI uses lowercase statuses.
                            order.status = order.kitchenStatus;

                            return order;

                        }
                    );

                    calculateKitchenStats();

                })

                .catch(function (error) {

                    console.error(
                        "Kitchen orders loading failed:",
                        error
                    );

                    $window.alert(
                        error.apiMessage ||
                        "Unable to load kitchen orders. Please check JSON Server."
                    );

                })

                .finally(function () {

                    $scope.isLoading = false;

                });

        };


        // =========================================
        // 5. SET KITCHEN FILTER
        // =========================================

        $scope.setKitchenFilter = function (filter) {

            $scope.activeKitchenFilter = filter;

        };


        // =========================================
        // 6. UPDATE ORDER STATUS
        // =========================================

        $scope.updateKitchenOrderStatus = function (
            order,
            newStatus
        ) {

            if (!order || !order.id) {

                $window.alert("Invalid order details.");

                return;

            }

            if (!currentUser || currentUser.role !== "admin") {

                $window.alert(
                    "Only administrators can update kitchen orders."
                );

                return;

            }

            var statusFlow = {
                "new": "preparing",
                "preparing": "ready",
                "ready": "completed"
            };

            if (statusFlow[order.status] !== newStatus) {

                $window.alert(
                    "Invalid order status transition."
                );

                return;

            }

            var previousStatus = order.status;

            // Prevent repeated clicks during API request.
            order.isUpdating = true;

            KitchenService.updateKitchenOrderStatus(
                order.id,
                newStatus,
                currentUser
            )

                .then(function (updatedOrder) {

                    // Update UI only after successful API response.
                    order.status = newStatus;

                    order.isUpdating = false;

                    calculateKitchenStats();

                })

                .catch(function (error) {

                    order.status = previousStatus;

                    order.isUpdating = false;

                    console.error(
                        "Kitchen status update failed:",
                        error
                    );

                    $window.alert(
                        error.apiMessage ||
                        "Unable to update order status. Please try again."
                    );

                });

        };


        // =========================================
        // 7. INITIALIZE KITCHEN PAGE
        // =========================================

        $scope.loadKitchenOrders();


    }

]);
