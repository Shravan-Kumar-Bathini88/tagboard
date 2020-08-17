$('#offsetSave').on('click', function(element) {
  $.post('updateOffset', {
     id : $('#sensorId').val(),
     offset : $('#sensorOffset').val()
   })
      .done(() => { window.location.reload(true); })
      .fail(() => { window.location.reload(true); });
});

$('#offsetModal').on('show.bs.modal', function(event) {
  var button = $(event.relatedTarget);
  var index = button.data('index');
  var modal = $(this);
  modal.find('#sensorId').val(sensors[index].id);
  modal.find('#sensorOffset').val(sensors[index].offset);
});
