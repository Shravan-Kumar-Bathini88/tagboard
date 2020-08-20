setInterval(hmi_update, 1000);

function hmi_update(){
    $.get('/api/hmi')
        .then(result => {
            name = result.hmi.name;
            date = result.hmi.date;
            time = result.hmi.time;
            tag_in  = result.hmi.tag_in;
        })
        .then(() =>{
            var x = document.getElementsByClassName("details");
            var y = document.getElementsByClassName("alert");

            x[0].innerText = name;
            x[1].innerText = date;
            x[2].innerText = time;

            if(tag_in == 1){
                y[0].innerText = 'TAGGED IN';
                $("body").css('background-color','#FF0000');
            }
            else{
                y[0].innerText = 'TAGGED OUT';
                $("body").css('background-color','#008000');                
            }
            
        })
}
