$(document).ready(function(){
  $("#myInput").on("keyup", function() {
  var value = $(this).val().toLowerCase();
    $("#myList li").filter(function() {
      $(this).toggle($(this).text().toLowerCase().indexOf(value) > -1)
    });
  });
});

$('#myList li').click(function(element){
  name = $(this).text();
  $.post('getEmployeeName', {
    name: name,
  })
  .done(() => {
    element.preventDefault();
    window.location.href = '/tag-history/employee-history'})
  .fail(() => {console.log()});
});
