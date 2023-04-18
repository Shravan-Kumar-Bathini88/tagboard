setInterval(hmi_update, 500);
var timeout_ret;

function hmi_update(){
    $.get('/hmi-update')
        .then((result) => {
            name = result.hmi.name;
            date = result.hmi.date;
            time = result.hmi.time;
            zone  = result.hmi.zone;
            is_update = result.hmi.is_update;
            card_no = result.hmi.card_no;
        })
        .then(() =>{
            var x = document.getElementsByClassName("details");
            var y = document.getElementsByClassName("alert");
            if(is_update){
                x[0].innerText = "Name: " + name;
                x[1].innerText = "Date: " + date;
                x[2].innerText = "Time: " + time;
                
                if(zone == 'Green'){
                    y[0].innerText = zone;
                    $("body").removeClass('bg-danger');
                    $("body").removeClass('bg-warning');
                    $("body").removeClass('bg-info');
                    $("body").removeClass('bg-dark');
                    $("body").addClass('bg-success');   
                }
                else if(zone == 'Yellow'){
                    y[0].innerText = zone;
                    $("body").removeClass('bg-success');
                    $("body").removeClass('bg-danger');
                    $("body").removeClass('bg-info');
                    $("body").removeClass('bg-dark');
                    $("body").addClass('bg-warning');                
                }
                else if(zone == 'Red'){
                    y[0].innerText = zone;
                    $("body").removeClass('bg-success');
                    $("body").removeClass('bg-warning');
                    $("body").removeClass('bg-info');
                    $("body").removeClass('bg-dark');
                    $("body").addClass('bg-danger'); 
                }
                else if(zone == 'Outside'){
                    y[0].innerText = zone;
                    $("body").removeClass('bg-danger');
                    $("body").removeClass('bg-success');
                    $("body").removeClass('bg-warning');
                    $("body").removeClass('bg-dark');
                    $("body").addClass('bg-info'); 
                }
                
                timeout_ret =setTimeout(function(){
                    $.post('clear_update',{
                        card_no: card_no,
                    })
                    .done(() => {console.log()})
                    .fail(() => {console.log()});
                }, 2500);
            }
            else if(is_update == 0){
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
