
/* =========================================
   DJUBO POS - STORAGE HELPER
   SESSION STORAGE + ERROR HANDLING
========================================= */

window.StorageHelper = {

    // Get data from current browser tab session
    get: function (key, fallback) {

        try {

            var value = sessionStorage.getItem(key);

            return value !== null
                ? JSON.parse(value)
                : fallback;

        } catch (error) {

            console.error("Could not read session storage:", error);

            return fallback;
        }
    },


    // Save data in current browser tab session
    set: function (key, value) {

        try {

            sessionStorage.setItem(
                key,
                JSON.stringify(value)
            );

            return true;

        } catch (error) {

            console.error("Could not save session storage:", error);

            return false;
        }
    },


    // Remove data from current browser tab session
    remove: function (key) {

        try {

            sessionStorage.removeItem(key);

            return true;

        } catch (error) {

            console.error("Could not remove session storage:", error);

            return false;
        }
    },


    // Clear all data from current browser tab session
    clear: function () {

        try {

            sessionStorage.clear();

            return true;

        } catch (error) {

            console.error("Could not clear session storage:", error);

            return false;
        }
    }

};
