// Using jQuery (but could use pure JS with cross-browser event handlers):
var idleSeconds = 600;

$(function() {
  var idleTimer;
  function resetTimer() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(whenUserIdle, idleSeconds * 1000);
  }
  $(document.body)
      .bind(
          'mousemove keydown click',
          resetTimer);  // space separated events list that we want to monitor
  resetTimer();         // Start the timer when the page loads
});

function whenUserIdle() {
  location.href = '/logout/'
}
