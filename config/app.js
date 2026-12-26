
/* =========================================
   DJUBO POS
   ANGULARJS APPLICATION
========================================= */

// Create main AngularJS application

var app = angular.module("djuboApp", ["ngRoute"]);


// =========================================
// GLOBAL API ERROR HANDLING
// =========================================

app.config([
    "$httpProvider",
    function ($httpProvider) {

        // Register centralized API interceptor
        $httpProvider.interceptors.push("ApiInterceptor");

    }
]);
