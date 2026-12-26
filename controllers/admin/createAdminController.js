
app.controller("CreateAdminController", [
    "$scope",
    "$location",
    "UserService",
    function ($scope, $location, UserService) {

        $scope.admin = {
            name: "",
            email: "",
            password: ""
        };

        $scope.showPassword = false;
        $scope.isLoading = false;
        $scope.errorMessage = "";
        $scope.successMessage = "";

        $scope.createAdmin = function () {

            if ($scope.adminForm.$invalid) {
                $scope.errorMessage = "Please fill all fields correctly.";
                return;
            }

            $scope.isLoading = true;
            $scope.errorMessage = "";
            $scope.successMessage = "";

            UserService.createAdmin($scope.admin)
                .then(function (response) {

                    $scope.successMessage = "Administrator created successfully!";

                    $scope.admin = {
                        name: "",
                        email: "",
                        password: ""
                    };

                    $scope.adminForm.$setPristine();
                    $scope.adminForm.$setUntouched();

                })
.catch(function (error) {

    $scope.errorMessage =
        error.apiMessage ||
        (error.data && (
            error.data.detail ||
            (error.data.email && error.data.email[0]) ||
            (error.data.password && error.data.password[0]) ||
            (error.data.name && error.data.name[0])
        )) ||
        "Unable to create administrator. Please try again.";

})
                .finally(function () {
                    $scope.isLoading = false;
                });
        };
    }
]);
