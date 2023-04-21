setInterval(checkCard, 200);
setInterval(nextPage, 200);

function checkCard(){
    $.get('/api/swipe-card')
        .then(result => {
            is_exist = result.card_details.is_exist;
            card_no  = result.card_details.card_no;
            if(is_exist == 1){
               $('#readerExist').modal('show')
            }
        })
}

function nextPage() {
    $.get('/api/swipe-card')
        .then(result => {
            is_exist = result.card_details.is_exist;
            card_no  = result.card_details.card_no;
            if(is_exist != 1 && card_no != -1){
                window.location.href = '/add-user/enter-name';
            }
        })
 }

 $('#accept').on('click', function(element){
    element.preventDefault();
    window.location.href = '/add-user/enter-name';
})

$('#decline').on('click', function(element){
    element.preventDefault();
    window.location.href = '/main';
})

$('#confirm').on('click', function(element){
    if(($('#cardNumber').val()).length == 10){
        $.post('card-number', {
            card_no:$('#cardNumber').val()
        })
        .done(() => {
            element.preventDefault();
            window.location.href = '/add-user/enter-name'})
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