setInterval(details, 500);
setInterval(sortTable, 2000);

function details(){
   $.get('/api')
      .then(result => {
         name = result.details.name;
         card_no = result.details.card_no;
         zone = result.details.zone;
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
                  w[i].innerText = zone;
                  z[i].innerText = date + ' ' + time;
              }
           }
           $('#register_table tr td:nth-child(3)').each(function(){
            var rowText = $(this).text();
            rows.push(rowText);

            if(rowText == 'Green'){
               $(this).removeClass('bg-danger');
               $(this).removeClass('bg-warning');
               $(this).removeClass('bg-info');
               $(this).removeClass('bg-dark');
               $(this).addClass('bg-success');   
           }
           else if(rowText == 'Yellow'){
               $(this).removeClass('bg-success');
               $(this).removeClass('bg-danger');
               $(this).removeClass('bg-info');
               $(this).removeClass('bg-dark');
               $(this).addClass('bg-warning');                
           }
           else if(rowText == 'Red'){
               $(this).removeClass('bg-success');
               $(this).removeClass('bg-warning');
               $(this).removeClass('bg-info');
               $(this).removeClass('bg-dark');
               $(this).addClass('bg-danger'); 
           }
           else if(rowText == 'Outside'){
               $(this).removeClass('bg-danger');
               $(this).removeClass('bg-success');
               $(this).removeClass('bg-warning');
               $(this).removeClass('bg-dark');
               $(this).addClass('bg-info'); 
           }
         })
         
         /*setTimeout(function(){
            $.post('update-database', {
               card_no: card_no
            })
            .done(() => {console.log})
            .fail(() => {console.log});}, 2000);*/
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
      window.location.href = '/add-user/manual-tag-off'
   }); 
});

$(document).ready(function() {
   $("#tag_history").click(function(){
      window.location.href = '/tag-history/view'
   }); 
});

$("#nameHeader").on('click', () => { 
   sortTableByHeader(0);
   //setTimeout(function(){sortTable();}, 2000);
});

$("#readerIdHeader").on('click',() => {
   sortTableByHeader(1);
   setTimeout(function(){sortTable();}, 2000);
});

$("#statusHeader").on('click',() => {
   sortTableByHeader(2);
   setTimeout(function(){sortTable();}, 2000);
});

$("#timeHeader").on('click',() => {
   sortTableByHeader(3);
   setTimeout(function(){sortTable();}, 2000);
});


function sortTableByHeader(n) {
   var table, rows, switching, i, x, y, shouldSwitch, dir, switchcount = 0;
   table = document.getElementById("register_table");
   switching = true;
   // Set the sorting direction to ascending:
   dir = "asc";
   /* Make a loop that will continue until
   no switching has been done: */
   while (switching) {
     // Start by saying: no switching is done:
     switching = false;
     rows = table.rows;
     /* Loop through all table rows (except the
     first, which contains table headers): */
     for (i = 1; i < (rows.length - 1); i++) {
       // Start by saying there should be no switching:
       shouldSwitch = false;
       /* Get the two elements you want to compare,
       one from current row and one from the next: */
       x = rows[i].getElementsByTagName("TD")[n];
       y = rows[i + 1].getElementsByTagName("TD")[n];
       /* Check if the two rows should switch place,
       based on the direction, asc or desc: */
       if (dir == "asc") {
         if (x.innerHTML.toLowerCase() > y.innerHTML.toLowerCase()) {
           // If so, mark as a switch and break the loop:
           shouldSwitch = true;
           break;
         }
       } else if (dir == "desc") {
         if (x.innerHTML.toLowerCase() < y.innerHTML.toLowerCase()) {
           // If so, mark as a switch and break the loop:
           shouldSwitch = true;
           break;
         }
       }
     }
     if (shouldSwitch) {
       /* If a switch has been marked, make the switch
       and mark that a switch has been done: */
       rows[i].parentNode.insertBefore(rows[i + 1], rows[i]);
       switching = true;
       // Each time a switch is done, increase this count by 1:
       switchcount ++;
       sortTable
     } else {
       /* If no switching has been done AND the direction is "asc",
       set the direction to "desc" and run the while loop again. */
       if (switchcount == 0 && dir == "asc") {
         dir = "desc";
         switching = true;
       }
     }
   }
   
 }

 function sortTable() {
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
 }