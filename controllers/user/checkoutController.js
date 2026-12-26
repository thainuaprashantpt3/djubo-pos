
/* =========================================
   DJUBO POS - CHECKOUT CONTROLLER
   DJANGO REST API + ERROR HANDLING
========================================= */

app.controller("CheckoutController", [
    "$scope",
    "$window",
    "$location",
    "$q",
    "UserService",
    "CartService",
    "OrderService",
    "TableService",

    function (
        $scope,
        $window,
        $location,
        $q,
        UserService,
        CartService,
        OrderService,
        TableService
    ) {

        // ==========================================
        // 1. INITIALIZE CONTROLLER
        // ==========================================

        var currentUser = UserService.getCurrentUser();

        // Get previously selected table from sessionStorage
        var selectedTableFromSession = null;

        try {
            var savedTable = $window.sessionStorage.getItem(
                "djuboSelectedTable"
            );

            if (savedTable) {
                selectedTableFromSession = JSON.parse(savedTable);
            }
        } catch (error) {
            console.error("Selected table reading error:", error);
            $window.sessionStorage.removeItem("djuboSelectedTable");
        }

        $scope.cart = [];
        $scope.cartTotal = 0;
        $scope.cartCount = 0;

        $scope.availableTables = [];

        $scope.isLoading = true;
        $scope.isCheckingOut = false;

        $scope.checkoutError = "";
        $scope.checkoutSuccess = "";

        $scope.checkoutData = {
            type: selectedTableFromSession ? "Dine In" : "Takeaway",
            table: null,
            customer: currentUser ? currentUser.name || "" : "",
            phone: currentUser ? currentUser.phone || "" : "",
            deliveryAddress: "",
            paymentMethod: "Cash"
        };


        // ==========================================
        // 2. CHECK LOGIN
        // ==========================================

        if (!currentUser || !currentUser.email) {

            $scope.isLoading = false;

            $window.alert("Please login to continue.");

            $location.path("/login");

            return;
        }


        // ==========================================
        // 3. UPDATE CART SUMMARY
        // ==========================================

        function updateCartSummary() {

            $scope.cartCount = 0;
            $scope.cartTotal = 0;

            $scope.cart.forEach(function (item) {

                $scope.cartCount += Number(item.quantity);

                $scope.cartTotal +=
                    Number(item.price) * Number(item.quantity);

            });

        }


        // ==========================================
        // 4. LOAD CART FROM DJANGO
        // ==========================================

        function loadCart() {

            return CartService.getCart(currentUser)

                .then(function (cartData) {

                    if (!cartData || !Array.isArray(cartData.items)) {

                        throw new Error("Invalid cart data received.");

                    }

                    $scope.cart = cartData.items;

                    updateCartSummary();

                })

                .catch(function (error) {

                    $scope.checkoutError =
                        error.apiMessage ||
                        error.message ||
                        "Unable to load cart.";

                    return $q.reject(error);

                });

        }


        // ==========================================
        // 5. LOAD AVAILABLE TABLES
        // ==========================================

        function loadAvailableTables() {

            return TableService.getAllTables()

                .then(function (tables) {

                    if (!Array.isArray(tables)) {
                        throw new Error("Invalid table data received.");
                    }

                    // Get only available tables
                    $scope.availableTables = tables.filter(function (table) {
                        return table.status === "Available";
                    });

                    // Restore previously selected table
                    if (selectedTableFromSession) {

                        var selectedTable = $scope.availableTables.find(
                            function (table) {
                                return String(table.id) ===
                                    String(selectedTableFromSession.id);
                            }
                        );

                        if (selectedTable) {

                            $scope.checkoutData.type = "Dine In";
                            $scope.checkoutData.table = selectedTable;

                        } else {

                            // Table is no longer available
                            $scope.checkoutData.type = "Takeaway";
                            $scope.checkoutData.table = null;

                            $window.sessionStorage.removeItem(
                                "djuboSelectedTable"
                            );

                            selectedTableFromSession = null;

                            $scope.checkoutError =
                                "Your previously selected table is no longer available. Please select another table.";
                        }
                    }

                })

                .catch(function (error) {

                    $scope.checkoutError =
                        error.apiMessage ||
                        error.message ||
                        "Unable to load available tables.";

                    return $q.reject(error);

                });
        }


        // ==========================================
        // 6. INITIAL DATA LOADING
        // ==========================================

        $q.all([
            loadCart(),
            loadAvailableTables()
        ])

        .then(function () {

            console.log("Checkout data loaded successfully.");

        })

        .catch(function (error) {

            console.error("Checkout initialization error:", error);

        })

        .finally(function () {

            $scope.isLoading = false;

        });


        // ==========================================
        // 7. CLEAR CART AFTER ORDER
        // ==========================================

        function clearCartAfterOrder() {

            return CartService.clearCart(currentUser)

                .then(function () {

                    $scope.cart = [];

                    updateCartSummary();

                    return true;

                })

                .catch(function (error) {

                    console.error("Cart clearing error:", error);

                    return false;

                });

        }


        // ==========================================
        // 8. PLACE ORDER
        // ==========================================

        $scope.placeOrder = function () {

            if ($scope.isLoading || $scope.isCheckingOut) {
                return;
            }

            $scope.checkoutError = "";
            $scope.checkoutSuccess = "";

            if (!$scope.cart || $scope.cart.length === 0) {

                $scope.checkoutError = "Your cart is empty.";

                return;
            }

            if (
                $scope.checkoutData.type === "Dine In" &&
                !$scope.checkoutData.table
            ) {

                $scope.checkoutError = "Please select a table.";

                return;
            }

            var confirmed = $window.confirm(
                "Are you sure you want to place this order?"
            );

            if (!confirmed) {
                return;
            }

            $scope.isCheckingOut = true;

            // Django creates the order and updates table status.
            OrderService.createOrder(
                $scope.cart,
                currentUser,
                $scope.checkoutData
            )

            .then(function (result) {

                if (!result || !result.success || !result.order) {

                    return $q.reject({
                        apiMessage: "Order could not be confirmed."
                    });

                }

                // Backend already handles table status.
                // No frontend table update is required.

                return {
                    order: result.order
                };

            })

            // ======================================
            // CLEAR CART AFTER ORDER
            // ======================================

            .then(function (orderResult) {

                return clearCartAfterOrder()

                    .then(function (cartCleared) {

                        orderResult.cartCleared = cartCleared;

                        return orderResult;

                    });

            })

            // ======================================
            // FINAL SUCCESS
            // ======================================

            .then(function (orderResult) {

                var message =
                    "Order placed successfully!\nOrder ID: " +
                    orderResult.order.id;

                // Clear previously selected table
                $window.sessionStorage.removeItem("djuboSelectedTable");

                $scope.checkoutSuccess = message;

                $window.alert(message);

                $location.path("/orders");

            })

            // ======================================
            // ORDER CREATION ERROR
            // ======================================

            .catch(function (error) {

                $scope.checkoutError =
                    error.apiMessage ||
                    error.message ||
                    "Unable to place order. Please try again.";

                console.error("Place order error:", error);

            })

            .finally(function () {

                $scope.isCheckingOut = false;

            });

        };

    }
]);
