//setInterval(getData, 200);


/*$('#details').on('submit', function(){
    $.post('save-data', {
        fname:$("#fname").val(),
        lname:$("#lname").val(),
        card_no:card_no,
        is_exist:is_exist
    })
    .done(() => {window.location.href = '/';})
    .fail(() => {window.location.href = '/';});
});*/

$( "#details" ).submit(function( event ) {
    $.post('save-data', {
        fname:$("#fname").val(),
        lname:$("#lname").val(),
        card_no:card_no,
        is_exist:is_exist
    })
    .done(() => {window.location.href = '/';})
    .fail(() => {window.location.href = '/';});
    event.preventDefault();
});