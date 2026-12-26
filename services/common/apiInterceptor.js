/* =========================================
   API HTTP INTERCEPTOR
   JWT AUTHENTICATION + AUTOMATIC TOKEN REFRESH
========================================= */

app.factory("ApiInterceptor", [
    "$q",
    "$log",
    "$window",
    "$injector",
    "API_CONFIG",

    function ($q, $log, $window, $injector, API_CONFIG) {

        var storage = $window.StorageHelper;

        // Prevent multiple refresh requests at the same time
        var refreshPromise = null;


        // Attach JWT token to Django API requests
        function request(config) {

            var djangoBaseUrl = API_CONFIG.DJANGO_API_BASE_URL;

            var refreshUrl =
                API_CONFIG.AUTH_BASE_URL + "/token/refresh/";

            var accessToken = storage.get(
                "djuboAccessToken",
                null
            );

            if (
                djangoBaseUrl &&
                config.url &&
                config.url.indexOf(djangoBaseUrl) === 0 &&
                config.url.indexOf(refreshUrl) !== 0 &&
                accessToken
            ) {

                config.headers = config.headers || {};

                config.headers.Authorization =
                    "Bearer " + accessToken;
            }

            return config;
        }


        // Automatically get a new Access Token
        function refreshAccessToken() {

            // Reuse ongoing refresh request
            if (refreshPromise) {
                return refreshPromise;
            }

            var refreshToken = storage.get(
                "djuboRefreshToken",
                null
            );

            if (!refreshToken) {
                return $q.reject("Refresh token not found.");
            }

            var refreshUrl =
                API_CONFIG.AUTH_BASE_URL + "/token/refresh/";

            var http = $injector.get("$http");

            refreshPromise = http.post(refreshUrl, {
                refresh: refreshToken
            }).then(function (response) {

                var newAccessToken = response.data.access;

                if (!newAccessToken) {
                    return $q.reject(
                        "New access token not received."
                    );
                }

                // Save new Access Token
                storage.set(
                    "djuboAccessToken",
                    newAccessToken
                );

                // Save rotated Refresh Token if backend returns one
                if (response.data.refresh) {

                    storage.set(
                        "djuboRefreshToken",
                        response.data.refresh
                    );
                }

                $log.info("Access token refreshed successfully.");

                return newAccessToken;

            }).finally(function () {

                refreshPromise = null;

            });

            return refreshPromise;
        }


        // Extract readable error message
        function getErrorMessage(data) {

            if (!data) {
                return null;
            }

            if (typeof data.detail === "string") {
                return data.detail;
            }

            if (typeof data === "object") {

                var keys = Object.keys(data);

                for (var i = 0; i < keys.length; i++) {

                    var value = data[keys[i]];

                    if (Array.isArray(value) && value.length > 0) {
                        return value[0];
                    }

                    if (typeof value === "string") {
                        return value;
                    }
                }
            }

            return null;
        }


        // Centralized HTTP error handling
        function handleResponseError(rejection) {

            var errorMessage = "Something went wrong.";

            try {

                var backendMessage = getErrorMessage(
                    rejection.data
                );

                if (backendMessage) {

                    errorMessage = backendMessage;

                } else {

                    switch (rejection.status) {

                        case 0:
                            errorMessage =
                                "Unable to connect to Django server.";
                            break;

                        case 400:
                            errorMessage = "Invalid request.";
                            break;

                        case 401:
                            errorMessage =
                                "Unauthorized. Please login again.";
                            break;

                        case 403:
                            errorMessage = "Access forbidden.";
                            break;

                        case 404:
                            errorMessage =
                                "Requested API endpoint not found.";
                            break;

                        case 500:
                            errorMessage = "Internal server error.";
                            break;

                        default:
                            errorMessage =
                                rejection.status >= 500
                                    ? "Server error occurred."
                                    : "Something went wrong.";
                    }
                }

                $log.error("API REQUEST FAILED", {

                    status: rejection.status,
                    statusText: rejection.statusText,
                    message: errorMessage,
                    response: rejection.data,

                    url: rejection.config &&
                        rejection.config.url,

                    method: rejection.config &&
                        rejection.config.method

                });

                rejection.apiMessage = errorMessage;

            } catch (error) {

                $log.error("INTERCEPTOR EXCEPTION:", error);
            }

            return $q.reject(rejection);
        }


        // Handle expired Access Token
        function responseError(rejection) {

            var config = rejection.config;

            var djangoBaseUrl = API_CONFIG.DJANGO_API_BASE_URL;

            var refreshUrl =
                API_CONFIG.AUTH_BASE_URL + "/token/refresh/";

            // Refresh only Django API requests returning 401
            if (
                rejection.status !== 401 ||
                !config ||
                !config.url ||
                config.url.indexOf(djangoBaseUrl) !== 0 ||
                config.url.indexOf(refreshUrl) === 0 ||
                config._retry
            ) {

                return handleResponseError(rejection);
            }

            // Prevent infinite retry
            config._retry = true;

            return refreshAccessToken().then(function (newAccessToken) {

                // Retry original request with new token
                config.headers = config.headers || {};

                config.headers.Authorization =
                    "Bearer " + newAccessToken;

                return $injector.get("$http")(config);

            }).catch(function (error) {

                // Refresh failed: clear expired session tokens
                storage.remove("djuboAccessToken");
                storage.remove("djuboRefreshToken");

                $log.error(
                    "Automatic token refresh failed:",
                    error
                );

                return handleResponseError(rejection);

            });
        }


        return {
            request: request,
            responseError: responseError
        };

    }
]);

