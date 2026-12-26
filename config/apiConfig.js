
/* =========================================
   API CONFIGURATION
========================================= */

app.constant("API_CONFIG", {


    // Django REST API
    DJANGO_API_BASE_URL: "http://127.0.0.1:8000/api",

    // Django Authentication API
    AUTH_BASE_URL: "http://127.0.0.1:8000/api/auth",

    ENDPOINTS: {
        MENU: "/menu",
        CATEGORIES: "/categories",
        ORDERS: "/orders",
        CARTS: "/carts",
        TABLES: "/tables",
        USERS: "/users"
    }

});