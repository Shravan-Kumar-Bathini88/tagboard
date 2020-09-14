setInterval(details, 500);
//setInterval(sortTable, 1000);


function details(){
   $.get('/api')
      .then(result => {
         name = result.details.name;
         card_no = result.details.card_no;
         status = result.details.tag_in;
         date = result.details.date;
         time = result.details.time;
         is_update = result.details.is_update;
      })
      .then(() => {
         if(is_update){
           var i;
           var w = document.getElementsByClassName('tagStatus');
           var x = document.getElementsByClassName('className');
           var y = document.getElementsByClassName('classCardId');
           var z = document.getElementsByClassName('classDate');
           var rows = [];
           for(i=0; i < x.length; i++){
              if(x[i].innerText == name){
                 if(status == 1){
                    w[i].innerText = 'Tagged On';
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
         setTimeout(function(){
            $.post('update-database', {
               card_no: card_no
            })
            .done(() => {console.log})
            .fail(() => {console.log});}, 2000);
        }
      })
}

$(document).ready(function() {
   $("#register_new_user").click(function(){
      window.location.href = '/add-user/swipe-card'
   }); 
});

$(document).ready(function() {
   $("#manual_tag_off").click(function(){
      window.location.href = '/add-user/swipe-card'
   }); 
});
/*function sortTable() {
   var table, rows, switching, i, x, y, shouldSwitch;
   table = document.getElementById("register_table");
   switching = true;
   while (switching) {
     switching = false;
     rows = table.rows;
     for (i = 1; i < (rows.length - 1); i++) {
       shouldSwitch = false;
       x = rows[i].getElementsByTagName("TD")[2];
       y = rows[i + 1].getElementsByTagName("TD")[2];
       if (x.innerHTML.toLowerCase() < y.innerHTML.toLowerCase()) {
         shouldSwitch = true;
         break;
       }
     }
     if (shouldSwitch) {
       rows[i].parentNode.insertBefore(rows[i + 1], rows[i]);
       switching = true;
     }
   }
 }*/

$("#nameHeader").click(() => {sortTableByHeader(0)});
$("#readerIdHeader").click(() => {sortTableByHeader(1)});
$("#statusHeader").click(() => {sortTableByHeader(2)});
$("#timeHeader").click(() => {sortTableByHeader(3)});


function sortTableByHeader(n){
   var table, rows, switching, i, x, y, shouldSwitch, dir, switchcount = 0;
   table = document.getElementById("register_table");
   switching = true;
   dir = "asc";
   while (switching) {
     switching = false;
     rows = table.rows;
     for (i = 1; i < (rows.length - 1); i++) {
       shouldSwitch = false;
       x = rows[i].getElementsByTagName("TD")[n];
       y = rows[i + 1].getElementsByTagName("TD")[n];
       if (dir == "asc") {
         if (x.innerHTML.toLowerCase() > y.innerHTML.toLowerCase()) {
           shouldSwitch = true;
           break;
         }
       } else if (dir == "desc") {
         if (x.innerHTML.toLowerCase() < y.innerHTML.toLowerCase()) {
           shouldSwitch = true;
           break;
         }
       }
     }
     if (shouldSwitch) {
       rows[i].parentNode.insertBefore(rows[i + 1], rows[i]);
       switching = true;
       switchcount ++;
     } else {
       if (switchcount == 0 && dir == "asc") {
         dir = "desc";
         switching = true;
       }
     }
   }
 }