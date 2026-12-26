/* =========================================
   DJUBO POS - PROFILE CONTROLLER
========================================= */

app.controller("ProfileController", [
    "$scope",
    "$location",
    "UserService",

    function ($scope, $location, UserService) {

        // =========================================
        // 1. INITIALIZE PROFILE
        // =========================================

        $scope.profile = {
            name: "",
            email: "",
            phone: "",
            address: ""
        };

        $scope.passwordData = {
            currentPassword: "",
            newPassword: "",
            confirmPassword: ""
        };

        $scope.isLoading = true;
        $scope.isSaving = false;
        $scope.isChangingPassword = false;

        $scope.errorMessage = "";
        $scope.successMessage = "";

        $scope.passwordError = "";
        $scope.passwordSuccess = "";


        // =========================================
        // 2. CHECK LOGIN AND USER ROLE
        // =========================================

        var currentUser = UserService.getCurrentUser();

        if (!currentUser || currentUser.role !== "user") {
            $location.path("/login");
            return;
        }


        // =========================================
        // 3. LOAD USER PROFILE
        // =========================================

        $scope.loadProfile = function () {

            $scope.isLoading = true;
            $scope.errorMessage = "";

            UserService.getUserProfile()

                .then(function (user) {

                    $scope.profile = {
                        name: user.name || "",
                        email: user.email || "",
                        phone: user.phone || "",
                        address: user.address || ""
                    };

                })

                .catch(function (error) {

                    $scope.errorMessage =
                        error.apiMessage ||
                        "Unable to load profile details.";

                })

                .finally(function () {

                    $scope.isLoading = false;

                });
        };


        // =========================================
        // 4. UPDATE USER PROFILE
        // =========================================

        $scope.updateProfile = function () {

            if ($scope.isSaving) {
                return;
            }

            $scope.errorMessage = "";
            $scope.successMessage = "";

            $scope.isSaving = true;

            UserService.updateUserProfile($scope.profile)

                .then(function (response) {

                    $scope.profile.name = response.user.name;
                    $scope.profile.phone = response.user.phone;
                    $scope.profile.address = response.user.address;

                    $scope.successMessage =
                        response.message ||
                        "Profile updated successfully.";

                })

                .catch(function (error) {

                    $scope.errorMessage =
                        error.apiMessage ||
                        "Unable to update profile.";

                })

                .finally(function () {

                    $scope.isSaving = false;

                });
        };


        // =========================================
        // 5. CHANGE PASSWORD
        // =========================================

        $scope.updatePassword = function () {

            if ($scope.isChangingPassword) {
                return;
            }

            $scope.passwordError = "";
            $scope.passwordSuccess = "";

            if (
                !$scope.passwordData.currentPassword ||
                !$scope.passwordData.newPassword ||
                !$scope.passwordData.confirmPassword
            ) {
                $scope.passwordError = "All password fields are required.";
                return;
            }

            if (
                $scope.passwordData.newPassword !==
                $scope.passwordData.confirmPassword
            ) {
                $scope.passwordError = "New passwords do not match.";
                return;
            }

            $scope.isChangingPassword = true;

            UserService.changePassword($scope.passwordData)

                .then(function (response) {

                    $scope.passwordSuccess =
                        response.message ||
                        "Password changed successfully.";

                    $scope.passwordData = {
                        currentPassword: "",
                        newPassword: "",
                        confirmPassword: ""
                    };

                })

                .catch(function (error) {

                    $scope.passwordError =
                        error.apiMessage ||
                        "Unable to change password.";

                })

                .finally(function () {

                    $scope.isChangingPassword = false;

                });
        };


        // =========================================
        // 6. LOAD PROFILE ON PAGE OPEN
        // =========================================

        $scope.loadProfile();

    }
]);