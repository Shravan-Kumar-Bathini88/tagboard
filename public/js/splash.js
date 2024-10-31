setInterval(function() {
    $("#dash").load(location.href + " #dash", function (responseTxt, status, xhr) {
        $('time.timeago').timeago();

        if (status == "error") {
            console.log('failed to load dashboard');

            Toastify({
                text: "Connection to server lost",
                duration: 3000,
                backgroundColor: "red",
                position: "center",
                style: { 
                    padding: "40px",
                    fontSize: "40px",
                    textAlign: "center",
                },
            }).showToast();
        }
    })
}, 5000);

$(document).ready(function () {
    $('time.timeago').timeago();

    autoScroll();
});

function autoScroll() {

        var scroll = $('#scroll').data('scroll');

        if(scroll) {
            $('body').scrollTo('100%', 10000, {
                onAfter: function () {
                    
                    requestAnimationFrame(function() {
                        
                        $('body').scrollTo('0%', 10000, {
                            onAfter: function () {
                                requestAnimationFrame(function() {
                                    
                                    autoScroll();
                                });
                            }
                        });
                    });
                }
            });
        }
        else {
            setTimeout(function() {
                autoScroll();
            }, 5000);
        }

}
