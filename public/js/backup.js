var options = {month : 'short', day : 'numeric', hour : 'numeric', minute : 'numeric', second : 'numeric', timeZone: timezone};

if ($('#backupTime'))
  $('#backupTime').text(new Date($('#backupTime').text()).toLocaleString(locale, options));

$('#exportLocal').on('click', function(element) {
  $.post('export').done(() => { window.location.reload(true); }).fail(() => { window.location.reload(true); });
});

$('#importLocal').on('click', function(element) {
  $.post('import').done(() => { window.location.reload(true); }).fail(() => { window.location.reload(true); });
});

// $('#exportRemote').on('click', function(element) {
//   $.post('export').done(() => { window.location.reload(true); }).fail(() => { window.location.reload(true); });
// });

$('#importRemote').on('click', function(element) {
  $.post('import').done(() => { window.location.reload(true); }).fail(() => { window.location.reload(true); });
});