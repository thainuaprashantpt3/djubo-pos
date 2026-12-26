
/* =========================================
   DJUBO POS - KITCHEN SERVICE
   Existing OrderService Integration
========================================= */

app.factory("KitchenService", [
    "$q",
    "OrderService",

    function ($q, OrderService) {

        // =========================================
        // 1. MAP ORDER STATUS FOR KITCHEN
        // =========================================

        function getKitchenStatus(status) {

            var statusMap = {
                "Pending": "new",
                "Preparing": "preparing",
                "Ready": "ready",
                "Completed": "completed"
            };

            return statusMap[status] || null;
        }


        // =========================================
        // 2. FORMAT ORDER FOR KITCHEN UI
        // =========================================

        function formatKitchenOrder(order) {

            var kitchenStatus = getKitchenStatus(order.status);

            // Ignore unsupported statuses such as Cancelled.
            if (!kitchenStatus) {
                return null;
            }

            return angular.extend({}, order, {

                kitchenStatus: kitchenStatus,

                // Keep original order type.
                orderType: order.type || "Unknown",

                // Existing OrderService uses "table".
                tableNumber: order.table || null,

                // Room Service support will be added
                // when the order creation flow supports it.
                roomNumber: order.roomNumber || null,

                // Keep item details compatible with Kitchen UI.
                items: (Array.isArray(order.items) ? order.items : [])
                    .map(function (item) {

                        return angular.extend({}, item, {
                            specialInstructions:
                                item.specialInstructions ||
                                item.instructions ||
                                ""
                        });

                    })

            });

        }


        // =========================================
        // 3. GET KITCHEN ORDERS
        // =========================================

        function getKitchenOrders() {

            return OrderService.getAllOrders()

                .then(function (orders) {

                    if (!Array.isArray(orders)) {
                        throw new Error(
                            "Invalid kitchen orders received."
                        );
                    }

                    return orders

                        .map(formatKitchenOrder)

                        .filter(function (order) {
                            return order !== null;
                        })

                        .sort(function (a, b) {
                            return new Date(b.createdAt) -
                                new Date(a.createdAt);
                        });

                })

                .catch(function (error) {

                    console.error(
                        "Kitchen orders loading error:",
                        error
                    );

                    return $q.reject(error);

                });

        }


        // =========================================
        // 4. UPDATE KITCHEN ORDER STATUS
        // =========================================

        function updateKitchenOrderStatus(
            orderId,
            kitchenStatus,
            currentUser
        ) {

            if (!orderId || !kitchenStatus) {

                return $q.reject({
                    apiMessage: "Order ID and status are required."
                });

            }

            var statusMap = {
                "new": "Pending",
                "preparing": "Preparing",
                "ready": "Ready",
                "completed": "Completed"
            };

            var actualStatus = statusMap[kitchenStatus];

            if (!actualStatus) {

                return $q.reject({
                    apiMessage: "Invalid kitchen order status."
                });

            }

            return OrderService.updateOrderStatus(
                orderId,
                actualStatus,
                currentUser,
                "Kitchen order status updated."
            );

        }


        // =========================================
        // 5. SERVICE METHODS
        // =========================================

        return {

            getKitchenOrders: getKitchenOrders,

            updateKitchenOrderStatus:
                updateKitchenOrderStatus

        };

    }

]);
