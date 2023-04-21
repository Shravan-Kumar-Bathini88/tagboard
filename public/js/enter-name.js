function isNumericKey(evt)
{
    var charCode = (evt.which) ? evt.which : evt.keyCode;
    if (charCode != 46 && charCode > 31 && (charCode < 48 || charCode > 57))
        return true;
    return false;
}

$( "#confirm" ).on('click', function( event ) {
    $.post('save-data', {
        fname:$("#firstName").val(),
        lname:$("#lastName").val(),
        card_no:card_no,
        is_exist:is_exist
    })
    .done(() => {window.location.href = '/main';})
    .fail(() => {window.location.href = '/main';});
    event.preventDefault();
});

