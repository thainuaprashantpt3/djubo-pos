
/* =========================================
   DJUBO POS - CART SERVICE
   DJANGO REST API BASED CART MANAGEMENT
========================================= */

app.factory("CartService", [
    "$http",
    "$q",
    "API_CONFIG",
    function ($http, $q, API_CONFIG) {

        var CART_URL = API_CONFIG.DJANGO_API_BASE_URL + "/carts/";

        // Get logged-in user's cart
        function getCart(currentUser) {

            if (!currentUser || !currentUser.email) {
                return $q.reject("User information not found.");
            }

            return $http.get(CART_URL).then(function (response) {

                var cart = response.data;

                if (cart && Array.isArray(cart.items)) {
                    return cart;
                }

                return {
                    userId: currentUser.id,
                    userEmail: currentUser.email,
                    userName: currentUser.name,
                    items: []
                };

            });
        }

        // Save or update user's cart
        function saveCart(currentUser, cartItems) {

            if (!currentUser || !currentUser.email) {
                return $q.reject("User information not found.");
            }

            if (!Array.isArray(cartItems)) {
                return $q.reject("Invalid cart items.");
            }

            return getCart(currentUser).then(function (cart) {

                var cartData = {
                    userId: currentUser.id,
                    userEmail: currentUser.email,
                    userName: currentUser.name,
                    items: cartItems,
                    updatedAt: new Date().toISOString()
                };

                // Update existing cart using Django PUT
                if (cart.id) {

                    return $http.put(
                        CART_URL,
                        {
                            items: cartData.items
                        }
                    ).then(function (response) {
                        return response.data;
                    });

                }

                // Create new cart using Django PUT
                cartData.createdAt = new Date().toISOString();

                return $http.put(
                    CART_URL,
                    {
                        items: cartData.items
                    }
                ).then(function (response) {
                    return response.data;
                });

            });
        }

        // Remove user's cart from Django database
        function clearCart(currentUser) {

            if (!currentUser || !currentUser.email) {
                return $q.reject("User information not found.");
            }

            return $http.delete(CART_URL)
                .then(function () {
                    return true;
                });

        }

        return {
            getCart: getCart,
            saveCart: saveCart,
            clearCart: clearCart
        };

    }
]);
