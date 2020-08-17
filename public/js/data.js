$("#datepicker").datepicker({maxDate : '0', minDate : logs})
$("#datepicker").datepicker( 'setDate', -days);

$('#leftGraph').on('change', function(element) {
  dataChart.data.datasets = data[$('#leftGraph')[0].value];
  scale[$('#leftGraph')[0].value][0].position = 'left';
  dataChart.options.scales.yAxes = scale[$('#leftGraph')[0].value];
  dataChart.update();
});

$('#datepicker').on('change', function(element) {
  var date = $('#datepicker').datepicker('getDate');
  window.location.href = '?days=' + (date ? Math.floor((Date.now() - date) / 86400000) : 0) + '&left=' + $('#leftGraph')[0].value;
});

$('#downloadDay').on('click', function(element) {
  element.preventDefault();
  var date = $('#datepicker').datepicker('getDate');
  window.location.href = 'day?days=' + (date ? Math.floor((Date.now() - date) / 86400000) : 0);
});

$('#downloadAll').on('click', function(element) {
  element.preventDefault();
  window.location.href = 'all';
});