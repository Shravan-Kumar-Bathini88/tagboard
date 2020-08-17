$("#datepicker").datepicker({maxDate : '0', minDate : logs});

$('#downloadDay').on('click', function(element) {
  element.preventDefault();

  var days = 0;
  if ($('#datepicker').datepicker('getDate'))
    days = Math.floor((Date.now() - $('#datepicker').datepicker('getDate')) / 86400000);

  window.location.href = 'day?days=' + days;
});

$('#downloadAll').on('click', function(element) {
  element.preventDefault();
  window.location.href = 'all';
});
