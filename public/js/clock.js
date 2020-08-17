var options = {month : 'short', day : 'numeric', hour : 'numeric', minute : 'numeric', second : 'numeric', timeZone: timezone};

setTime();

setInterval(setTime, 1000);

function setTime() { $('#clock').text(new Date(Date.now()).toLocaleString(locale, options)); }
