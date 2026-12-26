
/* =========================================
   DJUBO POS - USER SERVICE
   JSON SERVER + SESSION STORAGE
========================================= */

app.factory("UserService", [
    "$http",
    "$q",
    "$window",
    "API_CONFIG",

    function ($http, $q, $window, API_CONFIG) {

        var storage = $window.StorageHelper;



        var AUTH_URL = API_CONFIG.AUTH_BASE_URL;

        var PROFILE_URL = API_CONFIG.DJANGO_API_BASE_URL + "/profiles";

        var API_URL = API_CONFIG.DJANGO_API_BASE_URL + API_CONFIG.ENDPOINTS.USERS + "/";


        // =========================================
        // 1. ADMIN CREDENTIALS (HARDCODED)
        // =========================================




        // =========================================
        // 2. SAVE CURRENT USER SESSION
        // =========================================

        function saveCurrentUser(user) {

            var sessionUser = {
                id: user.id || null,
                name: user.name,
                email: user.email,
                role: user.role
            };

            return storage.set(
                "djuboCurrentUser",
                sessionUser
            );
        }


        // =========================================
        // 3. GET CURRENT USER
        // =========================================

        function getCurrentUser() {

            return storage.get(
                "djuboCurrentUser",
                null
            );
        }


        // =========================================
        // 4. CHECK LOGIN STATUS
        // =========================================

        function isLoggedIn() {

            return getCurrentUser() !== null;
        }


        // =========================================
        // 5. GET ALL REGISTERED USERS
        // =========================================

        function getUsers() {

            return $http.get(API_URL)

                .then(function (response) {

                    if (!Array.isArray(response.data)) {

                        return $q.reject({
                            apiMessage: "Invalid users data received."
                        });

                    }

                    return response.data;

                })

                .catch(handleError);
        }



// =========================================
// GET LOGGED-IN USER PROFILE
// =========================================

function getUserProfile() {

    var currentUser = getCurrentUser();

    if (!currentUser || !currentUser.id) {
        return $q.reject({
            apiMessage: "User session not found. Please login again."
        });
    }

    if (currentUser.role !== "user") {
        return $q.reject({
            apiMessage: "Only registered users can access this profile."
        });
    }

    return $http.get(PROFILE_URL + "/me/")
        .then(function (response) {

            if (!response.data || !response.data.user) {
                return $q.reject({
                    apiMessage: "Invalid profile response from server."
                });
            }

            return response.data.user;

        })
        .catch(handleError);
}


// =========================================
// UPDATE USER PROFILE
// =========================================

function updateUserProfile(profileData) {

    var currentUser = getCurrentUser();

    if (!currentUser || !currentUser.id) {
        return $q.reject({
            apiMessage: "Please login again."
        });
    }

    if (currentUser.role !== "user") {
        return $q.reject({
            apiMessage: "You are not allowed to update this profile."
        });
    }

    var updatedProfile = {
        name: String(profileData.name || "").trim(),
        phone: String(profileData.phone || "").trim(),
        address: String(profileData.address || "").trim()
    };

    if (!updatedProfile.name || !updatedProfile.phone) {
        return $q.reject({
            apiMessage: "Name and mobile number are required."
        });
    }

    if (!/^[0-9]{10}$/.test(updatedProfile.phone)) {
        return $q.reject({
            apiMessage: "Please enter a valid 10-digit mobile number."
        });
    }

    return $http.patch(
        PROFILE_URL + "/me/",
        updatedProfile
    )
    .then(function (response) {

        var user = response.data.user;

        currentUser.name = user.name;
        saveCurrentUser(currentUser);

        return {
            success: true,
            message: response.data.message,
            user: user
        };

    })
    .catch(handleError);
}


// =========================================
// CHANGE USER PASSWORD
// =========================================

function changePassword(passwordData) {

    var currentUser = getCurrentUser();

    if (!currentUser || !currentUser.id) {
        return $q.reject({
            apiMessage: "Please login again."
        });
    }

    if (
        !passwordData.currentPassword ||
        !passwordData.newPassword ||
        !passwordData.confirmPassword
    ) {
        return $q.reject({
            apiMessage: "All password fields are required."
        });
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
        return $q.reject({
            apiMessage: "New password and confirm password do not match."
        });
    }

    return $http.post(
        PROFILE_URL + "/change-password/",
        {
            current_password: passwordData.currentPassword,
            new_password: passwordData.newPassword,
            confirm_password: passwordData.confirmPassword
        }
    )
    .then(function (response) {

        return {
            success: true,
            message: response.data.message
        };

    })
    .catch(handleError);
}

        // =========================================
        // 6. COMMON ERROR HANDLER
        // =========================================

        function handleError(error) {

    var message =
        "Something went wrong. Please try again.";

    if (error && error.apiMessage) {

        message = error.apiMessage;

    } else if (error && error.status === 0) {

        message =
            "Unable to connect to Django server. Please try again.";

    } else if (error && error.status === 400) {

        var data = error.data || {};

        message =
            data.current_password ||
            data.new_password ||
            data.confirm_password ||
            data.detail ||
            data.message ||
            "Invalid request. Please check your details.";

        // Django REST Framework validation errors
        if (typeof message !== "string") {
            message = "Please check the entered details.";
        }

    } else if (error && error.status === 401) {

        message = "Session expired. Please login again.";

    } else if (error && error.status === 403) {

        message = "You are not allowed to perform this action.";

    } else if (error && error.status === 404) {

        message = "User service endpoint not found.";

    } else if (error && error.status >= 500) {

        message = "Server error. Please try again later.";

    }

    var handledError = error || {};

    handledError.apiMessage = message;

    return $q.reject(handledError);
}


        // =========================================
        // 7. CHECK DUPLICATE EMAIL
        // =========================================

        function checkDuplicateEmail(email) {

            return getUsers()

                .then(function (users) {

                    var normalizedEmail =
                        String(email).trim().toLowerCase();

                    return users.some(function (user) {

                        return String(user.email)
                            .trim()
                            .toLowerCase() === normalizedEmail;

                    });

                })

                .catch(handleError);
        }



// =========================================
// CREATE ADMIN
// =========================================

function createAdmin(adminData) {

    var name = String(adminData.name || "").trim();
    var email = String(adminData.email || "").trim().toLowerCase();
    var password = String(adminData.password || "");

    if (!name || !email || !password) {
        return $q.reject({
            apiMessage: "All fields are required."
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return $q.reject({
            apiMessage: "Please enter a valid email address."
        });
    }

    if (password.length < 6) {
        return $q.reject({
            apiMessage: "Password must contain at least 6 characters."
        });
    }

    return $http.post(AUTH_URL + "/admin/register/", {
        name: name,
        email: email,
        password: password
    })
    .then(function (response) {

        return {
            success: true,
            message: "Administrator created successfully.",
            user: response.data
        };

    })
    .catch(handleError);
}



        // =========================================
        // 8. SIGNUP USER
        // =========================================

        function signup(name, email, password) {

    name = String(name || "").trim();
    email = String(email || "").trim().toLowerCase();
    password = String(password || "");

    if (!name || !email || !password) {
        return $q.reject({
            apiMessage: "All fields are required."
        });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return $q.reject({
            apiMessage: "Please enter a valid email address."
        });
    }

    if (password.length < 6) {
        return $q.reject({
            apiMessage: "Password must contain at least 6 characters."
        });
    }

    return $http.post(AUTH_URL + "/register/", {
        name: name,
        email: email,
        password: password
    })
    .then(function (response) {

        return {
            success: true,
            message: "Account created successfully.",
            user: response.data
        };

    })
    .catch(handleError);
}


        // =========================================
        // 9. LOGIN USER
        // =========================================

        function login(email, password) {

    email = String(email || "").trim().toLowerCase();
    password = String(password || "");

    if (!email || !password) {
        return $q.reject({
            apiMessage: "Email and password are required."
        });
    }

    return $http.post(AUTH_URL + "/login/", {
        email: email,
        password: password
    })
    .then(function (response) {

        var data = response.data;

        if (
            !data ||
            !data.success ||
            !data.user ||
            !data.access ||
            !data.refresh
        ) {
            return $q.reject({
                apiMessage: "Invalid login response from server."
            });
        }

        // Store authenticated user
        var saved = saveCurrentUser(data.user);

        // Store JWT tokens
        var accessSaved = storage.set(
            "djuboAccessToken",
            data.access
        );

        var refreshSaved = storage.set(
            "djuboRefreshToken",
            data.refresh
        );

        if (!saved || !accessSaved || !refreshSaved) {

            storage.remove("djuboCurrentUser");
            storage.remove("djuboAccessToken");
            storage.remove("djuboRefreshToken");

            return $q.reject({
                apiMessage: "Unable to save login session."
            });
        }

        return {
            success: true,
            message: "Login successful.",
            user: data.user
        };

    })
    .catch(handleError);
}


        // =========================================
        // 10. GET USER NAME
        // =========================================

        function getUserName() {

            var user = getCurrentUser();

            return user ? user.name : "Admin";
        }


        // =========================================
        // 11. LOGOUT
        // =========================================

 function logout() {

    var accessToken = storage.get("djuboAccessToken", null);
    var refreshToken = storage.get("djuboRefreshToken", null);

    // Clear local session immediately
    storage.remove("djuboCurrentUser");
    storage.remove("djuboAccessToken");
    storage.remove("djuboRefreshToken");

    // Revoke tokens on backend
    if (accessToken && refreshToken) {

        $http.post(
            AUTH_URL + "/logout/",
            {
                refresh: refreshToken
            },
            {
                headers: {
                    Authorization: "Bearer " + accessToken
                }
            }
        ).catch(function (error) {
            console.error("Backend logout failed:", error);
        });
    }

    return true;
}


        // =========================================
        // 12. RETURN SERVICE METHODS
        // =========================================

        return {

            signup: signup,
            login: login,

            createAdmin: createAdmin,

            getUsers: getUsers,

            checkDuplicateEmail: checkDuplicateEmail,

            saveCurrentUser: saveCurrentUser,
            getCurrentUser: getCurrentUser,
            getUserName: getUserName,

            getUserProfile: getUserProfile,
            updateUserProfile: updateUserProfile,
            changePassword: changePassword,

            isLoggedIn: isLoggedIn,
            logout: logout

        };

    }
]);
