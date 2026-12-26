
/* =========================================
   DJUBO POS - SIGNUP CONTROLLER
   DJANGO USER REGISTRATION
========================================= */

app.controller("SignupController", [
    "$scope",
    "$location",
    "UserService",

    function ($scope, $location, UserService) {

        // 1. INITIALIZE SIGNUP DATA

        function resetSignupForm() {
            $scope.signupData = {
                name: "",
                email: "",
                password: "",
                confirmPassword: "",
                terms: false
            };
        }

        resetSignupForm();

        $scope.message = "";
        $scope.messageType = "";
        $scope.isLoading = false;


        // 2. SIGNUP FUNCTION

        $scope.signup = function () {

            var name = String(
                $scope.signupData.name || ""
            ).trim();

            var email = String(
                $scope.signupData.email || ""
            ).trim().toLowerCase();

            var password = $scope.signupData.password;
            var confirmPassword = $scope.signupData.confirmPassword;

            $scope.message = "";
            $scope.messageType = "";

            // Required fields
            if (!name || !email || !password || !confirmPassword) {

                $scope.message = "Please fill all required fields.";
                $scope.messageType = "error";
                return;
            }

            // Email validation
            var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(email)) {

                $scope.message = "Please enter a valid email address.";
                $scope.messageType = "error";
                return;
            }

            // Password length
            if (password.length < 6) {

                $scope.message =
                    "Password must be at least 6 characters.";

                $scope.messageType = "error";
                return;
            }

            // Confirm password
            if (password !== confirmPassword) {

                $scope.message = "Passwords do not match.";
                $scope.messageType = "error";
                return;
            }

            // Terms and conditions
            if (!$scope.signupData.terms) {

                $scope.message =
                    "Please accept the terms and conditions.";

                $scope.messageType = "error";
                return;
            }

            $scope.isLoading = true;

            // Register through Django API
            UserService.signup(name, email, password)

                .then(function (response) {

                    if (!response || !response.success) {

                        throw {
                            apiMessage: "Unable to create account."
                        };
                    }

                    $scope.message =
                        "Account created successfully! Please login.";

                    $scope.messageType = "success";

                    resetSignupForm();

                    $scope.isLoading = false;

                    // Redirect after successful registration
                    $location.path("/login");

                })

                .catch(function (error) {

                    console.error("Signup Error:", error);

                    $scope.message =
                        error && error.apiMessage
                            ? error.apiMessage
                            : "Registration failed. Please try again.";

                    $scope.messageType = "error";
                    $scope.isLoading = false;

                });

        };

    }

]);
