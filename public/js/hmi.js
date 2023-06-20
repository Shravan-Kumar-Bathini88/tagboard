const { clear } = require("console");

var updateInterval = setInterval(hmi_update, 500);
var timeout_ret;
var timout_numpad;
var inputcodeElement;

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

// TESTING BUTTON - REMOVE LATER
$('#test').on('click', function(){

    $.post('/hmi-update/update')
        .then((result) => {
        }
    );
});

// // submit button on numpad
// $('#validate-btn').on('click', function(){
//     var x = document.getElementsByClassName("details");
//     var y = document.getElementsByClassName("alert");

//     // check for valid number
//     if(  inputcodeElement.val() > 0 && inputcodeElement.val() < 1000){
//         // grab scanned card data
//         $.get('/hmi-update')
//         .then((result) => {
//             name = result.hmi.name;
//             date = result.hmi.date;
//             time = result.hmi.time;
//             tag_in  = result.hmi.tag_in;
//             is_update = result.hmi.is_update;
//             card_no = result.hmi.card_no;
//         })
//         .then(() =>{
//             // attempt to tag card in/out and assign it the lamp code
//             $.post('/hmi-update/tag_on', {reader_id: card_no, name: name, code: inputcodeElement.val()})
//                 .done(() => {
//                     $('#numpad').modal('hide');
//                         // generate tag on/off screen
//                         x[0].innerText = "Name: " + name;
//                         x[1].innerText = "Date: " + date;
//                         x[2].innerText = "Time: " + time;
//                         y[0].innerText = 'TAGGED ON';
//                         $("body").removeClass('bg-danger');
//                         $("body").removeClass('bg-dark');
//                         $("body").addClass('bg-success');   

//                         timeout_numpad = clearInterval(timout_numpad);
                        
//                         // allow wait time before polling for card again
//                         timeout_ret =setTimeout(function(){
//                             $.post('clear_update')
//                             .done(() => {console.log()})
//                             .fail(() => {console.log()});
//                             inputcodeElement.val('');
//                             updateInterval = setInterval(hmi_update, 500);
//                         }, 3000);
//                 })
//                 .fail((res) => {
//                     // display error message and reset numpad timer
//                     console.log(res.status + ' ' + res.responseText);

//                     Toastify({
//                         text: res.responseText,
//                         duration: 3000,
//                         backgroundColor: "red",
//                         position: "center",
//                     }).showToast();

//                     inputcodeElement.val('');
//                     numpadTimeout();
//                 });
//         })
//         .catch(() => {
//             // display error message and reset numpad timer
//             Toastify({
//                 text: "Error accessing database",
//                 duration: 3000,
//                 backgroundColor: "red",
//                 position: "center",
//             }).showToast();

//             inputcodeElement.val('');
//             numpadTimeout();
//         });
//     }
//     else {
//         // display error message and reset numpad timer
//         Toastify({
//             text: "Invalid Lamp Code",
//             duration: 3000,
//             backgroundColor: "red",
//             position: "center",
//         }).showToast();

//         inputcodeElement.val('');
//         numpadTimeout();
//     }
// });

// // function to create the numpad
// function numpad() {
//     // clear out number box then show numpad
//     updateInterval = clearInterval(updateInterval);
//     $('#numpad').modal('show');

//     inputcodeElement = $('input#input-field');

//     // assign the numbers to the buttons
//     var inputs = [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
//     $('.code-btn').each((index, element) => {
//         $(element).data('number', inputs[index]);
//         $(element).html(inputs[index]);
//     });

//     numpadTimeout();
// }   

// function to hide the numpad after 10 seconds
function numpadTimeout() {
    clearTimeout(timout_numpad);
    timout_numpad = setTimeout(function(){
        // wipe the input field and hide the numpad
        inputcodeElement.val('');
        $('#numpad').modal('hide');
        // clear out scanned card data
        $.post('clear_update')
        .done(() => {console.log()})
        .fail(() => {console.log()});
        // start polling for scanned card data again
        updateInterval = setInterval(hmi_update, 500);
    }, 10000);
}

// function to poll for scanned card data
function hmi_update(){
    //updateInterval = clearInterval(updateInterval);
    $.get('/hmi-update')
        .then((result) => {
            name = result.hmi.name;
            date = result.hmi.date;
            time = result.hmi.time;
            tag_in  = result.hmi.tag_in;
            is_update = result.hmi.is_update;
            card_no = result.hmi.card_no;

            device = result.device;
        })
        .then(() =>{
            var x = document.getElementsByClassName("details");
            var y = document.getElementsByClassName("alert");
            if(is_update){

                $.post('/hmi-update/tag_on')
                    .done(() => {

                        x[0].innerText = "Name: " + name;
                        x[1].innerText = "Date: " + date;
                        x[2].innerText = "Time: " + time;

                        if(tag_in == device.zoneOne){
                            y[0].innerText = device.zoneOne;
                            $("body").removeClass('bg-danger');
                            $("body").removeClass('bg-warning');
                            $("body").removeClass('bg-info');
                            $("body").removeClass('bg-dark');
                            $("body").addClass('bg-success');   
                        }
                        else {
                            y[0].innerText = device.zoneTwo;
                            $("body").removeClass('bg-success');
                            $("body").removeClass('bg-danger');
                            $("body").removeClass('bg-info');
                            $("body").removeClass('bg-dark');
                            $("body").addClass('bg-warning');                
                        }

                        updateInterval = clearInterval(updateInterval);
                        
                        timeout_ret =setTimeout(function(){
                            $.post('clear_update')
                            .done(() => {console.log()})
                            .fail(() => {console.log()});

                            updateInterval = setInterval(hmi_update, 500);
                        }, 2500);
                    })
                    .fail((res) => {
                        $.post('clear_update')
                        .done(() => {console.log()})
                        .fail(() => {console.log()});

                        Toastify({
                            text: res.responseText,
                            duration: 3000,
                            backgroundColor: "red",
                            position: "center",
                        }).showToast();
                    });
            }
            else{
                // otherwise display default screen
                clearTimeout(timeout_ret);
                x[0].innerText = " ";
                x[1].innerText = " ";
                x[2].innerText = "\nREADY";
                y[0].innerText = 'Please tap card to tag in/out';
                $("body").removeClass('bg-success');
                $("body").removeClass('bg-danger');
                $("body").removeClass('bg-warning');
                $("body").removeClass('bg-info');
                $("body").addClass('bg-dark');   
            }
        })
}
