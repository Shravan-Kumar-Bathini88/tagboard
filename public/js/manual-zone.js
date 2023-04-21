$('#outside').on('click', function(element){
    if(($('#cardNumber').val()).length == 10){

        $.post('change-zone', {
                card_no:$('#cardNumber').val(),
                zone: 'Outside',
            })
            .done(() => {
                element.preventDefault();
                window.location.href = '/main'})
            .fail(() => {});

    }
    else{
        alert("Wrong card number. Please check the card number and enter again")
    }
})

$('#green').on('click', function(element){
    if(($('#cardNumber').val()).length == 10){

        $.post('change-zone', {
                card_no:$('#cardNumber').val(),
                zone: 'Green',
            })
            .done(() => {
                element.preventDefault();
                window.location.href = '/main'})
            .fail(() => {});

    }
    else{
        alert("Wrong card number. Please check the card number and enter again")
    }
})

$('#yellow').on('click', function(element){
    if(($('#cardNumber').val()).length == 10){

        $.post('change-zone', {
                card_no:$('#cardNumber').val(),
                zone: 'Yellow',
            })
            .done(() => {
                element.preventDefault();
                window.location.href = '/main'})
            .fail(() => {});

    }
    else{
        alert("Wrong card number. Please check the card number and enter again")
    }
})

$('#red').on('click', function(element){
    if(($('#cardNumber').val()).length == 10){

        $.post('change-zone', {
                card_no:$('#cardNumber').val(),
                zone: 'Red',
            })
            .done(() => {
                element.preventDefault();
                window.location.href = '/main'})
            .fail(() => {});

    }
    else{
        alert("Wrong card number. Please check the card number and enter again")
    }
})


function isNumberKey(evt)
{
    var charCode = (evt.which) ? evt.which : evt.keyCode;
    if (charCode != 46 && charCode > 31 && (charCode < 48 || charCode > 57))
        return false;
    return true;
} 