$('.dismiss').on('click', function(element) {
    $.post('dismiss', {id : $(this).data('id')})
        .done(() => { window.location.reload(true); })
        .fail(() => { window.location.reload(true); });
  });
  