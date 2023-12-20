function submit() {
  $.post('login', {username: $("#userInput").val(), password: $("#passInput").val()})
    .done(data => {location.href = '/main'})
    .fail(data => { console.log(data); })
}

$(document).ready(function() {
  $("#confirmBtn").click(function(){
    submit();
  }); 
});

$(document).on("keydown", function(e) {
  if(e.which == 13) {
    submit();
  }
})
