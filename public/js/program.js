$('#addProgram').on('click', function(element) {
  $.post('add').done(() => { window.location.reload(true); }).fail(() => { window.location.reload(true); });
});

$('#selProgram').on('change', function(element) {
  $.post('select', {program : $('#selProgram').val()})
      .done(() => { window.location.reload(true); })
      .fail(() => { window.location.reload(true); });
});