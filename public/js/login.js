$(document).ready(function() {
  $("#confirmBtn").click(function(){
     console.log('hello');

    $.post('login', {username: $("#userInput").val(), password: $("#passInput").val()})
    .done(data => {location.href = '/main'})
    .fail(data => { console.log(data); })
  }); 
});


