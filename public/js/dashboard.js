update();
var reloadInterval = setInterval(update, 10000);
pauseReload();

$(document).ready(function () {
    $('time.timeago').timeago();
    $('[data-toggle="popover"]').popover({ html: true, container: 'body' })
});

// any click within the dashboard will pause the reload timer
function pauseReload() {
    $(document).ready(function() {
        $('#dash').click(function() {
            clearInterval(reloadInterval);
            reloadInterval = setInterval(update, 10000);
        });
    });
}

// button interrupts for switching chambers on dropdown lists
function chamberList() {
$(document).ready(function() {
    $('.chamberSelect li').click(function() {
        choice = $(this).data('id');
        card = $(this).data('card');
        zone = $(this).data('zone');

        // open the warning modal
        $('#warningModal').modal('show');

        $(".btnNo").off('click').on('click', function(e) {
            // close the modal
            $('#warningModal').modal('hide');
        });

        $(".btnYes").off('click').on('click', function(e) {
            // close the modal and update the chamber
            $('#warningModal').modal('hide');

            $.post('/manualTag/chamberUpdate', { chamber: choice, id: card })
                .done(() => {
                    // reload screen and update text
                    $(document).find('#select' + card).text($(this).text());
                    update();
                })
                .fail((res) => {
                    // reload screen and display error message
                    update();
                    Toastify({
                        text: res.responseText,
                        duration: 3000,
                        backgroundColor: "red",
                        position: "center",
                    }).showToast();
                });
        });
    });
});
}

function zoneList() {
    $(document).ready(function() {
        $('.zoneSelect li').click(function() {
            choice = $(this).data('id');
            card = $(this).data('card');

        // open the warning modal
        $('#warningModal').modal('show');

        $(".btnNo").off('click').on('click', function(e) {
            // close the modal
            $('#warningModal').modal('hide');
        });

        $(".btnYes").off('click').on('click', function(e) {
            // close the modal and update the chamber
            $('#warningModal').modal('hide');

            $.post('/manualTag/zoneUpdate', { zone: choice, id: card })
                .done(() => {
                    // reload screen and update text
                    $(document).find('#zSelect' + card).text($(this).text());
                    update();
                })
                .fail((res) => {
                    // reload screen and display error message
                    update();
                    Toastify({
                        text: res.responseText,
                        duration: 3000,
                        backgroundColor: "red",
                        position: "center",
                    }).showToast();
                });
            });
        });
    });
}

function mySearchFunction() {
    // Declare variables
    var input, filter, div, item, i, txtValue;
    var device = [];
    var card = [];
    // User Input
    input = document.getElementById("myInput");
    filter = input.value.toUpperCase();
    $('#dash').each(function (index, value) {
        device.push(this.getElementsByClassName("device-row"));
    });

    for (i = 0; i < device.length; i++) {
        for (item of device[i]) {
            txtValue = item.textContent || item.innerText;
            if (txtValue.toUpperCase().indexOf(filter) > -1) {
                // Displays list items that are a match, and nothing if no match
                item.style.display = "";
            } else {
                item.style.display = "none";
            }
        }
    }
}

function update() {
    // add all active panels to memory
    var activepanels = [];
    $('.collapse').each(function () {
        if($(this).hasClass('show')) {
            var active = $(this).attr('id');
            activepanels.push(active);
        }
    });

    localStorage.setItem('activePanelGroup', activepanels)

    $("#dash").load(location.href + " #dash", function (responseTxt, status, xhr) {
        $('.popover').remove();
        if (status == 'success') {
            //call to functions after every reload
            var collapse = localStorage.getItem('activePanelGroup');
            $('.collapse').removeClass('show');
            $('.card-header').attr('aria-expanded', false)

            // if panel was active before reload, make it active again
            if (collapse != '') {
                var arr = collapse.split(',');
                $.each(arr, function (key, value) {
                    $("#" + value).addClass("show");
                    $("#" + value).prev().find('.card-header').attr('aria-expanded', true)
                });
            }

            $('time.timeago').timeago();
            $('[data-toggle="popover"]').popover({ html: true, container: 'body' });
            mySearchFunction();
            chamberList();
            zoneList();
            pauseReload();
      }
    });
}

//window.onload = function() {
//$('.collapse').each(function () {$(this).show();
//var active = $(this).attr('id');
//activepanels.push(active);
//});
//};

