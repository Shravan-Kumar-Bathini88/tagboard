for (var i = 0, len = schedules.length; i < len; i++) {
  var ctx = document.getElementById('chart_' + i);

  var data = [(schedules[i].temperature - range.temperature.min) / (range.temperature.max - range.temperature.min)];
  if(params.humidity_output !== 'false')
    data.push((schedules[i].humidity - range.humidity.min) / (range.humidity.max - range.humidity.min));
  data.push((Math.max(...schedules[i].lighting) - range.lighting.min) / (range.lighting.max - range.lighting.min));
  if(params.co2_output !== 'false')
    data.push((schedules[i].co2 - range.co2.min) / (range.co2.max - range.co2.min));
  if(params.freshair_output !== 'false')
    data.push((schedules[i].freshair - range.freshair.min) / (range.freshair.max - range.freshair.min));


  chart_options.data.datasets[0].data = data;
  chart_options.data.datasets[1].data = chart_options.data.datasets[0].data.map(value => { return 1 - value; });
  new Chart(ctx, chart_options);
}

$('#addSchedule').on('click', function(element) {
  $.post('add', {program : $(this).data('program')})
      .done(() => { window.location.reload(true); })
      .fail(() => { window.location.reload(true); });
});

$('#scheduleSave').on('click', function(element) {
  var lighting = [];
  for (var i = 0; i < params.lighting_channels; i++)
    if(params.lighting_output != 'false')
      lighting[i] = $('#scheduleLighting_' + i).val();
    else
      lighting[i] = $('#scheduleLighting_' + i).prop('checked') ? 100 : 0;
  $.post('update', {
     schedlue : $('#scheduleId').val(),
     hour : $('#scheduleTime-hour').val(),
     minute : $('#scheduleTime-min').val(),
     temperature : metric ? $('#scheduleTemperature').val() : ftoc($('#scheduleTemperature').val()),
     humidity : params.humidity_output != 'false' ? $('#scheduleHumidity').val() : '50',
     lighting : JSON.stringify(lighting),
     co2 : $('#scheduleCO2').val(),
     freshair : $('#scheduleFreshair').val()
   })
      .done(() => { window.location.reload(true); })
      .fail(() => { window.location.reload(true); });
});

$('#scheduleDelete').on('click', function(element) {
  $.post('delete', {schedlue : $('#scheduleId').val()})
      .done(() => { window.location.reload(true); })
      .fail(() => { window.location.reload(true); });
});

$('#programDelete').on('click', function(element) {
  $.post('../delete', {program : $('#programId').val()})
      .done(() => { window.location.href = '../'; })
      .fail(() => { window.location.href = '../'; });
});

$('#scheduleModal').on('show.bs.modal', function(event) {
  var button = $(event.relatedTarget);
  var index = button.data('index');
  var modal = $(this);
  modal.find('#scheduleId').val(schedules[index].id);
  modal.find('#scheduleTime-hour').val(('0' + schedules[index].endHour).slice(-2));
  modal.find('#scheduleTime-min').val(('0' + schedules[index].endMinute).slice(-2));
  modal.find('#scheduleTemperature').val(metric ? schedules[index].temperature : ctof(schedules[index].temperature));
  modal.find('#scheduleHumidity').val(schedules[index].humidity);
  for (var i = 0; i < params.lighting_channels; i++)
    if(params.lighting_output != 'false')
      modal.find('#scheduleLighting_' + i).val(schedules[index].lighting[i]);
    else
    modal.find('#scheduleLighting_' + i).prop('checked', schedules[index].lighting[i] > 0).change();
  modal.find('#scheduleCO2').val(schedules[index].co2);
  modal.find('#scheduleFreshair').val(schedules[index].freshair);
});

var timer;
$('#programName').on('input', function(event) {
  clearTimeout(timer);
  timer = setTimeout(() => { $.post('../update', {name : $('#programName')[0].innerText, program : $('#programId').val()}); }, 1000);
});
