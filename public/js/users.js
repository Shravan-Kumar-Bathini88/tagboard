$('#addUser')
    .on('click',
        function(element) { $.post('add').done(() => { window.location.reload(true); }).fail(() => { window.location.reload(true); }); });

$('#userSave').on('click', function(element) {
  $.post('update', {
     id : $('#userId').val(),
     username : $('#userName').val(),
     password : $('#userPass').val(),
     isEnabled : $('#userEnabled').prop('checked'),
     isAdmin : $('#userAdmin').prop('checked'),
     isLocal : $('#userLocal').prop('checked'),
     isRemote : $('#userRemote').prop('checked'),
     isAlarms : $('#userAlarms').prop('checked'),
     emailAddress : $('#userAlarms').prop('checked') ? $('#userEmail').val() : ''
   })
      .done(() => { window.location.reload(true); })
      .fail(() => { window.location.reload(true); });
});

$('#deleteDelete').on('click', function(element) {
  $.post('delete', {id : $('#userId').val()}).done(() => { window.location.reload(true); }).fail(() => { window.location.reload(true); });
});

$('#userModal').on('show.bs.modal', function(event) {
  var button = $(event.relatedTarget);
  var index = button.data('index');
  var modal = $(this);
  modal.find('#userId').val(users[index].id);
  modal.find('#userName').val(users[index].username);
  modal.find('#userEnabled').prop('checked', users[index].isEnabled).change();
  modal.find('#userAdmin').prop('checked', users[index].isAdmin).change();
  modal.find('#userLocal').prop('checked', users[index].isLocal).change();
  modal.find('#userRemote').prop('checked', users[index].isRemote).change();
  modal.find('#userAlarms').prop('checked', users[index].isAlarms).change();
  modal.find('#userEmail').val(users[index].emailAddress);

  if (users[index].username == username) {
    modal.find('#userEnabled').prop('disabled', true).change();
    modal.find('#userAdmin').prop('disabled', true).change();
    modal.find('#userDelete').prop('disabled', true).change();;
  } else {
    modal.find('#userEnabled').prop('disabled', false).change();;
    modal.find('#userAdmin').prop('disabled', false).change();;
    modal.find('#userDelete').prop('disabled', false).change();;
  }
});

$('#userAlarms').on('change', () => {
  if ($('#userAlarms').prop('checked'))
    $('#userEmail').parent().removeClass('d-none');
  else
    $('#userEmail').parent().addClass('d-none');
});
