
/* =========================================
   MENU SERVICE
   JSON SERVER API
========================================= */

app.factory("MenuService", [
    "$http",
    "$q",
    "API_CONFIG",

    function ($http, $q, API_CONFIG) {

        // =====================================
        // API BASE URL AND ENDPOINT
        // =====================================

var API_URL =
    API_CONFIG.DJANGO_API_BASE_URL +
    "/menu/items/";

var CATEGORY_API_URL =
    API_CONFIG.DJANGO_API_BASE_URL +
    "/menu/categories/";

// Convert Django response into existing frontend format
function normalizeMenuItems(items, categories) {

    return (items || []).map(function (item) {

        var category = categories.find(function (cat) {
            return String(cat.id) === String(item.category);
        });

        item.categoryId = item.category;
        item.category = item.categoryName ||
            (category ? category.name : "");

        // Normalize relative image path
if (item.image && !/^https?:\/\//i.test(item.image)) {

    var imagePath = item.image.replace(/^\/+/, "");

    if (imagePath.indexOf("media/") === 0) {
        item.image = "/" + imagePath;
    }
    else if (imagePath.indexOf("menu_items/") === 0) {
        item.image = "/media/" + imagePath;
    }
    else {
        // Existing Handsontable image paths
        item.image = "/" + imagePath;
    }
}

        return item;
    });
}


// Convert frontend category name into Django category ID
function prepareMenuItem(itemData) {

    return getCategories().then(function (categories) {

        var category = categories.find(function (cat) {
            return String(cat.name).toLowerCase() ===
                String(itemData.category).toLowerCase();
        });

        if (!category) {
            return $q.reject({
                apiMessage: "Selected category not found."
            });
        }

        var payload = angular.copy(itemData);

        payload.category = category.id;

        delete payload.categoryId;
        delete payload.categoryName;
        delete payload._saving;

        return payload;
    });
}


        // =====================================
// GET ALL CATEGORIES
// =====================================

function getCategories() {

    return $http.get(CATEGORY_API_URL)
        .then(function (response) {
            return response.data;
        });

}


// =====================================
// ADD NEW CATEGORY
// =====================================

function addCategory(categoryData) {

    return $http.post(CATEGORY_API_URL, categoryData)
        .then(function (response) {
            return response.data;
        });

}

// Delete the category


function deleteCategory(categoryId) {

    if (
        categoryId === undefined ||
        categoryId === null ||
        categoryId === ""
    ) {
        return $q.reject(
            new Error("Invalid category ID.")
        );
    }

    return $http.delete(
        CATEGORY_API_URL + encodeURIComponent(categoryId) + "/"
    ).then(function (response) {

        return response.data;

    });

}



        // =====================================
        // GET ALL MENU ITEMS
        // GET REQUEST
        // =====================================

        function getMenuItems() {

            return $http.get(API_URL)
                .then(function (response) {

                    return response.data;

                });

        }


        // =====================================
        // LOAD MENU DATA
        // =====================================

        function loadMenuData() {

    return $q.all([
        getMenuItems(),
        getCategories()
    ])
    .then(function (results) {

        return {
    menuItems: normalizeMenuItems(
        results[0],
        results[1]
    ),
    categories: results[1]
};

    });

}


        // =====================================
        // GET SINGLE MENU ITEM
        // GET REQUEST
        // =====================================

        function getMenuItemById(itemId) {

            return $http.get(
                API_URL + encodeURIComponent(itemId) + "/"
            )
                .then(function (response) {

                    return response.data;

                });

        }


        // =====================================
        // ADD MENU ITEM
        // POST REQUEST
        // =====================================

        function addMenuItem(itemData, imageFile) {

    return prepareMenuItem(itemData)
        .then(function (payload) {

            // Existing Handsontable JSON flow
            if (!imageFile) {
                return $http.post(API_URL, payload);
            }

            // Add New Menu Item form - Image Upload
            var formData = new FormData();

            Object.keys(payload).forEach(function (key) {

                if (
                    key !== "image" &&
                    payload[key] !== undefined &&
                    payload[key] !== null
                ) {
                    formData.append(key, payload[key]);
                }

            });

            formData.append("image", imageFile);

            return $http.post(API_URL, formData, {
                headers: {
                    "Content-Type": undefined
                },
                transformRequest: angular.identity
            });

        })
        .then(function () {
            return loadMenuData();
        });
}


        // =====================================
        // UPDATE MENU ITEM
        // PUT REQUEST
        // =====================================

       function updateMenuItem(itemId, itemData) {

    return prepareMenuItem(itemData)

        .then(function (payload) {

            return $http.put(
                API_URL + encodeURIComponent(itemId) + "/",
                payload
            );

        })

        .then(function () {

            return loadMenuData();

        });

}


        // =====================================
        // DELETE MENU ITEM
        // DELETE REQUEST
        // =====================================

        function deleteMenuItem(itemId) {

            return $http.delete(
                API_URL + encodeURIComponent(itemId) + "/"
            )
                .then(function () {

                    return loadMenuData();

                });

        }


        // =====================================
        // RETURN SERVICE METHODS
        // =====================================

        return {
            getMenuItems: getMenuItems,
            loadMenuData: loadMenuData,
            getMenuItemById: getMenuItemById,
            addMenuItem: addMenuItem,
            updateMenuItem: updateMenuItem,
            deleteMenuItem: deleteMenuItem,
            // Category methods
    getCategories: getCategories,
    addCategory: addCategory,
            deleteCategory: deleteCategory
        };

    }
]);
