// date.js - common date formatting using Moment.js
// Moment.js must be loaded before this file.
window.DateHelper = {
    formatToday: function () {
        return moment().format("DD MMM YYYY");
    },
    formatOrderDate: function (value) {
        var date = moment(value);
        return date.isValid() ? date.format("DD MMM YYYY, hh:mm A") : value;
    }
};
