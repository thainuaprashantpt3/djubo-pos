
/* =========================================
   DJUBO POS - ORDER SERVICE
   DJANGO REST API
========================================= */

app.factory("OrderService", [
    "$http",
    "$q",
    "API_CONFIG",

    function ($http, $q, API_CONFIG) {

        var API_URL =
            API_CONFIG.DJANGO_API_BASE_URL +
            API_CONFIG.ENDPOINTS.ORDERS + "/";


        // =========================================
        // 1. VALIDATE CART
        // =========================================

        function validateCart(cartItems, currentUser) {

            if (!Array.isArray(cartItems) || cartItems.length === 0) {
                return "Cart is empty.";
            }

            if (!currentUser) {
                return "User is not logged in. Please login again.";
            }

            var validItems = cartItems.every(function (item) {

                return item &&
                    Number.isInteger(Number(item.id)) &&
                    Number(item.id) > 0 &&
                    item.name &&
                    Number.isFinite(Number(item.price)) &&
                    Number(item.price) >= 0 &&
                    Number.isInteger(Number(item.quantity)) &&
                    Number(item.quantity) > 0;

            });

            if (!validItems) {
                return "Some cart items have invalid details.";
            }

            return null;
        }


        // =========================================
        // 2. GET ALL ORDERS
        // =========================================

        function getAllOrders() {

            return $http.get(API_URL)

                .then(function (response) {

                    if (!Array.isArray(response.data)) {
                        throw new Error("Invalid orders data received.");
                    }

                    return response.data;

                });

        }


        // =========================================
        // 3. GET ORDER BY ID
        // =========================================

        function getOrderById(orderId) {

            if (!orderId) {
                return $q.reject({
                    apiMessage: "Order ID is required."
                });
            }

            return $http.get(
                API_URL + encodeURIComponent(orderId) + "/"
            )

                .then(function (response) {

                    return response.data;

                });

        }


        // =========================================
        // 4. CREATE NEW ORDER
        // =========================================

        function createOrder(cartItems, currentUser, checkoutData) {

            // Validate cart
            var validationError = validateCart(cartItems, currentUser);

            if (validationError) {

                return $q.reject({
                    apiMessage: validationError
                });

            }

            checkoutData = checkoutData || {};


            // Validate order type
            var validOrderTypes = [
                "Dine In",
                "Takeaway",
                "Delivery"
            ];

            if (validOrderTypes.indexOf(checkoutData.type) === -1) {

                return $q.reject({
                    apiMessage: "Please select a valid order type."
                });

            }


            // Validate table
            if (checkoutData.type === "Dine In") {

                if (
                    !checkoutData.table ||
                    !checkoutData.table.id
                ) {

                    return $q.reject({
                        apiMessage: "Please select a valid table."
                    });

                }

            }


            // Validate customer details
            var customerName = String(
                checkoutData.customer || ""
            ).trim();

            var customerPhone = String(
                checkoutData.phone || ""
            ).trim();

            if (!customerName) {

                return $q.reject({
                    apiMessage: "Customer name is required."
                });

            }

            if (!/^[0-9]{10}$/.test(customerPhone)) {

                return $q.reject({
                    apiMessage: "Please enter a valid 10-digit phone number."
                });

            }


            // Validate delivery address
            var deliveryAddress = String(
                checkoutData.deliveryAddress || ""
            ).trim();

            if (
                checkoutData.type === "Delivery" &&
                !deliveryAddress
            ) {

                return $q.reject({
                    apiMessage: "Delivery address is required."
                });

            }


            // Validate payment method
            var validPaymentMethods = ["Cash", "UPI"];

            if (
                validPaymentMethods.indexOf(
                    checkoutData.paymentMethod
                ) === -1
            ) {

                return $q.reject({
                    apiMessage: "Please select a payment method."
                });

            }


            // Prepare Django order data
            var orderData = {

                items: cartItems.map(function (item) {

                    return {
                        menuItemId: Number(item.id),
                        quantity: Number(item.quantity)
                    };

                }),

                type: checkoutData.type,

                tableId: checkoutData.type === "Dine In"
                    ? Number(checkoutData.table.id)
                    : null,

                paymentMethod: checkoutData.paymentMethod,

                customer: customerName,

                phone: customerPhone,

                deliveryAddress:
                    checkoutData.type === "Delivery"
                        ? deliveryAddress
                        : ""

            };


            // Save order to Django
            return $http.post(API_URL, orderData)

                .then(function (response) {

                    // CheckoutController expects:
                    // result.success
                    // result.message
                    // result.order

                    return response.data;

                });

        }


        // =========================================
        // 5. UPDATE ORDER
        // =========================================

        function updateOrder(orderId, orderData, currentUser) {

            if (!orderId || !orderData) {
                return $q.reject({
                    apiMessage: "Order ID and update data are required."
                });
            }

            if (!currentUser || currentUser.role !== "admin") {
                return $q.reject({
                    apiMessage: "Only admin can update orders."
                });
            }

            var updateData = {};

            if (orderData.status) {

                updateData.status = orderData.status;
                updateData.note = "Order status updated.";

            }

            if (orderData.payment) {
                updateData.payment = orderData.payment;
            }

            if (!Object.keys(updateData).length) {
                return $q.reject({
                    apiMessage: "No valid order fields to update."
                });
            }

            return $http.patch(
                API_URL + encodeURIComponent(orderId) + "/",
                updateData
            )

                .then(function (response) {

                    return response.data;

                });

        }


        // =========================================
        // 6. UPDATE ORDER STATUS
        // =========================================

        function updateOrderStatus(
            orderId,
            status,
            currentUser,
            note
        ) {

            if (!orderId || !status) {
                return $q.reject({
                    apiMessage: "Order ID and status are required."
                });
            }

            if (!currentUser || currentUser.role !== "admin") {
                return $q.reject({
                    apiMessage: "Only admin can update order status."
                });
            }

            var updateData = {
                status: status,
                note: note || "Order status updated."
            };

            // Django manages status history and timestamps.
            return $http.patch(
                API_URL + encodeURIComponent(orderId) + "/",
                updateData
            )

                .then(function (response) {

                    return response.data;

                });

        }


        // =========================================
        // 7. CANCEL USER ORDER
        // =========================================

        function cancelOrder(orderId, currentUser) {

            if (!orderId || !currentUser) {
                return $q.reject({
                    apiMessage: "Order ID and user details are required."
                });
            }

            if (currentUser.role !== "user") {
                return $q.reject({
                    apiMessage: "Only users can cancel their orders."
                });
            }

            return getOrderById(orderId)

                .then(function (existingOrder) {

                    var orderEmail = String(
                        existingOrder.createdBy &&
                        existingOrder.createdBy.email
                            ? existingOrder.createdBy.email
                            : ""
                    ).toLowerCase().trim();

                    var userEmail = String(
                        currentUser.email || ""
                    ).toLowerCase().trim();

                    if (!userEmail || orderEmail !== userEmail) {

                        return $q.reject({
                            apiMessage: "You cannot cancel another user's order."
                        });

                    }

                    if (existingOrder.status !== "Pending") {

                        return $q.reject({
                            apiMessage: "Only Pending orders can be cancelled."
                        });

                    }

                    return $http.patch(
                        API_URL + encodeURIComponent(orderId) + "/",
                        {
                            status: "Cancelled",
                            note: "Order cancelled by customer."
                        }
                    );

                })

                .then(function (response) {

                    return {
                        success: true,
                        message: response.data.message,
                        order: response.data,
                        tableReleased: response.data.tableReleased,
                        tableMessage: response.data.tableMessage
                    };

                });

        }


        // =========================================
        // 8. DELETE ORDER
        // =========================================

        function deleteOrder(orderId) {

            if (!orderId) {
                return $q.reject({
                    apiMessage: "Order ID is required."
                });
            }

            return $http.delete(
                API_URL + encodeURIComponent(orderId) + "/"
            )

                .then(function () {

                    return {
                        success: true,
                        message: "Order deleted successfully."
                    };

                });

        }


        // =========================================
        // 9. SERVICE METHODS
        // =========================================

        return {

            getAllOrders: getAllOrders,
            getOrderById: getOrderById,
            createOrder: createOrder,
            updateOrder: updateOrder,
            updateOrderStatus: updateOrderStatus,
            cancelOrder: cancelOrder,
            deleteOrder: deleteOrder

        };

    }

]);
