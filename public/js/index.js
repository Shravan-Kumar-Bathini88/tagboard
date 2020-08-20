setInterval(details, 500);

function details(){
   $.get('/api')
      .then(result => {
         name = result.details.name;
         card_no = result.details.card_no;
         status = result.details.tag_in;
         date = result.details.date;
         time = result.details.time;
         //alert(card_no + " " + name + " " + status + " " + date + " " + time);
         //is_update = result.details.is_update;
      })
      .then(() => {
         //if(is_update){
           var i;
           var w = document.getElementsByClassName('tagStatus');
           var x = document.getElementsByClassName('className');
           var y = document.getElementsByClassName('classCardId');
           var z = document.getElementsByClassName('classDate');
           var rows = [];
           
           for(i=0; i < x.length; i++){
              if(x[i].innerText == name){
                 if(status == 1){
                    w[i].innerText = 'Tagged In';
                 }
                 else{
                     w[i].innerText = 'Tagged Off';
                 }
                 z[i].innerText = date + ' ' + time;
              }
           }
           $('#register_table tr td:nth-child(3)').each(function(){
            var rowText = $(this).text();
            rows.push(rowText);
            if(rowText == 'Tagged Off'){
               $(this).css('background-color', '#008000');
            }
            else{
               $(this).css('background-color', '#FF0000');
            }
         })
        // }
      })
}

$(document).ready(function() {
   $("#register_new_user").click(function(){
      window.location.href = '/add-user/swipe-card'
   }); 
});