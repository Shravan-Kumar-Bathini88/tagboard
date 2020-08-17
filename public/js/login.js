var parametres = {
  'containerClass' : 'cryxpad-container',
  'userFormId' : 'cryxpad-user-field',
  'inputFormId' : 'cryxpad-input-field',
  'removeButtonId' : 'cryxpad-remove-btn',
  'validateButtonId' : 'cryxpad-validate-btn'
};

var inputcodeElement;

function generateKeypad(options) {

  inputcodeElement = $('input#' + parametres.inputFormId);

  var inputs = [ 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 ];

  shuffle(inputs);

  $('.code-btn').each((index, element) => {
    $(element).data('number', inputs[index]);
    $(element).html(inputs[index]);
  });
}

function buttonClick(element) {
  if (element.data('number') !== undefined) {
    var data = element.data('number');
    var selectednumber = inputcodeElement.val().toString() + data.toString();
    if (data != null || data != '') {
      inputcodeElement.val(selectednumber);
    }
  }
};

function removeButtonClick() {
  // Break
  inputcodeElement.val('');
  $('#' + parametres.inputFormId).shake({interval : 75, distance : 5, times : 3});
};

function validaterButtonClick() {
  var inputCode = inputcodeElement.val();
  inputcodeElement.val('');
  callback(inputCode);
};

// http://stackoverflow.com/questions/2450954/how-to-randomize-shuffle-a-javascript-array
function shuffle(array) {
  var currentIndex = array.length, temporaryValue, randomIndex;

  // While there remain elements to shuffle...
  while (0 !== currentIndex) {
    // Pick a remaining element...
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex -= 1;

    // And swap it with the current element.
    temporaryValue = array[currentIndex];
    array[currentIndex] = array[randomIndex];
    array[randomIndex] = temporaryValue;
  }

  return array;
}

$('#' + parametres.inputFormId).keyup(function(event) {
  if (event.keyCode === 13) {
    validaterButtonClick();
  }
});

$('.' + parametres.containerClass + ' .code-btn').on('click', function(element) {
  element.preventDefault();
  element.stopPropagation();
  buttonClick($(this));
});

$('#' + parametres.removeButtonId).on('click', function(element) {
  element.preventDefault();
  element.stopPropagation();
  removeButtonClick();
});

$('#' + parametres.validateButtonId).on('click', function(element) {
  element.preventDefault();
  element.stopPropagation();
  validaterButtonClick();
});

function callback(inputCode) {
  const urlParams = new URLSearchParams(window.location.search);
  const returnString = urlParams.get('return');

  $.post('/login', {username : $('#' + parametres.userFormId).val(), password : inputCode})
      .done(data => { location.href = returnString; })
      .fail(data => { $('#' + parametres.inputFormId).shake({interval : 75, distance : 5, times : 3}); });
}

$('#cryxpad-clavier').on('show.bs.modal', function(event) {
  var button = $(event.relatedTarget);
  var username = button.data('username');
  var modal = $(this);
  modal.find('#' + parametres.userFormId).val(username);
  generateKeypad();
});

$('#cryxpad-clavier').on('hidden.bs.modal', function() {
  var modal = $(this);
  modal.find('#' + parametres.inputFormId).val('');
});

(function($) {
$.fn.shake = function(settings) {
  if (typeof settings.interval == 'undefined') {
    settings.interval = 100;
  }

  if (typeof settings.distance == 'undefined') {
    settings.distance = 10;
  }

  if (typeof settings.times == 'undefined') {
    settings.times = 4;
  }

  if (typeof settings.complete == 'undefined') {
    settings.complete = function() {};
  }

  $(this).css('position', 'relative');

  for (var iter = 0; iter < (settings.times + 1); iter++) {
    $(this).animate({left : ((iter % 2 == 0 ? settings.distance : settings.distance * -1))}, settings.interval);
  }

  $(this).animate({left : 0}, settings.interval, settings.complete);
};
})(jQuery);