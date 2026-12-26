
/* =========================================
   DJUBO POS - ADMIN AUTH CONTROLLER
   ADMIN LOGIN FUNCTIONALITY
========================================= */

app.controller("AdminAuthController", [
    "$scope",
    "$location",
    "UserService",

    function ($scope, $location, UserService) {

        // Initialize admin login data
        $scope.adminLoginData = {
            email: "",
            password: ""
        };

        $scope.message = "";
        $scope.messageType = "";
        $scope.isLoading = false;


        // Admin Login
        $scope.adminLogin = function () {

            var email = String($scope.adminLoginData.email || "")
                .trim()
                .toLowerCase();

            var password = String($scope.adminLoginData.password || "");

            $scope.message = "";
            $scope.messageType = "";

            // Validate fields
            if (!email || !password) {
                $scope.message = "Please enter email and password.";
                $scope.messageType = "alert-danger";
                return;
            }

            $scope.isLoading = true;

            UserService.login(email, password)

                .then(function (response) {

                    if (
                        !response ||
                        !response.success ||
                        !response.user
                    ) {
                        throw {
                            apiMessage: "Unable to complete login."
                        };
                    }

                    // Only admin can access admin panel
                    if (response.user.role !== "admin") {

                        UserService.logout();

                        throw {
                            apiMessage: "Access denied. Admin account required."
                        };
                    }

                    // Redirect admin to dashboard
                    $location.path("/dashboard");

                })

                .catch(function (error) {

                    console.error("Admin Login Error:", error);

                    $scope.message =
                        error && error.apiMessage
                            ? error.apiMessage
                            : "Invalid admin email or password.";

                    $scope.messageType = "alert-danger";
                    $scope.adminLoginData.password = "";

                })

                .finally(function () {
                    $scope.isLoading = false;
                });

        };

    }

]);
