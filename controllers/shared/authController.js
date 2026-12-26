
/* =========================================
   DJUBO POS - AUTH CONTROLLER
   NORMAL USER LOGIN
========================================= */

app.controller("AuthController", [
    "$scope",
    "$window",
    "$location",
    "UserService",

    function ($scope, $window, $location, UserService) {

        // 1. INITIALIZE LOGIN DATA

        $scope.loginData = {
            email: "",
            password: "",
            rememberMe: false
        };

        $scope.message = "";
        $scope.messageType = "";
        $scope.isLoading = false;


        // 2. REMEMBERED EMAIL

        var rememberedEmail = $window.localStorage.getItem(
            "djuboRememberedEmail"
        );

        if (rememberedEmail) {
            $scope.loginData.email = rememberedEmail;
            $scope.loginData.rememberMe = true;
        }


        // 3. NORMAL USER LOGIN

        $scope.login = function () {

            var email = String($scope.loginData.email || "")
                .trim()
                .toLowerCase();

            var password = $scope.loginData.password;

            $scope.message = "";
            $scope.messageType = "";

            if (!email || !password) {
                $scope.message = "Please enter email and password.";
                $scope.messageType = "error";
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

                    // Only normal users can login here
                    if (response.user.role !== "user") {

                        UserService.logout();

                        $scope.message =
                            "Admin account detected. Please use Admin Login.";

                        $scope.messageType = "error";
                        $scope.loginData.password = "";
                        $scope.isLoading = false;

                        return;
                    }

                    // Remember email
                    if ($scope.loginData.rememberMe) {

                        $window.localStorage.setItem(
                            "djuboRememberedEmail",
                            email
                        );

                    } else {

                        $window.localStorage.removeItem(
                            "djuboRememberedEmail"
                        );

                    }

                    $scope.isLoading = false;

                    // Normal user dashboard
                    $location.path("/staff-dashboard");

                })

                .catch(function (error) {

                    console.error("Login Error:", error);

                    $scope.message =
                        error && error.apiMessage
                            ? error.apiMessage
                            : "Login failed. Please try again.";

                    $scope.messageType = "error";
                    $scope.loginData.password = "";
                    $scope.isLoading = false;

                });

        };


        // 4. FORGOT PASSWORD

        $scope.forgotPassword = function (event) {

            if (event) {
                event.preventDefault();
            }

            $scope.message =
                "Please contact your administrator to reset your password.";

            $scope.messageType = "error";

        };

    }

]);
