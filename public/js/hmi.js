var timeout_ret;
var timout_numpad;
var inputcodeElement;

var data = {};

// connect to the websocket to grab scanned card data
var socket = new WebSocket("ws://localhost:1337/api");

socket.onopen = function(e) {
    console.log("[open] Connection established");
}

socket.onmessage = function(event) {
    data = JSON.parse(event.data);
}

socket.onerror = function(error) {
    Toastify({
        text: 'Connection to server failed',
        duration: 3000,
        backgroundColor: "red",
        position: "center",
    }).showToast();
}

socket.onclose = function(event) {
    if (event.wasClean) {
        console.log(`[close] Connection closed cleanly, code=${event.code} reason=${event.reason}`);
    } else {
        console.log('[close] Connection died');
    }
}

setTimeout(hmi_update, 5000)

// Numpad button logic
$('.numpad-container .code-btn').on('click', function(){
    // ignore numpad button click is data is undefined or number is already 3 digits
    if ($(this).data('number') !== undefined && inputcodeElement.val().toString().length < 3) {
        var data = $(this).data('number');
        var selectednumber = inputcodeElement.val().toString() + data.toString();
        if (data != null || data != '') {
          inputcodeElement.val(selectednumber);
        }
      }
});

// clears the input field
$('#remove-btn').on('click', function(){
    inputcodeElement.val('');
});

$('#skip-btn').on('click', function(){
    // wipe the input field and hide the numpad
    inputcodeElement.val('');
    clearTimeout(timout_numpad);
    $('#numpad').modal('hide');

    tagCard();
});

// submit button on numpad
$('#validate-btn').on('click', function(){
    var x = document.getElementsByClassName("details");
    var y = document.getElementsByClassName("alert");

    // check for valid number
    if(  inputcodeElement.val() > 0 && inputcodeElement.val() < 1000 ){
        
        // attempt to tag card in/out and assign it the lamp code
        $.post('/hmi-update/tag_on', {card_no: data.hmi.card_no, device: inputcodeElement.val()})
            .done(() => {
                
                // wipe the input field and hide the numpad
                inputcodeElement.val('');
                clearTimeout(timout_numpad);
                $('#numpad').modal('hide');

                // on a success display info on screen
                x[0].innerText = "Name: " + data.hmi.name;
                x[1].innerText = "Date: " + data.hmi.date;
                x[2].innerText = "Time: " + data.hmi.time;

                // info shown dependent on the config of the device
                if(data.hmi.tag_in == data.device.zoneOne){
                    y[0].innerText = data.device.zoneTwoName;
                    $("body").removeClass('bg-dark');
                    $("body").css('background-color', data.device.zoneTwoColour);
                }
                else {
                    y[0].innerText = data.device.zoneOneName;
                    $("body").removeClass('bg-dark');
                    $("body").css('background-color', data.device.zoneOneColour);       
                }

                // clear out scanned card data then call hmi_update again
                clearTimeout(timeout_ret);
                timeout_ret =setTimeout(function(){
                    $.post('/hmi-update/clear_update')
                    .done(() => {console.log(); hmi_update();})
                    .fail(() => {console.log(); hmi_update();});
                }, 2500);
            })
            .fail((res) => {
                // display error message and reset numpad timer
                Toastify({
                    text: res.responseText,
                    duration: 3000,
                    backgroundColor: "red",
                    position: "center",
                }).showToast();

                inputcodeElement.val('');
                numpadTimeout();
            });
    }
    else {
        // display error message and reset numpad timer
        Toastify({
            text: "Invalid Lamp Code",
            duration: 3000,
            backgroundColor: "red",
            position: "center",
        }).showToast();

        inputcodeElement.val('');
        numpadTimeout();
    }
});

// function to create the numpad
function numpad() {
    // clear out number box then show numpad
    $('#numpad').modal('show');

    inputcodeElement = $('input#input-field');

    // assign the numbers to the buttons
    var inputs = [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
    $('.code-btn').each((index, element) => {
        $(element).data('number', inputs[index]);
        $(element).html(inputs[index]);
    });

    numpadTimeout();
}   

// function to hide the numpad after 10 seconds
function numpadTimeout() {
    clearTimeout(timout_numpad);
    timout_numpad = setTimeout(function(){

        // wipe the input field and hide the numpad
        inputcodeElement.val('');
        $('#numpad').modal('hide');

        // clear out scanned card data then call hmi_update again
        clearTimeout(timeout_ret);
        timeout_ret =setTimeout(function(){
            $.post('/hmi-update/clear_update')
            .done(() => {console.log(); hmi_update();})
            .fail(() => {console.log(); hmi_update();});
        }, 1000);

    }, 10000);
}

// function to poll for scanned card data
function tagCard(){
    var x = document.getElementsByClassName("details");
    var y = document.getElementsByClassName("alert");

    // if a card has been scanned then post a tag on
    $.post('tag_on', {card_no: data.hmi.card_no})
        .done(() => {
            // on a success display info on screen
            x[0].innerText = "Name: " + data.hmi.name;
            x[1].innerText = "Date: " + data.hmi.date;
            x[2].innerText = "Time: " + data.hmi.time;

            // info shown dependent on the config of the device
            if(data.hmi.tag_in == data.device.zoneOne){
                y[0].innerText = data.device.zoneTwoName;
                $("body").removeClass('bg-dark');
                $("body").css('background-color', data.device.zoneTwoColour);
            }
            else {
                y[0].innerText = data.device.zoneOneName;
                $("body").removeClass('bg-dark');
                $("body").css('background-color', data.device.zoneOneColour);       
            }
            
            // clear out scanned card data then call hmi_update again
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                $.post('/hmi-update/clear_update')
                .done(() => {console.log(); hmi_update();})
                .fail(() => {console.log(); hmi_update();});
            }, 2500);
        })
        .fail((res) => {
            console.log(res.status + ' ' + res.responseText);
            // on a fail display error message
            Toastify({
                text: res.responseText,
                duration: 3000,
                backgroundColor: "red",
                position: "center",
                style: { 
                    padding: "40px",
                    fontSize: "40px",
                    textAlign: "center",
                },
            }).showToast();
            
            // clear out scanned card data then call hmi_update again
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                $.post('/hmi-update/clear_update')
                .done(() => {console.log(); hmi_update();})
                .fail(() => {console.log(); hmi_update();});
            }, 2500);
        });
}

function hmi_update() {
    var x = document.getElementsByClassName("details");
    var y = document.getElementsByClassName("alert");

    // send a message to the websocket to grab scanned card data
    socket.send('get');

    setTimeout(() => {
        if(data.hmi ? data.hmi.is_update == 1 : false){
            if(data.device.numpad)
                numpad();
            else
                tagCard();
        }
        else{
            // otherwise display default screen
            x[0].innerText = " ";
            x[1].innerText = " ";
            x[2].innerText = "\nREADY";
            y[0].innerText = 'Please tap card to tag in/out';
            $("body").addClass('bg-dark');   

            // call hmi_update again after 3 seconds
            clearTimeout(timeout_ret);
            timeout_ret =setTimeout(function(){
                hmi_update();
            }, 1000);
        }
    }, 1000);
}
