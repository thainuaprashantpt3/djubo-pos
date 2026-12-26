// collection.js - common list filtering using Underscore.js
// Underscore.js must be loaded before this file.
window.CollectionHelper = {
    filterByText: function (items, text, getText) {
        var search = String(text || "").toLowerCase().trim();
        return _.filter(items, function (item) {
            return String(getText(item) || "").toLowerCase().includes(search);
        });
    }
};
