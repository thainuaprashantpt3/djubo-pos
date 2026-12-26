
/* =========================================
   DJUBO POS - ORDERS CONTROLLER
   JSON SERVER + HANDSONTABLE + MOMENT JS
========================================= */

app.controller("OrdersController", [
    "$scope",

    "$location",
    "UserService",
    "OrderService",

    function ($scope, $location, UserService, OrderService) {

        // ==========================================
        // 1. CHECK LOGIN AND USER ROLE
        // ==========================================

        var currentUser = UserService.getCurrentUser();

        if (!currentUser) {
            $location.path("/login");
            return;
        }

        $scope.currentUser = currentUser;

        $scope.isAdmin = currentUser.role === "admin";
        $scope.isStaff = currentUser.role === "user";


        // ==========================================
        // 2. INITIALIZE SCOPE VARIABLES
        // ==========================================

        $scope.orders = [];

        $scope.searchText = "";
        $scope.statusFilter = "all";
        $scope.typeFilter = "all";

        $scope.selectedOrder = null;

        $scope.currentPage = 1;
        $scope.pageSize = 5;


        // ==========================================
        // 3. FORMAT ORDER DATA
        // ==========================================

        function formatOrder(order) {

            var orderItems = Array.isArray(order.items)
                ? order.items
                : [];

            var totalItems = orderItems.reduce(function (total, item) {
                return total + Number(item.quantity || 0);
            }, 0);

            if (order.itemCount !== undefined) {
                totalItems = Number(order.itemCount);
            }



            var createdAt = order.createdAt || "";

            var orderDate = "-";
            var orderTime = "-";

            // Format date and time using Moment.js
            if (createdAt && moment(createdAt).isValid()) {

                orderDate = moment(createdAt).format("DD-MM-YYYY");

                orderTime = moment(createdAt).format("hh:mm A");
            }

            return {

                id: order.id,

                customer: order.customer ||
                    (order.createdBy
                        ? order.createdBy.name
                        : "Customer"),

                createdByEmail: order.createdBy && order.createdBy.email
    ? order.createdBy.email
    : "",

                phone: order.phone || "-",

                deliveryAddress: order.deliveryAddress || "",

                type: order.type || "Takeaway",

                table: order.table || "-",

                // Display count separately.
                // Preserve actual ordered items in orderItems.
                items: totalItems,
                itemCount: totalItems,
                orderItems: orderItems,

                amount: Number(
                    order.amount !== undefined
                        ? order.amount
                        : order.total || 0
                ),

                // Payment method selected by customer
paymentMethod: order.paymentMethod || "Not specified",

// Actual payment status
payment: order.payment || "Unpaid",

                status: order.status || "Pending",

                createdAt: createdAt,

                statusHistory: Array.isArray(order.statusHistory)
    ? order.statusHistory
    : [],

                updatedAt: order.updatedAt || "",

                completedAt: order.completedAt || "",

                orderDate: orderDate,

                orderTime: orderTime

            };
        }


        // ==========================================
        // 4. UPDATE ORDER STATISTICS
        // ==========================================

        function updateOrderStats() {

            $scope.orderStats = {

                total: $scope.orders.length,

                pending: $scope.orders.filter(function (order) {
                    return order.status === "Pending";
                }).length,

                preparing: $scope.orders.filter(function (order) {
                    return order.status === "Preparing";
                }).length,

                completed: $scope.orders.filter(function (order) {
                    return order.status === "Completed";
                }).length

            };
        }

        $scope.updateOrderStats = updateOrderStats;



// 6.  LOAD ORDERS FROM DJANGO API
// ==========================================

$scope.refreshOrders = function () {

    OrderService.getAllOrders()

        .then(function (response) {

            if (!Array.isArray(response)) {
                throw new Error("Invalid orders data received.");
            }

            var filteredOrders = response;

            // User can see only their own orders
            if ($scope.isStaff) {

                var userEmail = String(
                    currentUser.email || ""
                ).toLowerCase().trim();

                filteredOrders = response.filter(function (order) {

                    var orderEmail = String(
                        order.createdBy && order.createdBy.email
                            ? order.createdBy.email
                            : ""
                    ).toLowerCase().trim();

                    return orderEmail === userEmail;
                });
            }

            // Admin gets all orders
            $scope.orders = filteredOrders.map(function (order) {
                return formatOrder(order);
            });

            // Reset page if current page is out of range
            var totalPages = Math.ceil(
                $scope.getFilteredOrders().length / $scope.pageSize
            );

            if ($scope.currentPage > totalPages) {
                $scope.currentPage = Math.max(1, totalPages);
            }

            updateOrderStats();


        })

        .catch(function (error) {

            console.error(
    "Unable to load orders from Django API:",
    error
);

alert(
    error.apiMessage ||
    "Unable to load orders. Please check the Django API."
);

        });

};


        // ==========================================
        // 7. SEARCH AND FILTER
        // ==========================================

        $scope.orderFilter = function (order) {

            var search = String(
                $scope.searchText || ""
            ).toLowerCase().trim();

            var orderId = String(
                order.id || ""
            ).toLowerCase();

            var customer = String(
                order.customer || ""
            ).toLowerCase();

            var matchesSearch =
                orderId.indexOf(search) !== -1 ||
                customer.indexOf(search) !== -1;


            var selectedStatus = String(
                $scope.statusFilter || "all"
            ).toLowerCase();

            var orderStatus = String(
                order.status || ""
            ).toLowerCase();

            var matchesStatus =
                selectedStatus === "all" ||
                orderStatus === selectedStatus;


            var selectedType = String(
                $scope.typeFilter || "all"
            ).toLowerCase();

            var orderType = String(
                order.type || ""
            ).toLowerCase();

            var matchesType =
                selectedType === "all" ||
                orderType === selectedType;


            return matchesSearch && matchesStatus && matchesType;
        };


        // ==========================================
        // 8. PAGINATION
        // ==========================================

$scope.getFilteredOrders = function () {

    return $scope.orders
        .filter(function (order) {
            return $scope.orderFilter(order);
        })
        .sort(function (a, b) {
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

};


        $scope.getTotalPages = function () {

            return Math.ceil(
                $scope.getFilteredOrders().length / $scope.pageSize
            );

        };


        $scope.setPage = function (page) {

            var totalPages = $scope.getTotalPages();

            if (page >= 1 && page <= totalPages) {
                $scope.currentPage = page;
            }

        };


        $scope.previousPage = function () {
            $scope.setPage($scope.currentPage - 1);
        };


        $scope.nextPage = function () {
            $scope.setPage($scope.currentPage + 1);
        };


        $scope.getPageNumbers = function () {

            var totalPages = $scope.getTotalPages();

            var pages = [];

            for (var i = 1; i <= totalPages; i++) {
                pages.push(i);
            }

            return pages;

        };


        $scope.getStartRecord = function () {

            if ($scope.getFilteredOrders().length === 0) {
                return 0;
            }

            return (
                ($scope.currentPage - 1) * $scope.pageSize
            ) + 1;

        };


        $scope.getEndRecord = function () {

            return Math.min(
                $scope.currentPage * $scope.pageSize,
                $scope.getFilteredOrders().length
            );

        };


        // ==========================================
// 9. USER ORDER CANCELLATION
// ==========================================

// Check whether user can cancel this order
$scope.canCancelOrder = function (order) {

    if (!$scope.isStaff || !order) {
        return false;
    }

    var currentEmail = String(
        currentUser.email || ""
    ).toLowerCase().trim();

    var orderEmail = String(
        order.createdByEmail || ""
    ).toLowerCase().trim();

    return (
        currentEmail === orderEmail &&
        order.status === "Pending"
    );

};



// Cancel pending order

/* =========================================
   ORDER CANCELLATION - RESPONSIVE MODALS
========================================= */

// Modal states
$scope.showCancelConfirmation = false;
$scope.cancelConfirmationOrder = null;

$scope.showOrderAlert = false;
$scope.orderAlertMessage = "";
$scope.orderAlertType = "success";


// Show custom alert modal
$scope.openOrderAlert = function (message, type) {

    $scope.orderAlertMessage = message;
    $scope.orderAlertType = type || "success";

    $scope.showOrderAlert = true;
};


// Close custom alert modal
$scope.closeOrderAlert = function () {

    $scope.showOrderAlert = false;
    $scope.orderAlertMessage = "";

};


// Open cancellation confirmation modal
$scope.cancelOrder = function (order) {

    if (!$scope.canCancelOrder(order)) {

        $scope.openOrderAlert(
            "This order cannot be cancelled.",
            "error"
        );

        return;
    }

    $scope.cancelConfirmationOrder = order;
    $scope.showCancelConfirmation = true;

};


// Close cancellation confirmation modal
$scope.closeCancelConfirmation = function () {

    $scope.showCancelConfirmation = false;
    $scope.cancelConfirmationOrder = null;

};


// Confirm and perform cancellation
$scope.confirmCancelOrder = function () {

    var order = $scope.cancelConfirmationOrder;

    if (!order) {
        return;
    }

    // Close confirmation modal
    $scope.closeCancelConfirmation();

    OrderService.cancelOrder(
        order.id,
        currentUser
    )

    .then(function (response) {

        var successMessage =
            response.message ||
            "Order cancelled successfully.";

        if (response.tableMessage) {

            successMessage += "\n\n" +
                response.tableMessage;

        }

        // Show success modal
        $scope.openOrderAlert(
            successMessage,
            "success"
        );

        // Refresh latest order data
        $scope.refreshOrders();

        // Close details modal if same order is open
        if (
            $scope.selectedOrder &&
            $scope.selectedOrder.id === order.id
        ) {

            $scope.selectedOrder = null;

        }

    })

    .catch(function (error) {

        console.error(
            "Unable to cancel order:",
            error
        );

        $scope.openOrderAlert(
            error.apiMessage ||
            "Unable to cancel order. Please try again.",
            "error"
        );

    });

};




        // ==========================================
        // 9. VIEW ORDER DETAILS
        // ==========================================

        $scope.viewOrder = function (order) {

            $scope.selectedOrder = order;

        };


        $scope.closeOrderDetails = function () {

            $scope.selectedOrder = null;

        };


        // ==========================================
        // 10. INITIAL LOAD
        // ==========================================

        $scope.refreshOrders();



    }
]);
