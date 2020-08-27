setInterval(hmi_update, 500);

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

            x[0].innerText = "Name: " + name;
            x[1].innerText = "Date: " + date;
            x[2].innerText = "Time: " + time;

            if(tag_in == 1){
                y[0].innerText = 'TAGGED ON';
                $("body").css('background-color','#FF0000');
            }
            else{
                y[0].innerText = 'TAGGED OFF';
                $("body").css('background-color','#008000');                
            }
            
        })
}
